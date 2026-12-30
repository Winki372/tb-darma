-- ============================================================
-- TB DARMA · 08 · Menandai akun Pak Sadikin sebagai pemilik
-- 1. Buat dulu akunnya: Authentication > Users > Add user > Create new user
--    (centang "Auto Confirm User").
-- 2. Ganti email di bawah dengan email akun itu, lalu jalankan.
-- ============================================================
update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"peran":"pemilik"}'::jsonb
 where email = 'GANTI_DENGAN_EMAIL_PEMILIK'
returning email, raw_app_meta_data ->> 'peran' as peran;
-- Hasil yang benar: satu baris berisi email dan "pemilik".
-- Kalau kosong, emailnya salah ketik atau akunnya belum dibuat.
