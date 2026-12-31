import { HARI_PANJANG, km, num, rp, tgl, tglLengkap } from './format';
import type { Nota, Profil, Satuan, SuratJalan } from './tipe';

export const AMBIL = { dibawa: 'Ambil di toko', diantar: 'Diantar', titip: 'Titip di toko, kirim bertahap' };
export const BAYAR = { tunai: 'Tunai', transfer: 'Transfer', bon: 'Bon' };

// ---- WhatsApp ----
export const waLink = (no: string, teks: string) => `https://wa.me/${no.replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(teks)}`;
/** Sama dengan pemeriksaan di database (app.wa_normal). */
export function waSah(isi: string) {
  const t = isi.replace(/[\s().-]/g, '');
  return /^(\+?62|0)8[1-9]\d{7,11}$/.test(t) && !/^08(\d)\1+$/.test(t.replace(/^\+?62/, '0'));
}
export const PESAN_WA = 'Masukkan nomor WA Indonesia yang valid, contoh 081234567890.';

// ---- satuan ----
export const satuanDasar = (dasar: string) => (dasar === 'meter' ? 'm' : dasar);
/** "dus" atau "dus (25 kg)" */
export const labelSatuan = (nama: string, isi: number, dasar: string) => (isi > 1 ? `${nama} (${num(isi)} ${satuanDasar(dasar)})` : nama);
export const urutSatuan = (s: Satuan[]) => s.filter((x) => x.aktif !== false).sort((a, b) => a.isi_satuan_dasar - b.isi_satuan_dasar);

const GAMBAR: Record<string, string> = { semen: 'semen', paku: 'paku', listrik: 'kabel', cat: 'cat', keramik: 'keramik', besi: 'besi' };
/** Foto barang, atau gambar kategori bila foto belum diunggah. */
export const fotoBarang = (p: { foto_url: string; kategori: string }) => p.foto_url || `/gambar/${GAMBAR[p.kategori.toLowerCase()] ?? 'box'}.svg`;

// ---- jarak dan ongkos kirim (perkiraan di layar; angka akhir dihitung database) ----
export function jarakKm(a: number, b: number, c: number, d: number) {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h))) * 10) / 10;
}
export type Tarif = Pick<Profil, 'ongkir_dasar' | 'ongkir_jarak' | 'ongkir_per_km' | 'ongkir_gratis'>;
export const gratisOngkir = (t: Tarif, belanja: number) => t.ongkir_gratis > 0 && belanja >= t.ongkir_gratis;
/** Sama dengan app.hitung_ongkir di database. */
export const hitungOngkir = (t: Tarif, jarak: number, belanja: number) =>
  gratisOngkir(t, belanja) ? 0 : t.ongkir_dasar + Math.ceil(Math.max(0, +(jarak - t.ongkir_jarak).toFixed(1))) * t.ongkir_per_km;
/** "Ongkir Rp10.000, gratis untuk belanja Rp300.000 ke atas" */
export const teksOngkir = (t: Tarif) => `${t.ongkir_dasar ? `Ongkir ${rp(t.ongkir_dasar)}` : 'Ongkir gratis'}${t.ongkir_dasar && t.ongkir_gratis ? `, gratis untuk belanja ${rp(t.ongkir_gratis)} ke atas` : ''}`;
export const teksJarakJauh = (t: Tarif) => (t.ongkir_per_km ? `Lebih dari ${num(t.ongkir_jarak)} km ditambah ${rp(t.ongkir_per_km)} per km` : '');
export const linkPeta = (a: number, b: number) => `https://www.openstreetmap.org/?mlat=${a.toFixed(5)}&mlon=${b.toFixed(5)}#map=17/${a.toFixed(5)}/${b.toFixed(5)}`;

