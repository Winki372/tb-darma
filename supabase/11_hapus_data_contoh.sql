-- ============================================================
-- TB DARMA · 11 · HAPUS SEMUA barang, transaksi, dan pelanggan
-- Dipakai SEKALI sebelum toko mulai memakai data asli. Tidak bisa dibatalkan.
-- Profil toko, akun pemilik, dan "Pembeli umum" tidak ikut terhapus.
-- ============================================================
begin;
truncate public.pengiriman, public.surat_jalan, public.pembayaran, public.detail_pesanan, public.pesanan,
  public.penyesuaian_stok, public.batch_stok, public.forecasting, public.satuan_produk, public.produk;
delete from public.pelanggan where tipe <> 'umum';
commit;
select (select count(*) from public.produk) as barang, (select count(*) from public.pesanan) as transaksi;
