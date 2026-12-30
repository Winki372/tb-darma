-- ============================================================
-- TB DARMA · 02 · Row Level Security dan hak akses
-- Prinsip: semua tertutup, lalu dibuka seperlunya.
--   Pembeli (anon)  : hanya membaca profil dan barang yang tampil di web.
--   Pemilik toko    : membaca semua tabel. MENULIS hanya lewat fungsi.
--   Akun lain       : tidak melihat apa pun, walaupun berhasil login.
-- ============================================================

-- Tanda "pemilik" disimpan di app_metadata, yang hanya bisa diubah dari dashboard/SQL.
create or replace function app.adalah_pemilik() returns boolean
language sql stable set search_path = '' as
$$ select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'peran', '') = 'pemilik' $$;

create or replace function app.wajib_pemilik() returns void
language plpgsql stable set search_path = '' as $$
begin
  if not app.adalah_pemilik() then
    raise exception 'Sesi habis. Silakan masuk lagi.' using errcode = '42501';
  end if;
end $$;

grant usage on schema app to authenticated;
grant execute on function app.adalah_pemilik() to authenticated;

do $$
declare t text;
begin
  foreach t in array array['profil_toko','produk','satuan_produk','batch_stok','penyesuaian_stok',
    'forecasting','pelanggan','pesanan','detail_pesanan','pembayaran','surat_jalan','pengiriman']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy "pemilik membaca" on public.%I for select to authenticated using ((select app.adalah_pemilik()))', t);
  end loop;
end $$;

-- Pembeli: kolom dibatasi, jadi stok minimum dan batas umur tidak ikut terbaca.
grant select on public.profil_toko to anon;
grant select (id_produk, nama_produk, kategori, satuan_dasar, tampil_di_web, foto_url) on public.produk to anon;
grant select (id_satuan, id_produk, nama_satuan, isi_satuan_dasar, harga_jual, aktif) on public.satuan_produk to anon;

create policy "pembeli melihat profil" on public.profil_toko for select to anon using (true);
create policy "pembeli melihat barang web" on public.produk for select to anon using (tampil_di_web);
create policy "pembeli melihat satuan web" on public.satuan_produk for select to anon
  using (aktif and exists (select 1 from public.produk p where p.id_produk = satuan_produk.id_produk and p.tampil_di_web));

-- Foto barang: siapa pun boleh melihat, hanya pemilik yang boleh mengunggah.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('foto-barang', 'foto-barang', true, 400000, array['image/webp','image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 400000,
  allowed_mime_types = array['image/webp','image/jpeg'];

create policy "pemilik mengunggah foto" on storage.objects for insert to authenticated
  with check (bucket_id = 'foto-barang' and (select app.adalah_pemilik()));
