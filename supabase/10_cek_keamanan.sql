-- ============================================================
-- TB DARMA · 10 · Pemeriksaan keamanan. Semua baris harus "AMAN".
-- Jalankan ulang setiap kali ada perubahan database.
-- ============================================================
with tabel as (
  select count(*) filter (where relrowsecurity) as aktif, count(*) as semua from pg_class
   where relnamespace = 'public'::regnamespace and relkind = 'r'),
tulis as (
  select count(*) as n from pg_class c, unnest(array['anon','authenticated']) r
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','v')
     and (has_table_privilege(r, c.oid, 'INSERT') or has_table_privilege(r, c.oid, 'UPDATE') or has_table_privilege(r, c.oid, 'DELETE'))),
baca as (
  select string_agg(c.relname, ', ' order by c.relname) as t from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','v') and has_any_column_privilege('anon', c.oid, 'SELECT')),
fungsi as (
  select string_agg(p.proname, ', ' order by p.proname) as f from pg_proc p
   where p.pronamespace = 'public'::regnamespace and p.prorettype <> 'event_trigger'::regtype and has_function_privilege('anon', p.oid, 'EXECUTE')),
pemilik as (select count(*) as n from auth.users where raw_app_meta_data ->> 'peran' = 'pemilik')
select 1 as no, 'RLS aktif di semua tabel (12 dari 12)' as pemeriksaan, aktif || ' dari ' || semua as hasil,
  case when aktif = semua and semua = 12 then 'AMAN' else 'PERIKSA' end as status from tabel
union all select 2, 'Tidak ada tabel yang bisa ditulis langsung lewat API', n || ' tabel', case when n = 0 then 'AMAN' else 'PERIKSA' end from tulis
union all select 3, 'Pembeli hanya bisa membaca profil, barang, dan satuan', t,
  case when t = 'produk, profil_toko, satuan_produk' then 'AMAN' else 'PERIKSA' end from baca
union all select 4, 'Pembeli hanya bisa memanggil 4 fungsi', f,
  case when f = 'buat_pesanan_web, lihat_pesanan, lihat_surat_jalan, terima_surat_jalan' then 'AMAN' else 'PERIKSA' end from fungsi
union all select 5, 'Tepat satu akun pemilik', n || ' akun', case when n = 1 then 'AMAN' else 'PERIKSA' end from pemilik
order by no;
