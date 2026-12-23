-- =====================================================================
-- SKEMA DATABASE TB DARMA (12 TABEL + RLS + FUNGSI FIFO + DATA CONTOH)
-- =====================================================================

-- 1. PROFIL_TOKO (1 baris profil publik & pengaturan toko)
CREATE TABLE IF NOT EXISTS public.profil_toko (
  id_profil UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_toko TEXT NOT NULL DEFAULT 'TB Darma',
  alamat TEXT NOT NULL DEFAULT '',
  no_wa TEXT NOT NULL DEFAULT '081200001111',
  deskripsi TEXT NOT NULL DEFAULT '',
  status_toko TEXT NOT NULL DEFAULT 'ikut_jadwal' CHECK (status_toko IN ('ikut_jadwal', 'buka', 'libur')),
  pesan_libur TEXT NOT NULL DEFAULT '',
  hari_buka TEXT[] NOT NULL DEFAULT ARRAY['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'],
  jam_buka TIME NOT NULL DEFAULT '07:30',
  jam_tutup TIME NOT NULL DEFAULT '16:30',
  lat DOUBLE PRECISION NOT NULL DEFAULT -7.5580,
  lng DOUBLE PRECISION NOT NULL DEFAULT 110.8280,
  ukuran_struk INTEGER NOT NULL DEFAULT 58 CHECK (ukuran_struk IN (58, 80)),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. PRODUK
CREATE TABLE IF NOT EXISTS public.produk (
  id_produk UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_produk TEXT NOT NULL,
  kategori TEXT NOT NULL DEFAULT 'Umum',
  satuan_dasar TEXT NOT NULL,
  stok_minimum NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (stok_minimum >= 0),
  batas_umur_hari INTEGER CHECK (batas_umur_hari IS NULL OR batas_umur_hari > 0),
  tampil_di_web BOOLEAN NOT NULL DEFAULT TRUE,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  foto_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. SATUAN_PRODUK
CREATE TABLE IF NOT EXISTS public.satuan_produk (
  id_satuan UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_produk UUID NOT NULL REFERENCES public.produk(id_produk) ON DELETE RESTRICT,
  nama_satuan TEXT NOT NULL,
  isi_satuan_dasar NUMERIC(12,2) NOT NULL CHECK (isi_satuan_dasar > 0),
  harga_jual NUMERIC(14,2) NOT NULL CHECK (harga_jual >= 0),
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. BATCH_STOK (kiriman barang masuk untuk FIFO & umur stok)
CREATE TABLE IF NOT EXISTS public.batch_stok (
  id_batch UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_produk UUID NOT NULL REFERENCES public.produk(id_produk) ON DELETE RESTRICT,
  pemasok TEXT NOT NULL DEFAULT '',
  tanggal_masuk DATE NOT NULL DEFAULT CURRENT_DATE,
  jumlah_masuk NUMERIC(12,2) NOT NULL CHECK (jumlah_masuk > 0),
  sisa NUMERIC(12,2) NOT NULL CHECK (sisa >= 0),
  harga_beli NUMERIC(14,2) NOT NULL CHECK (harga_beli >= 0),
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. PENYESUAIAN_STOK (riwayat stok opname & barang rusak, tidak bisa dihapus)
CREATE TABLE IF NOT EXISTS public.penyesuaian_stok (
  id_penyesuaian UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_produk UUID NOT NULL REFERENCES public.produk(id_produk) ON DELETE RESTRICT,
  id_batch UUID REFERENCES public.batch_stok(id_batch) ON DELETE RESTRICT,
  tanggal TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  jumlah_sistem NUMERIC(12,2) NOT NULL,
  jumlah_fisik NUMERIC(12,2) NOT NULL CHECK (jumlah_fisik >= 0),
  alasan TEXT NOT NULL CHECK (alasan IN ('cocok', 'salah_catat', 'rusak', 'hilang')),
  catatan TEXT NOT NULL DEFAULT '',
  created_by UUID
);

-- 6. FORECASTING (snapshot perkiraan WMA & saran beli)
CREATE TABLE IF NOT EXISTS public.forecasting (
  id_forecasting UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_produk UUID NOT NULL REFERENCES public.produk(id_produk) ON DELETE RESTRICT,
  periode TEXT NOT NULL, -- format YYYY-MM
  hasil_perkiraan NUMERIC(12,2) NOT NULL,
  mape NUMERIC(6,2),
  saran_beli NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id_produk, periode)
);

-- 7. PELANGGAN
CREATE TABLE IF NOT EXISTS public.pelanggan (
  id_pelanggan UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  no_wa TEXT NOT NULL DEFAULT '',
  tipe TEXT NOT NULL DEFAULT 'perorangan' CHECK (tipe IN ('mandor', 'tukang', 'perorangan', 'umum')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. PESANAN (sumber 'web' dan 'toko')
CREATE TABLE IF NOT EXISTS public.pesanan (
  id_pesanan UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode TEXT NOT NULL UNIQUE,
  id_pelanggan UUID NOT NULL REFERENCES public.pelanggan(id_pelanggan) ON DELETE RESTRICT,
  proyek TEXT NOT NULL DEFAULT '',
  tanggal TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sumber TEXT NOT NULL CHECK (sumber IN ('web', 'toko')),
  status TEXT NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'batal', 'selesai')),
  metode_bayar TEXT NOT NULL CHECK (metode_bayar IN ('tunai', 'transfer', 'bon')),
  cara_ambil TEXT NOT NULL CHECK (cara_ambil IN ('ambil', 'diantar', 'titip')),
  alamat_kirim TEXT NOT NULL DEFAULT '',
  patokan TEXT NOT NULL DEFAULT '',
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  jarak_km NUMERIC(8,1) NOT NULL DEFAULT 0,
  ongkir NUMERIC(14,2) NOT NULL DEFAULT 0,
  wa_penerima TEXT NOT NULL DEFAULT '',
  catatan TEXT NOT NULL DEFAULT '',
  total NUMERIC(14,2) NOT NULL DEFAULT 0,
  jatuh_tempo DATE,
  alasan_batal TEXT NOT NULL DEFAULT '',
  created_by UUID
);

-- 9. DETAIL_PESANAN (salinan satuan saat transaksi & modal FIFO)
CREATE TABLE IF NOT EXISTS public.detail_pesanan (
  id_detail UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_pesanan UUID NOT NULL REFERENCES public.pesanan(id_pesanan) ON DELETE RESTRICT,
  id_produk UUID NOT NULL REFERENCES public.produk(id_produk) ON DELETE RESTRICT,
  id_satuan UUID REFERENCES public.satuan_produk(id_satuan) ON DELETE SET NULL,
  nama_satuan TEXT NOT NULL,
  isi_satuan NUMERIC(12,2) NOT NULL CHECK (isi_satuan > 0),
  jumlah NUMERIC(12,2) NOT NULL CHECK (jumlah > 0),
  jumlah_dasar NUMERIC(12,2) NOT NULL CHECK (jumlah_dasar > 0),
  harga_satuan NUMERIC(14,2) NOT NULL CHECK (harga_satuan >= 0),
  modal NUMERIC(14,2) NOT NULL DEFAULT 0,
  kekurangan_stok NUMERIC(12,2) NOT NULL DEFAULT 0,
  catatan TEXT NOT NULL DEFAULT ''
);

-- 10. SURAT_JALAN
CREATE TABLE IF NOT EXISTS public.surat_jalan (
  id_sj UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  no_sj TEXT NOT NULL UNIQUE,
  token TEXT NOT NULL UNIQUE,
  id_pesanan UUID NOT NULL REFERENCES public.pesanan(id_pesanan) ON DELETE RESTRICT,
  tanggal_kirim DATE NOT NULL DEFAULT CURRENT_DATE,
  sopir TEXT NOT NULL DEFAULT '',
  alamat TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'dikirim' CHECK (status IN ('dikirim', 'diterima', 'batal')),
  nama_penerima TEXT NOT NULL DEFAULT '',
  ttd_penerima TEXT,
  waktu_terima TIMESTAMPTZ,
  alasan_batal TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. PENGIRIMAN (barang per surat jalan untuk hitung sisa titipan)
CREATE TABLE IF NOT EXISTS public.pengiriman (
  id_kirim UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_sj UUID NOT NULL REFERENCES public.surat_jalan(id_sj) ON DELETE RESTRICT,
  id_detail UUID NOT NULL REFERENCES public.detail_pesanan(id_detail) ON DELETE RESTRICT,
  jumlah_dikirim NUMERIC(12,2) NOT NULL CHECK (jumlah_dikirim > 0)
);

-- 12. PEMBAYARAN (tunai, transfer, maupun cicilan bon)
CREATE TABLE IF NOT EXISTS public.pembayaran (
  id_bayar UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_pesanan UUID NOT NULL REFERENCES public.pesanan(id_pesanan) ON DELETE RESTRICT,
  tanggal TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  jumlah NUMERIC(14,2) NOT NULL CHECK (jumlah > 0),
  metode TEXT NOT NULL CHECK (metode IN ('tunai', 'transfer')),
  no_referensi TEXT NOT NULL DEFAULT '',
  dibatalkan BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID
);

-- =====================================================================
-- INDEX UNTUK KECEPATAN QUERY
-- =====================================================================
CREATE INDEX IF NOT EXISTS idx_batch_produk_fifo ON public.batch_stok (id_produk, tanggal_masuk ASC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_pesanan_status ON public.pesanan (status, tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_pesanan_pelanggan ON public.pesanan (id_pelanggan);
CREATE INDEX IF NOT EXISTS idx_detail_pesanan ON public.detail_pesanan (id_pesanan);
CREATE INDEX IF NOT EXISTS idx_sj_token ON public.surat_jalan (token);
CREATE INDEX IF NOT EXISTS idx_pembayaran_pesanan ON public.pembayaran (id_pesanan);

-- =====================================================================
-- FUNGSI ATOMIK AMBIL STOK FIFO (DIPAKAI KASIR B4 & KONFIRMASI B3)
-- =====================================================================
CREATE OR REPLACE FUNCTION public.ambil_stok_fifo(
  p_id_produk UUID,
  p_jumlah_dasar NUMERIC,
  p_izinkan_kurang BOOLEAN DEFAULT FALSE
)
RETURNS TABLE(total_modal NUMERIC, kekurangan NUMERIC)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_sisa_butuh NUMERIC := p_jumlah_dasar;
  v_modal NUMERIC := 0;
  v_ambil NUMERIC;
  v_batch RECORD;
  v_total_tersedia NUMERIC;
BEGIN
  SELECT COALESCE(SUM(sisa), 0) INTO v_total_tersedia
  FROM public.batch_stok
  WHERE id_produk = p_id_produk AND sisa > 0;

  IF NOT p_izinkan_kurang AND v_total_tersedia < p_jumlah_dasar THEN
    RAISE EXCEPTION 'Stok tidak mencukupi. Sisa tersedia: %', v_total_tersedia;
  END IF;

  FOR v_batch IN
    SELECT id_batch, sisa, harga_beli
    FROM public.batch_stok
    WHERE id_produk = p_id_produk AND sisa > 0
    ORDER BY tanggal_masuk ASC, created_at ASC
    FOR UPDATE
  LOOP
    EXIT WHEN v_sisa_butuh <= 0;
    v_ambil := LEAST(v_batch.sisa, v_sisa_butuh);

    UPDATE public.batch_stok
    SET sisa = sisa - v_ambil
    WHERE id_batch = v_batch.id_batch;

    v_modal := v_modal + (v_ambil * v_batch.harga_beli);
    v_sisa_butuh := v_sisa_butuh - v_ambil;
  END LOOP;

  total_modal := v_modal;
  kekurangan := GREATEST(v_sisa_butuh, 0);
  RETURN NEXT;
END;
$$;

-- =====================================================================
-- ROW LEVEL SECURITY (RLS) - WAJIB AKTIF DI SEMUA 12 TABEL
-- =====================================================================
ALTER TABLE public.profil_toko ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produk ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.satuan_produk ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_stok ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.penyesuaian_stok ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forecasting ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pelanggan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pesanan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.detail_pesanan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surat_jalan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pengiriman ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pembayaran ENABLE ROW LEVEL SECURITY;

-- Pengunjung (anon) HANYA boleh membaca profil toko & katalog barang yang tampil_di_web = true
CREATE POLICY "anon_baca_profil" ON public.profil_toko
  FOR SELECT TO anon USING (TRUE);

CREATE POLICY "anon_baca_produk_web" ON public.produk
  FOR SELECT TO anon USING (tampil_di_web = TRUE AND aktif = TRUE);

CREATE POLICY "anon_baca_satuan_web" ON public.satuan_produk
  FOR SELECT TO anon USING (
    aktif = TRUE AND EXISTS (
      SELECT 1 FROM public.produk p
      WHERE p.id_produk = satuan_produk.id_produk
        AND p.tampil_di_web = TRUE
        AND p.aktif = TRUE
    )
  );

-- Pemilik toko (authenticated) mendapat akses penuh ke seluruh 12 tabel
CREATE POLICY "pemilik_all_profil" ON public.profil_toko FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY "pemilik_all_produk" ON public.produk FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY "pemilik_all_satuan" ON public.satuan_produk FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY "pemilik_all_batch" ON public.batch_stok FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY "pemilik_all_penyesuaian" ON public.penyesuaian_stok FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY "pemilik_all_forecasting" ON public.forecasting FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY "pemilik_all_pelanggan" ON public.pelanggan FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY "pemilik_all_pesanan" ON public.pesanan FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY "pemilik_all_detail" ON public.detail_pesanan FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY "pemilik_all_sj" ON public.surat_jalan FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY "pemilik_all_pengiriman" ON public.pengiriman FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY "pemilik_all_pembayaran" ON public.pembayaran FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);

-- =====================================================================
-- DATA CONTOH AWAL (SEED) TB DARMA
-- =====================================================================
INSERT INTO public.profil_toko (nama_toko, alamat, no_wa, deskripsi, status_toko, jam_buka, jam_tutup, lat, lng, ukuran_struk)
SELECT 'TB Darma', 'Jl. Slamet Riyadi No. 48, Surakarta', '081200001111',
       'Sedia semen, besi beton, cat, paku, dan bahan bangunan eceran maupun proyek. Siap antar sekitar kota.',
       'ikut_jadwal', '07:30', '16:30', -7.5666, 110.8167, 58
WHERE NOT EXISTS (SELECT 1 FROM public.profil_toko);

-- Baris wajib: Pembeli umum + beberapa pelanggan contoh
INSERT INTO public.pelanggan (nama, no_wa, tipe)
SELECT 'Pembeli umum', '', 'umum'
WHERE NOT EXISTS (SELECT 1 FROM public.pelanggan WHERE tipe = 'umum');

INSERT INTO public.pelanggan (nama, no_wa, tipe)
SELECT 'Pak Joko', '081234567890', 'mandor'
WHERE NOT EXISTS (SELECT 1 FROM public.pelanggan WHERE nama = 'Pak Joko');

INSERT INTO public.pelanggan (nama, no_wa, tipe)
SELECT 'Bu Rina', '081398765432', 'perorangan'
WHERE NOT EXISTS (SELECT 1 FROM public.pelanggan WHERE nama = 'Bu Rina');

-- Contoh 3 produk + satuan + batch stok awal
DO $$
DECLARE
  v_semen UUID;
  v_paku UUID;
  v_besi UUID;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.produk) THEN
    INSERT INTO public.produk (nama_produk, kategori, satuan_dasar, stok_minimum, batas_umur_hari, tampil_di_web)
    VALUES ('Semen 40 kg', 'Semen & Pasir', 'sak', 30, 45, TRUE)
    RETURNING id_produk INTO v_semen;

    INSERT INTO public.satuan_produk (id_produk, nama_satuan, isi_satuan_dasar, harga_jual) VALUES
      (v_semen, 'sak', 1, 62000),
      (v_semen, 'palet', 40, 2400000);

    INSERT INTO public.batch_stok (id_produk, pemasok, tanggal_masuk, jumlah_masuk, sisa, harga_beli) VALUES
      (v_semen, 'PT Semen Nusantara', CURRENT_DATE - INTERVAL '52 days', 40, 20, 54000),
      (v_semen, 'PT Semen Nusantara', CURRENT_DATE - INTERVAL '10 days', 60, 45, 55000);

    INSERT INTO public.produk (nama_produk, kategori, satuan_dasar, stok_minimum, batas_umur_hari, tampil_di_web)
    VALUES ('Paku 5 cm', 'Paku & Baut', 'kg', 10, NULL, TRUE)
    RETURNING id_produk INTO v_paku;

    INSERT INTO public.satuan_produk (id_produk, nama_satuan, isi_satuan_dasar, harga_jual) VALUES
      (v_paku, 'kg', 1, 18000),
      (v_paku, 'dus', 25, 425000);

    INSERT INTO public.batch_stok (id_produk, pemasok, tanggal_masuk, jumlah_masuk, sisa, harga_beli) VALUES
      (v_paku, 'CV Besi Jaya', CURRENT_DATE - INTERVAL '20 days', 50, 35, 14500);

    INSERT INTO public.produk (nama_produk, kategori, satuan_dasar, stok_minimum, batas_umur_hari, tampil_di_web)
    VALUES ('Besi beton 10 mm', 'Besi & Baja', 'batang', 20, NULL, TRUE)
    RETURNING id_produk INTO v_besi;

    INSERT INTO public.satuan_produk (id_produk, nama_satuan, isi_satuan_dasar, harga_jual) VALUES
      (v_besi, 'batang', 1, 85000);

    INSERT INTO public.batch_stok (id_produk, pemasok, tanggal_masuk, jumlah_masuk, sisa, harga_beli) VALUES
      (v_besi, 'CV Besi Jaya', CURRENT_DATE - INTERVAL '14 days', 100, 60, 74000);
  END IF;
END $$;