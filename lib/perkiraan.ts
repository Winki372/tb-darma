/** Rumus forecasting sesuai laporan (2.5): rata-rata bergerak tertimbang 3 bulan dengan bobot 0,5 · 0,3 · 0,2. */
const tertimbang = (terbaru: number, sebelum: number, awal: number) => 0.5 * terbaru + 0.3 * sebelum + 0.2 * awal;

export type Perkiraan = { cukup: false; rata: number } | { cukup: true; hasil: number; mape: number | null; harian: number; titikPesan: number; saran: number };

/** riwayat = jumlah terjual per bulan penuh, dari yang paling lama */
export function perkirakan(riwayat: number[], stok: number, cadangan: number, hariSebulan: number): Perkiraan {
  const n = riwayat.length;
  if (n < 3) return { cukup: false, rata: Math.round(riwayat.reduce((a, b) => a + b, 0) / Math.max(1, n)) };
  const hasil = Math.round(tertimbang(riwayat[n - 1], riwayat[n - 2], riwayat[n - 3]));
  let mape: number | null = null;
  if (n >= 6) {
    // Menguji 3 bulan terakhir: seberapa jauh perkiraan dari penjualan sebenarnya
    const uji = [n - 3, n - 2, n - 1].filter((k) => riwayat[k] > 0).map((k) => Math.abs(riwayat[k] - tertimbang(riwayat[k - 1], riwayat[k - 2], riwayat[k - 3])) / riwayat[k]);
    if (uji.length) mape = (uji.reduce((a, b) => a + b, 0) / uji.length) * 100;
  }
  const harian = hasil / hariSebulan;
  return { cukup: true, hasil, mape, harian, titikPesan: Math.round(harian * 7 + cadangan), saran: Math.max(0, Math.round(hasil + cadangan - stok)) };
}
