-- ============================================================
-- TB DARMA · 13 · Perbaikan tombol "Simpan Profil"
-- Jalankan sekali di SQL Editor Supabase. Aman dijalankan lebih dari sekali.
-- Data barang, transaksi, dan pelanggan tidak berubah.
-- ============================================================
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
