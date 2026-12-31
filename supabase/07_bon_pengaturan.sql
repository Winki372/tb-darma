-- ============================================================
-- TB DARMA · 07 · Bon, pelanggan, profil toko, hitungan menu (D3, D4, D7, D8)
-- ============================================================

-- Ringkasan nota: sudah dibayar, sisa, dan surat jalan yang masih berlaku.
create or replace view public.nota with (security_invoker = true) as
select o.*, c.nama as nama_pelanggan, c.no_wa, c.tipe, o.total + o.ongkir as tagihan, b.dibayar,
  case when o.status = 'disetujui' then greatest(o.total + o.ongkir - b.dibayar, 0) else 0 end as sisa,
  (o.status = 'disetujui' and o.cara_ambil = 'diantar' and not exists (
     select 1 from public.surat_jalan z where z.id_pesanan = o.id_pesanan and z.status <> 'batal')) as perlu_surat_jalan
from public.pesanan o join public.pelanggan c using (id_pelanggan)
cross join lateral (select coalesce(sum(jumlah), 0)::bigint as dibayar from public.pembayaran p where p.id_pesanan = o.id_pesanan) b;
revoke all on public.nota from anon, authenticated;
grant select on public.nota to authenticated;

-- Titipan yang masih harus dikirim
create or replace view public.titipan with (security_invoker = true) as
select * from (
  select d.id_detail, d.id_pesanan, o.kode, o.tanggal, o.alamat_kirim, c.nama as nama_pelanggan, pr.id_produk, pr.nama_produk, pr.kategori,
    pr.foto_url, pr.satuan_dasar, d.jumlah_dasar, k.dikirim, d.jumlah_dasar - k.dikirim as sisa
  from public.detail_pesanan d join public.pesanan o using (id_pesanan) join public.pelanggan c using (id_pelanggan)
  join public.satuan_produk sp using (id_satuan) join public.produk pr using (id_produk)
  cross join lateral (select coalesce(sum(x.jumlah_dikirim), 0) as dikirim from public.pengiriman x join public.surat_jalan z using (id_sj)
                       where x.id_detail = d.id_detail and z.status <> 'batal') k
  where o.status = 'disetujui' and o.cara_ambil = 'titip') t
where t.sisa > 0;
revoke all on public.titipan from anon, authenticated;
grant select on public.titipan to authenticated;