// ---- jam buka ----
export const URUTAN_HARI = [1, 2, 3, 4, 5, 6, 0];
type Jadwal = Pick<Profil, 'status_toko' | 'hari_buka' | 'jam_buka' | 'jam_tutup' | 'jam_khusus'>;
const jam = (x: string) => x.slice(0, 5).replace(':', '.');
/** Jam buka dan tutup pada satu hari. Hari tanpa jam khusus memakai jam biasa. */
const jamHari = (p: Jadwal, d: number) => p.jam_khusus?.[d] ?? [p.jam_buka, p.jam_tutup];
const teksJam = ([a, b]: string[]) => `${jam(a)}–${jam(b)}`;
const wib = () => new Date(Date.now() + 7 * 3600e3);
/** Jam buka hari ini */
export const jamBuka = (p: Jadwal) => teksJam(jamHari(p, wib().getUTCDay()));
/** "Senin–Sabtu, 07.00–16.00 · Minggu, 07.00–12.00" */
export function jamLengkap(p: Jadwal) {
  const kelompok = new Map<string, number[]>();
  for (const d of URUTAN_HARI) if (p.hari_buka.includes(d)) {
    const j = teksJam(jamHari(p, d));
    kelompok.set(j, [...(kelompok.get(j) ?? []), d]);
  }
  if (!kelompok.size) return 'Tidak ada hari buka';
  return [...kelompok].map(([j, h]) => {
    if (h.length === 7) return `Setiap hari, ${j}`;
    const pos = h.map((d) => URUTAN_HARI.indexOf(d));
    const berurut = pos.every((v, i) => !i || v === pos[i - 1] + 1);
    return `${berurut && h.length > 2 ? `${HARI_PANJANG[h[0]]}–${HARI_PANJANG[h[h.length - 1]]}` : h.map((d) => HARI_PANJANG[d]).join(', ')}, ${j}`;
  }).join(' · ');
}
export function statusToko(p: Jadwal): [string, 'ok' | 'bad' | 'off'] {
  if (p.status_toko === 'libur') return ['Libur', 'bad'];
  if (p.status_toko === 'buka') return ['Buka', 'ok'];
  const hari = wib().getUTCDay();
  const kini = wib().toISOString().slice(11, 16);
  const [a, b] = jamHari(p, hari);
  return p.hari_buka.includes(hari) && kini >= a.slice(0, 5) && kini < b.slice(0, 5) ? ['Buka', 'ok'] : ['Tutup', 'off'];
}

// ---- nota ----
export const belumBayar = (o: Nota) => o.status === 'disetujui' && o.metode_bayar !== 'bon' && o.sisa > 0;
export function statusBayar(o: Nota): [string, string] {
  if (o.sisa <= 0) return ['Lunas', 'p-ok'];
  return [o.metode_bayar === 'bon' ? 'Bon' : 'Belum bayar', 'p-warn'];
}
export function capNota(o: Nota): [string, string, string] | null {
  if (o.status === 'batal' || o.status === 'ditolak') return ['BATAL', '', 'bad'];
  if (o.status !== 'disetujui') return null;
  const cara = BAYAR[o.metode_bayar].toLowerCase();
  if (o.sisa <= 0) return ['LUNAS', cara, 'ok'];
  return o.metode_bayar === 'bon' ? ['BON', 'tempo ' + tgl(o.jatuh_tempo!), 'bon'] : ['BELUM LUNAS', cara, 'bon'];
}
export const namaPembeli = (o: Nota) => o.nama_pemesan || o.nama_pelanggan;
export function teksNota(o: Nota, p: Profil) {
  const barang = o.detail.map((d) => `${d.nama_produk}, ${num(d.jumlah)} ${labelSatuan(d.nama_satuan, d.isi_satuan, d.satuan_dasar)} = ${rp(d.harga_satuan * d.jumlah)}`);
  return [`Nota ${o.kode} – ${p.nama_toko}`, ...barang, ...(o.ongkir ? [`Ongkos kirim ${rp(o.ongkir)}`] : []), `Total ${rp(o.tagihan)}`,
    ...(o.metode_bayar === 'bon' && o.jatuh_tempo ? [`Bon, jatuh tempo ${tgl(o.jatuh_tempo)}`] : [])].join('\n');
}
export const teksSuratJalan = (z: SuratJalan, p: Profil) =>
  [`Surat jalan ${z.no_sj} – ${p.nama_toko}`, `Tanggal: ${tglLengkap(z.tanggal_kirim)}`, `Sopir: ${z.sopir}`, `Alamat: ${z.alamat}`,
    ...z.barang.map((b) => `- ${b.nama}: ${num(b.dikirim)} ${b.satuan_dasar}`), 'Mohon dicek saat barang tiba.'].join('\n');
export const teksJarak = (j: number | null) => (j == null ? '' : `±${km(j)} km`);
