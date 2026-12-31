-- ============================================================
-- TB DARMA · 14 · Jam buka yang berbeda di hari tertentu + perbaikan "Simpan Profil"
-- Hanya untuk database yang sudah terpasang. Sudah mencakup file 13.
-- Jalankan sekali di SQL Editor Supabase, SEBELUM kode barunya di-push.
-- Aman dijalankan lebih dari sekali. Barang, transaksi, dan pelanggan tidak berubah.
-- ============================================================
alter table public.profil_toko
  add column if not exists jam_khusus jsonb not null default '{}' check (jsonb_typeof(jam_khusus) = 'object');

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

-- Memberi tahu API bahwa ada kolom baru
notify pgrst, 'reload schema';
