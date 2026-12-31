-- ============================================================
-- TB DARMA · 12 · HANYA untuk database yang dipasang sebelum aturan ongkir baru.
-- Kalau kamu memasang dari awal dengan file 01-07 yang baru, file ini TIDAK perlu dijalankan.
-- Aman dijalankan lebih dari sekali. Data barang dan transaksi tidak berubah.
-- ============================================================
alter table public.profil_toko
  add column if not exists ongkir_dasar  bigint not null default 10000 check (ongkir_dasar between 0 and 1000000),
  add column if not exists ongkir_jarak  numeric(5,1) not null default 10 check (ongkir_jarak between 0 and 500),
  add column if not exists ongkir_per_km bigint not null default 2000 check (ongkir_per_km between 0 and 100000),
  add column if not exists ongkir_gratis bigint not null default 300000 check (ongkir_gratis between 0 and 1000000000);

-- Batas gratis ongkir: kira-kira harga 5 sak semen. Hanya mengganti nilai awal yang lama.
alter table public.profil_toko alter column ongkir_gratis set default 300000;
update public.profil_toko set ongkir_gratis = 300000 where ongkir_gratis = 500000;

-- Lokasi toko, bila masih memakai alamat contoh
update public.profil_toko
   set alamat = 'Dusun I, Karang Tengah, Kec. Sragen, Kabupaten Sragen, Jawa Tengah 57216', lat = -7.4146875, lng = 111.0146875
 where alamat = 'Jl. Contoh No. 10';

drop function if exists app.hitung_ongkir(numeric);
create or replace function app.hitung_ongkir(km numeric, belanja bigint) returns bigint
language sql stable set search_path = '' as $$
  select (case when t.ongkir_gratis > 0 and belanja >= t.ongkir_gratis then 0
               else t.ongkir_dasar + ceil(greatest(km - t.ongkir_jarak, 0)) * t.ongkir_per_km end)::bigint
    from public.profil_toko t
$$;