create or replace function public.bayar_bon(p jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := (p ->> 'id')::uuid; v_pel uuid := (p ->> 'id_pelanggan')::uuid; v_nota uuid := nullif(p ->> 'id_pesanan', '')::uuid;
  v_jml bigint := (p ->> 'jumlah')::bigint; v_met text := p ->> 'metode'; v_ref text; v_sisa_total bigint; v_sisa bigint; v_pakai bigint; r record;
begin
  perform app.wajib_pemilik();
  if v_id is null then raise exception 'Data pembayaran tidak lengkap.'; end if;
  perform 1 from public.pelanggan where id_pelanggan = v_pel for update;
  if not found then raise exception 'Pelanggan tidak ditemukan.'; end if;
  if exists (select 1 from public.pembayaran where id_bayar = v_id) then return 0; end if;
  if coalesce(v_jml, 0) <= 0 then raise exception 'Isi jumlah pembayaran.'; end if;
  if v_met is null or v_met not in ('tunai','transfer') then raise exception 'Pilih metode pembayaran.'; end if;
  v_ref := case when v_met = 'transfer' then left(btrim(coalesce(p ->> 'ref', '')), 60) else '' end;
  select coalesce(sum(sisa), 0) into v_sisa_total from public.nota
   where id_pelanggan = v_pel and metode_bayar = 'bon' and sisa > 0 and (v_nota is null or id_pesanan = v_nota);
  if v_sisa_total = 0 then raise exception 'Bon ini sudah lunas.'; end if;
  if v_jml > v_sisa_total then
    raise exception 'Melebihi sisa % (Rp%).', case when v_nota is null then 'bon' else 'nota' end, replace(to_char(v_sisa_total, 'FM999,999,999,999'), ',', '.'); end if;
  v_sisa := v_jml;
  for r in select id_pesanan, sisa from public.nota where id_pelanggan = v_pel and metode_bayar = 'bon' and sisa > 0
            and (v_nota is null or id_pesanan = v_nota) order by tanggal, kode loop
    exit when v_sisa <= 0;
    v_pakai := least(v_sisa, r.sisa);
    insert into public.pembayaran (id_bayar, id_pesanan, jumlah, metode, no_referensi) values (v_id, r.id_pesanan, v_pakai, v_met, v_ref);
    v_sisa := v_sisa - v_pakai; v_id := gen_random_uuid();
  end loop;
  return v_jml;
end $$;

create or replace function public.simpan_pelanggan(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid; v_nama text := btrim(coalesce(p ->> 'nama', '')); v_wa text := '';
begin
  perform app.wajib_pemilik();
  if v_nama = '' then raise exception 'Nama pelanggan wajib diisi.'; end if;
  if btrim(coalesce(p ->> 'wa', '')) <> '' then
    v_wa := app.wa_normal(p ->> 'wa');
    if v_wa is null then raise exception 'Masukkan nomor WA Indonesia yang valid, contoh 081234567890.'; end if;
  end if;
  if coalesce(p ->> 'tipe', '') not in ('mandor','tukang','perorangan') then raise exception 'Pilih tipe pelanggan.'; end if;
  if v_wa <> '' and exists (select 1 from public.pelanggan where no_wa = v_wa and id_pelanggan is distinct from v_id) then
    raise exception 'Nomor WA ini sudah dipakai pelanggan lain.'; end if;
  if v_id is null then
    insert into public.pelanggan (nama, no_wa, tipe) values (left(v_nama, 60), v_wa, p ->> 'tipe') returning id_pelanggan into v_id;
  else
    update public.pelanggan set nama = left(v_nama, 60), no_wa = v_wa, tipe = p ->> 'tipe' where id_pelanggan = v_id and tipe <> 'umum';
    if not found then raise exception 'Pelanggan tidak ditemukan.'; end if;
  end if;
  return v_id;
end $$;

create or replace function public.hapus_pelanggan(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.wajib_pemilik();
  if exists (select 1 from public.nota where id_pelanggan = p_id and metode_bayar = 'bon' and sisa > 0) then
    raise exception 'Pelanggan yang masih punya bon tidak bisa dihapus.'; end if;
  if exists (select 1 from public.pesanan where id_pelanggan = p_id) then
    raise exception 'Pelanggan ini sudah punya riwayat transaksi, jadi tidak bisa dihapus.'; end if;
  delete from public.pelanggan where id_pelanggan = p_id and tipe <> 'umum';
end $$;

create or replace function public.simpan_profil(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_wa text; v_hari smallint[]; v_khusus jsonb; h record;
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
  -- Jam khusus hanya untuk hari yang dibuka. Bila tidak dikirim, jam khusus yang lama tetap.
  if jsonb_typeof(p -> 'jam_khusus') = 'object' then
    v_khusus := '{}';
    for h in select key, value from jsonb_each(p -> 'jam_khusus') where key ~ '^[0-6]$' loop
      continue when not (h.key::smallint = any(v_hari));
      if coalesce(h.value ->> 0, '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or coalesce(h.value ->> 1, '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
         or (h.value ->> 0) >= (h.value ->> 1) then raise exception 'Jam tutup harus setelah jam buka, termasuk di hari dengan jam berbeda.'; end if;
      v_khusus := v_khusus || jsonb_build_object(h.key, jsonb_build_array(h.value ->> 0, h.value ->> 1));
    end loop;
  end if;
  if coalesce((p ->> 'ongkir_dasar')::bigint, 0) < 0 or coalesce((p ->> 'ongkir_jarak')::numeric, 0) < 0
     or coalesce((p ->> 'ongkir_per_km')::bigint, 0) < 0 or coalesce((p ->> 'ongkir_gratis')::bigint, 0) < 0 then
    raise exception 'Aturan ongkos kirim tidak boleh negatif.'; end if;
  update public.profil_toko set nama_toko = left(btrim(p ->> 'nama'), 60), alamat = left(btrim(coalesce(p ->> 'alamat', '')), 200), no_wa = v_wa,
    deskripsi = left(btrim(coalesce(p ->> 'deskripsi', '')), 300), status_toko = p ->> 'status', pesan_libur = left(btrim(coalesce(p ->> 'pesan_libur', '')), 200),
    hari_buka = v_hari, jam_buka = (p ->> 'buka')::time, jam_tutup = (p ->> 'tutup')::time, jam_khusus = coalesce(v_khusus, jam_khusus),
    lat = coalesce((p ->> 'lat')::float8, lat), lng = coalesce((p ->> 'lng')::float8, lng), ukuran_nota = (p ->> 'ukuran_nota')::smallint,
    ongkir_dasar = coalesce((p ->> 'ongkir_dasar')::bigint, ongkir_dasar), ongkir_jarak = coalesce((p ->> 'ongkir_jarak')::numeric, ongkir_jarak),
    ongkir_per_km = coalesce((p ->> 'ongkir_per_km')::bigint, ongkir_per_km), ongkir_gratis = coalesce((p ->> 'ongkir_gratis')::bigint, ongkir_gratis)
  where id_profil = 1;
end $$;

-- Angka kecil di menu bawah dan beranda
create or replace function public.hitungan_menu() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when app.adalah_pemilik() then jsonb_build_object(
    'pesanan', (select count(*) from public.pesanan where status = 'menunggu' and tanggal >= now() - interval '24 hours'),
    'kiriman', (select count(*) from public.nota where perlu_surat_jalan) + (select count(*) from public.surat_jalan where status = 'dikirim')) end
$$;

create or replace function public.uang_masuk(p_tanggal date) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when app.adalah_pemilik() then jsonb_build_object(
    'tunai', coalesce(sum(b.jumlah) filter (where o.metode_bayar <> 'bon'), 0),
    'bon', coalesce(sum(b.jumlah) filter (where o.metode_bayar = 'bon'), 0)) end
  from public.pembayaran b join public.pesanan o using (id_pesanan) where b.tanggal = p_tanggal and o.status = 'disetujui'
$$;

grant execute on function public.bayar_bon(jsonb), public.simpan_pelanggan(jsonb), public.hapus_pelanggan(uuid),
  public.simpan_profil(jsonb), public.hitungan_menu(), public.uang_masuk(date) to authenticated;
