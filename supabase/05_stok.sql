-- ============================================================
-- TB DARMA · 05 · Barang, stok, forecasting, laporan (C1–C5, D5)
-- ============================================================

create or replace function public.simpan_barang(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid; x jsonb; v_i int := 0; v_sat uuid; v_dipakai uuid[] := '{}';
  v_nama text; v_isi numeric; v_harga bigint;
  v_dasar text := btrim(coalesce(p ->> 'satuan_dasar', '')); v_foto text := coalesce(p ->> 'foto_url', '');
begin
  perform app.wajib_pemilik();
  if btrim(coalesce(p ->> 'nama', '')) = '' or btrim(coalesce(p ->> 'kategori', '')) = '' or v_dasar = '' then
    raise exception 'Nama, kategori, dan satuan dasar wajib diisi.'; end if;
  if coalesce((p ->> 'stok_minimum')::numeric, -1) < 0 then raise exception 'Stok minimum tidak boleh negatif.'; end if;
  if coalesce((p ->> 'batas_umur')::int, -1) < 0 then raise exception 'Batas umur diisi angka hari, 0 bila tidak dibatasi.'; end if;
  if jsonb_typeof(p -> 'satuan') is distinct from 'array' or jsonb_array_length(p -> 'satuan') = 0 then
    raise exception 'Isi minimal satu satuan jual.'; end if;
  if v_foto <> '' and v_foto !~ '^https?://[^/]+/storage/v1/object/public/foto-barang/[A-Za-z0-9._-]+$' then
    raise exception 'Alamat foto tidak valid.'; end if;

  if v_id is null then
    insert into public.produk (nama_produk, kategori, satuan_dasar, stok_minimum, batas_umur_hari, tampil_di_web, foto_url)
    values (left(btrim(p ->> 'nama'), 80), left(btrim(p ->> 'kategori'), 40), left(v_dasar, 20), (p ->> 'stok_minimum')::numeric,
      (p ->> 'batas_umur')::int, coalesce((p ->> 'tampil')::boolean, true), v_foto) returning id_produk into v_id;
  else
    update public.produk set nama_produk = left(btrim(p ->> 'nama'), 80), kategori = left(btrim(p ->> 'kategori'), 40),
      satuan_dasar = left(v_dasar, 20), stok_minimum = (p ->> 'stok_minimum')::numeric, batas_umur_hari = (p ->> 'batas_umur')::int,
      tampil_di_web = coalesce((p ->> 'tampil')::boolean, true), foto_url = v_foto where id_produk = v_id;
    if not found then raise exception 'Barang tidak ditemukan.'; end if;
  end if;

  for x in select * from jsonb_array_elements(p -> 'satuan') loop
    v_i := v_i + 1;
    v_nama := case when v_i = 1 then v_dasar else btrim(coalesce(x ->> 'nama', '')) end;
    v_isi := case when v_i = 1 then 1 else (x ->> 'isi')::numeric end;
    v_harga := (x ->> 'harga')::bigint; v_sat := nullif(x ->> 'id', '')::uuid;
    if v_nama = '' then raise exception 'Nama satuan baris % wajib diisi.', v_i; end if;
    if coalesce(v_isi, 0) <= 0 then raise exception 'Isi satuan % harus lebih dari 0.', v_nama; end if;
    if coalesce(v_harga, 0) <= 0 then raise exception 'Harga jual satuan % wajib diisi.', v_nama; end if;
    if v_sat is not null then
      update public.satuan_produk set nama_satuan = left(v_nama, 20), isi_satuan_dasar = v_isi, harga_jual = v_harga, aktif = true
       where id_satuan = v_sat and id_produk = v_id;
      if not found then raise exception 'Satuan tidak ditemukan.'; end if;
    else
      insert into public.satuan_produk (id_produk, nama_satuan, isi_satuan_dasar, harga_jual)
      values (v_id, left(v_nama, 20), v_isi, v_harga) returning id_satuan into v_sat;
    end if;
    v_dipakai := v_dipakai || v_sat;
  end loop;
  -- Satuan yang dihapus hanya dinonaktifkan supaya nota lama tetap utuh.
  update public.satuan_produk set aktif = false where id_produk = v_id and not (id_satuan = any (v_dipakai));
  if exists (select 1 from public.satuan_produk where id_produk = v_id and aktif group by lower(nama_satuan) having count(*) > 1) then
    raise exception 'Nama satuan tidak boleh sama.'; end if;
  return v_id;
end $$;

create or replace function public.atur_tampil_web(p_id uuid, p_tampil boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.wajib_pemilik();
  update public.produk set tampil_di_web = p_tampil where id_produk = p_id;
  if not found then raise exception 'Barang tidak ditemukan.'; end if;
end $$;

-- Barang masuk = kiriman (batch) baru. Bila ada pesanan yang disetujui saat stok kurang,
-- kiriman ini dipakai dulu untuk pesanan tersebut (paling lama dulu).
create or replace function public.catat_barang_masuk(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := (p ->> 'id')::uuid; v_produk uuid := (p ->> 'id_produk')::uuid; s public.satuan_produk;
  v_q numeric := (p ->> 'jumlah')::numeric; v_isi numeric; v_beli bigint := (p ->> 'harga_beli')::bigint;
  v_tgl date := (p ->> 'tanggal')::date; v_masuk numeric; v_sisa numeric; v_pakai numeric; v_dipakai jsonb := '[]'; d record; v_lama bigint;
begin
  perform app.wajib_pemilik();
  if v_id is null then raise exception 'Data barang masuk tidak lengkap.'; end if;
  perform 1 from public.produk where id_produk = v_produk for update;
  if not found then raise exception 'Barang tidak ditemukan.'; end if;
  if exists (select 1 from public.batch_stok where id_batch = v_id) then return '[]'; end if;
  select * into s from public.satuan_produk where id_satuan = (p ->> 'id_satuan')::uuid and id_produk = v_produk;
  if not found then raise exception 'Pilih satuan beli.'; end if;
  if coalesce(v_q, 0) <= 0 or coalesce(v_beli, 0) <= 0 then raise exception 'Jumlah dan harga beli wajib diisi.'; end if;
  v_isi := case when s.isi_satuan_dasar = 1 then 1 else (p ->> 'isi')::numeric end;
  if coalesce(v_isi, 0) <= 0 then raise exception 'Isi per % harus lebih dari 0.', s.nama_satuan; end if;
  if btrim(coalesce(p ->> 'pemasok', '')) = '' then raise exception 'Nama pemasok wajib diisi.'; end if;
  if v_tgl is null then raise exception 'Tanggal masuk wajib diisi.'; end if;
  if v_tgl > app.hari_ini() then raise exception 'Tanggal tidak boleh di masa depan.'; end if;
  v_masuk := round(v_q * v_isi, 3); v_sisa := v_masuk;
  if v_masuk > 10000000 then raise exception 'Jumlah barang masuk terlalu besar. Periksa lagi.'; end if;
  insert into public.batch_stok (id_batch, id_produk, pemasok, tanggal_masuk, jumlah_masuk, sisa, harga_beli)
  values (v_id, v_produk, left(btrim(p ->> 'pemasok'), 80), v_tgl, v_masuk, v_masuk, v_beli);

  for d in select dp.*, o.kode from public.detail_pesanan dp join public.satuan_produk sp using (id_satuan) join public.pesanan o using (id_pesanan)
            where sp.id_produk = v_produk and dp.jumlah_kurang > 0 and o.status = 'disetujui' order by o.tanggal, dp.urutan for update of dp loop
    exit when v_sisa <= 0;
    v_pakai := least(v_sisa, d.jumlah_kurang); v_sisa := v_sisa - v_pakai;
    -- modal perkiraan untuk bagian yang kurang diganti dengan harga beli sebenarnya
    select coalesce(sum((e ->> 'jumlah')::numeric * b.harga_beli), 0)::bigint into v_lama
      from jsonb_array_elements(d.batch_terpakai) e join public.batch_stok b on b.id_batch = (e ->> 'id_batch')::uuid;
    update public.detail_pesanan set jumlah_kurang = jumlah_kurang - v_pakai,
      batch_terpakai = batch_terpakai || jsonb_build_object('id_batch', v_id, 'jumlah', v_pakai, 'tanggal', v_tgl),
      modal = v_lama + round(v_pakai * v_beli) + round((d.jumlah_kurang - v_pakai) * v_beli)
     where id_detail = d.id_detail;
    v_dipakai := v_dipakai || jsonb_build_object('kode', d.kode, 'jumlah', v_pakai);
  end loop;
  update public.batch_stok set sisa = v_sisa where id_batch = v_id;
  return v_dipakai;
end $$;

-- Hitung ulang stok dan barang rusak (C4). Riwayat tidak bisa dihapus.
create or replace function public.hitung_ulang_stok(p jsonb) returns numeric
language plpgsql security definer set search_path = '' as $$
declare v_produk uuid := (p ->> 'id_produk')::uuid; v_fisik numeric := (p ->> 'hasil')::numeric; v_alasan text := p ->> 'alasan';
  v_batch uuid := nullif(p ->> 'id_batch', '')::uuid; v_cat text := left(btrim(coalesce(p ->> 'catatan', '')), 200);
  v_sistem numeric; v_beda numeric; b public.batch_stok; v_q numeric;
begin
  perform app.wajib_pemilik();
  perform 1 from public.produk where id_produk = v_produk for update;
  if not found then raise exception 'Barang tidak ditemukan.'; end if;
  if v_fisik is null then raise exception 'Isi hasil hitung.'; end if;
  if v_fisik < 0 then raise exception 'Hasil hitung tidak boleh negatif.'; end if;
  select coalesce(sum(sisa), 0) into v_sistem from public.batch_stok where id_produk = v_produk;
  if (p ->> 'sistem') is not null and (p ->> 'sistem')::numeric <> v_sistem then
    raise exception 'Stok baru saja berubah menjadi %. Periksa lagi hasil hitungnya.', trim_scale(v_sistem); end if;
  v_beda := round(v_fisik, 3) - v_sistem;
  if v_beda = 0 then
    select * into b from public.batch_stok where id_produk = v_produk order by tanggal_masuk desc, dibuat desc limit 1;
    if found then insert into public.penyesuaian_stok (id_batch, jumlah_sistem, jumlah_fisik, alasan, catatan)
      values (b.id_batch, b.sisa, b.sisa, 'cocok', v_cat); end if;
    return 0;
  end if;
  if v_alasan is null or v_alasan not in ('salah catat','rusak','hilang') then raise exception 'Pilih alasan selisih.'; end if;
  if v_beda > 0 and v_alasan <> 'salah catat' then
    raise exception 'Barang rusak atau hilang mengurangi stok, hasil hitung harus lebih kecil dari angka aplikasi.'; end if;
  if v_alasan = 'rusak' then
    select * into b from public.batch_stok where id_batch = v_batch and id_produk = v_produk;
    if not found then raise exception 'Pilih kiriman yang rusak.'; end if;
    if -v_beda > b.sisa then raise exception 'Kiriman itu hanya bersisa %.', trim_scale(b.sisa); end if;
    update public.batch_stok set sisa = sisa + v_beda where id_batch = b.id_batch;
    insert into public.penyesuaian_stok (id_batch, jumlah_sistem, jumlah_fisik, alasan, catatan)
    values (b.id_batch, b.sisa, b.sisa + v_beda, v_alasan, v_cat);
  elsif v_beda < 0 then
    v_q := -v_beda;
    for b in select * from public.batch_stok where id_produk = v_produk and sisa > 0 order by tanggal_masuk, dibuat, id_batch loop
      exit when v_q <= 0;
      update public.batch_stok set sisa = b.sisa - least(b.sisa, v_q) where id_batch = b.id_batch;
      insert into public.penyesuaian_stok (id_batch, jumlah_sistem, jumlah_fisik, alasan, catatan)
      values (b.id_batch, b.sisa, b.sisa - least(b.sisa, v_q), v_alasan, v_cat);
      v_q := v_q - least(b.sisa, v_q);
    end loop;
  else
    select * into b from public.batch_stok where id_produk = v_produk order by tanggal_masuk desc, dibuat desc limit 1;
    if not found then
      insert into public.batch_stok (id_produk, pemasok, jumlah_masuk, sisa, harga_beli)
      values (v_produk, 'Penyesuaian stok', 0, 0, 0) returning * into b;
    end if;
    update public.batch_stok set sisa = sisa + v_beda where id_batch = b.id_batch;
    insert into public.penyesuaian_stok (id_batch, jumlah_sistem, jumlah_fisik, alasan, catatan)
    values (b.id_batch, b.sisa, b.sisa + v_beda, v_alasan, v_cat);
  end if;
  return v_beda;
end $$;

-- Stok per barang: bisa dijual, titipan, dan kiriman tertua yang masih ada.
create or replace view public.stok_barang with (security_invoker = true) as
select pr.id_produk,
  coalesce((select sum(b.sisa) from public.batch_stok b where b.id_produk = pr.id_produk), 0) as stok_jual,
  coalesce((select sum(b.sisa * b.harga_beli) from public.batch_stok b where b.id_produk = pr.id_produk), 0) as nilai_stok,
  coalesce((select sum(d.jumlah_dasar - coalesce((select sum(k.jumlah_dikirim) from public.pengiriman k
        join public.surat_jalan sj using (id_sj) where k.id_detail = d.id_detail and sj.status <> 'batal'), 0))
      from public.detail_pesanan d join public.satuan_produk sp using (id_satuan) join public.pesanan o using (id_pesanan)
     where sp.id_produk = pr.id_produk and o.status = 'disetujui' and o.cara_ambil = 'titip'), 0) as titipan,
  coalesce((select sum(d.jumlah_kurang) from public.detail_pesanan d join public.satuan_produk sp using (id_satuan)
      join public.pesanan o using (id_pesanan)
     where sp.id_produk = pr.id_produk and o.status = 'disetujui' and o.cara_ambil = 'titip'), 0) as titipan_kurang,
  (select min(b.tanggal_masuk) from public.batch_stok b where b.id_produk = pr.id_produk and b.sisa > 0) as batch_tertua,
  -- Seberapa sering terjual 90 hari terakhir, untuk urutan di kasir
  (select count(distinct o.id_pesanan) from public.detail_pesanan d join public.satuan_produk sp using (id_satuan)
      join public.pesanan o using (id_pesanan)
     where sp.id_produk = pr.id_produk and o.status = 'disetujui' and o.tanggal > now() - interval '90 days') as sering
from public.produk pr;
revoke all on public.stok_barang from anon, authenticated;
grant select on public.stok_barang to authenticated;

-- Penjualan per bulan untuk forecasting: 6 bulan penuh terakhir, sejak bulan penjualan pertama.
create or replace function public.penjualan_bulanan(p_produk uuid) returns table (bulan date, jumlah numeric)
language sql stable security definer set search_path = '' as $$
  with jual as (
    select date_trunc('month', o.tanggal at time zone 'Asia/Jakarta')::date as bln, sum(d.jumlah_dasar) as q
      from public.detail_pesanan d join public.satuan_produk sp using (id_satuan) join public.pesanan o using (id_pesanan)
     where sp.id_produk = p_produk and o.status = 'disetujui' and app.adalah_pemilik()
     group by 1),
  batas as (select date_trunc('month', app.hari_ini())::date as kini, (select min(bln) from jual) as awal)
  select g::date, coalesce(j.q, 0)
    from batas, generate_series(greatest(awal, (kini - interval '6 months')::date), kini - interval '1 month', interval '1 month') g
    left join jual j on j.bln = g::date
   where awal is not null
   order by 1
$$;

create or replace function public.simpan_forecasting(p_produk uuid, p_hasil numeric, p_mape numeric, p_saran numeric) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.wajib_pemilik();
  insert into public.forecasting (id_produk, periode, hasil_perkiraan, mape, saran_beli)
  values (p_produk, date_trunc('month', app.hari_ini())::date, p_hasil, p_mape, p_saran)
  on conflict (id_produk, periode) do nothing;
end $$;

-- Laporan (D5) untuk rentang tanggal
create or replace function public.laporan(p_dari date, p_sampai date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.wajib_pemilik();
  return (
    with o as (select * from public.pesanan where status = 'disetujui'
        and (tanggal at time zone 'Asia/Jakarta')::date between p_dari and p_sampai),
    d as (select dp.*, pr.id_produk, pr.nama_produk, pr.satuan_dasar, pr.kategori, pr.foto_url from public.detail_pesanan dp join o using (id_pesanan)
        join public.satuan_produk sp using (id_satuan) join public.produk pr using (id_produk)),
    b as (select pb.jumlah, ps.metode_bayar from public.pembayaran pb join public.pesanan ps using (id_pesanan)
        where ps.status = 'disetujui' and pb.tanggal between p_dari and p_sampai)
    select jsonb_build_object(
      'penjualan', (select coalesce(sum(total), 0) from o),
      'untung', (select coalesce(sum(total), 0) from o) - (select coalesce(sum(modal), 0) from d),
      'masuk_tunai', (select coalesce(sum(jumlah), 0) from b where metode_bayar <> 'bon'),
      'masuk_bon', (select coalesce(sum(jumlah), 0) from b where metode_bayar = 'bon'),
      'bon_belum', (select coalesce(sum(ps.total + ps.ongkir - coalesce((select sum(jumlah) from public.pembayaran x where x.id_pesanan = ps.id_pesanan), 0)), 0)
                      from public.pesanan ps where ps.status = 'disetujui' and ps.metode_bayar = 'bon'),
      'nilai_stok', (select coalesce(sum(sisa * harga_beli), 0) from public.batch_stok),
      'terlaris', (select coalesce(jsonb_agg(t), '[]') from (select nama_produk, satuan_dasar, kategori, foto_url, sum(jumlah_dasar) as jumlah
                      from d group by id_produk, nama_produk, satuan_dasar, kategori, foto_url order by sum(jumlah_dasar) desc limit 3) t)));
end $$;

grant execute on function public.simpan_barang(jsonb), public.atur_tampil_web(uuid, boolean), public.catat_barang_masuk(jsonb),
  public.hitung_ulang_stok(jsonb), public.penjualan_bulanan(uuid), public.simpan_forecasting(uuid, numeric, numeric, numeric),
  public.laporan(date, date) to authenticated;
