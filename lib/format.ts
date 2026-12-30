export const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
export const HARI_PANJANG = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/** 62000 -> Rp62.000 */
export const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
/** 4.5 -> 4,5 */
export const num = (n: number) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: 3 });
export const km = (n: number) => Number(n).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Membaca angka yang diketik orang: "1.250.000", "4,5", "Rp 20.000". Bukan angka -> NaN. */
export function pnum(isi: string) {
  let t = isi.trim().replace(/\s/g, '').replace(/^rp/i, '');
  if (t === '') return 0;
  if (/^\d{1,3}(,\d{3})+$/.test(t)) t = t.replace(/,/g, '');
  else if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  return Number(t);
}
/** Khusus uang: hanya angka, titik dianggap pemisah ribuan. */
export const uang = (isi: string) => Number(isi.replace(/\D/g, '') || 0);

// ---- tanggal: selalu waktu Indonesia Barat, walaupun server memakai waktu lain ----
const TZ = 'Asia/Jakarta';
/** Waktu -> "2026-12-10" menurut WIB */
export const tglWib = (w: string | Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(w));
export const hariIni = () => tglWib(new Date());
/** Waktu -> "10.05" menurut WIB */
export const jamWib = (w: string | Date) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(w)).replace(':', '.');

/** "2026-12-10" atau waktu lengkap -> "10 Des" */
export function tgl(w: string) {
  const [, b, h] = (w.length > 10 ? tglWib(w) : w).split('-').map(Number);
  return `${h} ${BULAN[b - 1]}`;
}
/** "10 Des 2026" */
export const tglLengkap = (w: string) => `${tgl(w)} ${(w.length > 10 ? tglWib(w) : w).slice(0, 4)}`;
/** Selisih hari dari a ke b */
export const selisihHari = (a: string, b: string) => Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 864e5);
export const tambahHari = (t: string, n: number) => new Date(Date.parse(t) + n * 864e5).toISOString().slice(0, 10);

/** Pencarian barang: urutan kata bebas, dan "40x40" menemukan "40×40". */
const rata = (s: string) => s.toLowerCase().replace(/×/g, 'x').replace(/(\d)\s*x\s*(?=\d)/g, '$1x').replace(/(\d)\.(?=\d)/g, '$1,');
export const cocok = (teks: string, cari: string) => { const t = rata(teks); return rata(cari).split(/\s+/).every((k) => t.includes(k)); };

export const inisial = (nama: string) => nama.split(' ').filter(Boolean).slice(0, 2).map((k) => k[0]).join('').toUpperCase();
export const kapital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