create or replace function public.buat_pesanan_web(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := (p ->> 'id')::uuid;
  v_nama text := btrim(coalesce(p ->> 'nama', ''));
  v_wa text := app.wa_normal(p ->> 'wa');
  v_wap text := '';
  v_ambil text := p ->> 'ambil';
  v_bayar text := p ->> 'bayar';
  v_alamat text := btrim(coalesce(p ->> 'alamat', ''));
  v_lat float8; v_lng float8; v_km numeric; v_ongkir bigint := 0;
  v_pel uuid; v_total bigint := 0; v_n int := 0;
  x jsonb; s record; v_q numeric;
begin
  if v_id is null then raise exception 'Data pesanan tidak lengkap.'; end if;
  -- Tombol tertekan dua kali atau sinyal putus: pesanan yang sama tidak dibuat ulang.
  perform pg_advisory_xact_lock(hashtext('pesan-' || v_id::text));
  if exists (select 1 from public.pesanan where id_pesanan = v_id) then return v_id; end if;

  if v_nama = '' or length(v_nama) > 60 then raise exception 'Nama wajib diisi (maksimal 60 huruf).'; end if;
  if v_wa is null then raise exception 'Masukkan nomor WA Indonesia yang valid, contoh 081234567890.'; end if;
  if btrim(coalesce(p ->> 'wa_penerima', '')) <> '' then
    v_wap := app.wa_normal(p ->> 'wa_penerima');
    if v_wap is null then raise exception 'Nomor WA penerima tidak valid.'; end if;
  end if;
  if v_ambil is null or v_ambil not in ('dibawa','diantar','titip') then raise exception 'Pilih cara pengiriman.'; end if;
  if v_bayar is null or v_bayar not in ('tunai','transfer') then raise exception 'Pilih metode pembayaran.'; end if;
  if jsonb_typeof(p -> 'barang') is distinct from 'array' or jsonb_array_length(p -> 'barang') = 0
    then raise exception 'Keranjang masih kosong.'; end if;
  if jsonb_array_length(p -> 'barang') > 40 then raise exception 'Maksimal 40 barang dalam satu pesanan.'; end if;

  if v_ambil <> 'dibawa' then
    v_lat := (p ->> 'lat')::float8; v_lng := (p ->> 'lng')::float8;
    if v_lat is null or v_lng is null or v_lat not between -11.5 and 6.5 or v_lng not between 94 and 142
      then raise exception 'Pilih titik lokasi kirim di peta.'; end if;
    if v_alamat = '' then raise exception 'Alamat detail wajib diisi untuk barang diantar atau dititip.'; end if;
    select app.jarak_km(t.lat, t.lng, v_lat, v_lng) into v_km from public.profil_toko t;
  end if;

  -- Pembatas pesanan iseng
  if (select count(*) from public.pesanan o join public.pelanggan c using (id_pelanggan)
       where c.no_wa = v_wa and o.status = 'menunggu' and o.tanggal > now() - interval '24 hours') >= 5
    then raise exception 'Masih ada 5 pesanan yang menunggu konfirmasi dari nomor ini. Tunggu balasan toko dulu.'; end if;
  if (select count(*) from public.pesanan
       where status = 'menunggu' and tanggal > now() - interval '24 hours') >= 200
    then raise exception 'Pesanan sedang penuh. Silakan hubungi toko lewat WhatsApp.'; end if;

  insert into public.pelanggan (nama, no_wa, tipe) values (v_nama, v_wa, 'perorangan')
    on conflict (no_wa) where no_wa <> '' do nothing;
  select id_pelanggan into v_pel from public.pelanggan where no_wa = v_wa;

  insert into public.pesanan (id_pesanan, kode, id_pelanggan, nama_pemesan, sumber, status, metode_bayar, cara_ambil,
      alamat_kirim, patokan, lat, lng, jarak_km, ongkir, wa_penerima, catatan)
  values (v_id, app.kode_baru('WEB'), v_pel, v_nama, 'web', 'menunggu', v_bayar, v_ambil,
      case when v_ambil = 'dibawa' then '' else left(v_alamat, 250) end,
      case when v_ambil = 'dibawa' then '' else left(btrim(coalesce(p ->> 'patokan', '')), 150) end,
      v_lat, v_lng, v_km, v_ongkir, v_wap, left(btrim(coalesce(p ->> 'catatan', '')), 300));

  for x in select * from jsonb_array_elements(p -> 'barang') loop
    v_n := v_n + 1;
    select sp.*, pr.nama_produk into s from public.satuan_produk sp join public.produk pr using (id_produk)
     where sp.id_satuan = (x ->> 'id_satuan')::uuid and sp.aktif and pr.tampil_di_web;
    if not found then raise exception 'Ada barang yang sudah tidak dijual. Hapus dari keranjang lalu coba lagi.'; end if;
    v_q := round((x ->> 'jumlah')::numeric, 3);
    if v_q is null or v_q <= 0 or v_q > 100000 then raise exception 'Jumlah % tidak valid.', s.nama_produk; end if;
    if s.harga_jual is distinct from (x ->> 'harga')::bigint then
      raise exception 'Harga % berubah. Periksa harga baru di keranjang.', s.nama_produk using errcode = 'PH001'; end if;
    insert into public.detail_pesanan (id_pesanan, id_satuan, urutan, nama_satuan, isi_satuan, jumlah, jumlah_dasar, harga_satuan, catatan)
    values (v_id, s.id_satuan, v_n, s.nama_satuan, s.isi_satuan_dasar, v_q, v_q * s.isi_satuan_dasar, s.harga_jual,
            left(btrim(coalesce(x ->> 'catatan', '')), 200));
    v_total := v_total + round(v_q * s.harga_jual);
  end loop;
  if v_ambil <> 'dibawa' then v_ongkir := app.hitung_ongkir(v_km, v_total); end if;
  update public.pesanan set total = v_total, ongkir = v_ongkir where id_pesanan = v_id;
  return v_id;
end $$;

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

create or replace function public.simpan_profil(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_wa text; v_hari smallint[];
begin
  perform app.wajib_pemilik();
  if btrim(coalesce(p ->> 'nama', '')) = '' then raise exception 'Nama toko wajib diisi.'; end if;
  if btrim(coalesce(p ->> 'wa', '')) = '' then raise exception 'Nomor WhatsApp wajib diisi.'; end if;
  v_wa := app.wa_normal(p ->> 'wa');
  if v_wa is null then raise exception 'Masukkan nomor WA Indonesia yang valid, contoh 081234567890.'; end if;
  select array_agg(distinct value::smallint) into v_hari from jsonb_array_elements_text(coalesce(p -> 'hari', '[]')) where value ~ '^[0-6]$';
  if v_hari is null then raise exception 'Pilih minimal satu hari operasional.'; end if;
  if coalesce(p ->> 'buka', '') = '' or coalesce(p ->> 'tutup', '') = '' or (p ->> 'buka')::time >= (p ->> 'tutup')::time then
    raise exception 'Jam tutup harus setelah jam buka.'; end if;
  if coalesce((p ->> 'ongkir_dasar')::bigint, 0) < 0 or coalesce((p ->> 'ongkir_jarak')::numeric, 0) < 0
     or coalesce((p ->> 'ongkir_per_km')::bigint, 0) < 0 or coalesce((p ->> 'ongkir_gratis')::bigint, 0) < 0 then
    raise exception 'Aturan ongkos kirim tidak boleh negatif.'; end if;
  update public.profil_toko set nama_toko = left(btrim(p ->> 'nama'), 60), alamat = left(btrim(coalesce(p ->> 'alamat', '')), 200), no_wa = v_wa,
    deskripsi = left(btrim(coalesce(p ->> 'deskripsi', '')), 300), status_toko = p ->> 'status', pesan_libur = left(btrim(coalesce(p ->> 'pesan_libur', '')), 200),
    hari_buka = v_hari, jam_buka = (p ->> 'buka')::time, jam_tutup = (p ->> 'tutup')::time,
    lat = coalesce((p ->> 'lat')::float8, lat), lng = coalesce((p ->> 'lng')::float8, lng), ukuran_nota = (p ->> 'ukuran_nota')::smallint,
    ongkir_dasar = coalesce((p ->> 'ongkir_dasar')::bigint, ongkir_dasar), ongkir_jarak = coalesce((p ->> 'ongkir_jarak')::numeric, ongkir_jarak),
    ongkir_per_km = coalesce((p ->> 'ongkir_per_km')::bigint, ongkir_per_km), ongkir_gratis = coalesce((p ->> 'ongkir_gratis')::bigint, ongkir_gratis)
  where id_profil = 1;
end $$;

select nama_toko, alamat, ongkir_dasar, ongkir_jarak, ongkir_per_km, ongkir_gratis from public.profil_toko;
