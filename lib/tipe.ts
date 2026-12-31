// Bentuk data yang dipakai bersama. Namanya sama dengan nama kolom di database.
export type Profil = {
  nama_toko: string; alamat: string; no_wa: string; deskripsi: string; status_toko: 'jadwal' | 'buka' | 'libur'; pesan_libur: string;
  hari_buka: number[]; jam_buka: string; jam_tutup: string;
  jam_khusus?: Record<string, [string, string]>; // hari (0 = Minggu) yang jam bukanya berbeda
  lat: number; lng: number; ukuran_nota: number;
  ongkir_dasar: number; ongkir_jarak: number; ongkir_per_km: number; ongkir_gratis: number;
};
export type Satuan = { id_satuan: string; nama_satuan: string; isi_satuan_dasar: number; harga_jual: number; aktif?: boolean };
export type BarangWeb = { id_produk: string; nama_produk: string; kategori: string; satuan_dasar: string; foto_url: string; satuan: Satuan[] };
export type Barang = BarangWeb & {
  stok_minimum: number; batas_umur_hari: number; tampil_di_web: boolean;
  stok_jual: number; titipan: number; titipan_kurang: number; batch_tertua: string | null; sering: number;
};
export type Detail = {
  id_detail: string; id_produk: string; nama_produk: string; kategori: string; foto_url: string; satuan_dasar: string;
  nama_satuan: string; isi_satuan: number; jumlah: number; jumlah_dasar: number; harga_satuan: number; catatan: string;
  batch_terpakai: { id_batch: string; jumlah: number; tanggal: string }[]; jumlah_kurang: number;
};
export type Nota = {
  id_pesanan: string; kode: string; id_pelanggan: string; nama_pemesan: string; nama_pelanggan: string; no_wa: string; proyek: string; tanggal: string;
  sumber: 'web' | 'toko'; status: 'menunggu' | 'disetujui' | 'ditolak' | 'batal' | 'selesai'; metode_bayar: 'tunai' | 'transfer' | 'bon';
  cara_ambil: 'dibawa' | 'diantar' | 'titip'; alamat_kirim: string; patokan: string; lat: number | null; lng: number | null; jarak_km: number | null;
  ongkir: number; wa_penerima: string; catatan: string; total: number; jatuh_tempo: string | null; alasan_batal: string;
  tagihan: number; dibayar: number; sisa: number; perlu_surat_jalan: boolean; detail: Detail[];
};
export type SuratJalan = {
  no_sj: string; tanggal_kirim: string; sopir: string; alamat: string; status: 'dikirim' | 'diterima' | 'batal'; nama_penerima: string;
  ttd_penerima: string; waktu_terima: string | null; alasan_batal: string; kode: string; pelanggan: string; wa_penerima: string; cara_ambil: string;
  barang: { nama: string; satuan_dasar: string; dikirim: number; jumlah: number; jumlah_dasar: number; nama_satuan: string; isi_satuan: number; sisa: number }[];
};
export type Pelanggan = { id_pelanggan: string; nama: string; no_wa: string; tipe: 'umum' | 'mandor' | 'tukang' | 'perorangan' };
