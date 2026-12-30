import { km, num, rp, tglLengkap } from '@/lib/format';
import { AMBIL, capNota, namaPembeli } from '@/lib/toko';
import type { Nota, Profil } from '@/lib/tipe';

/** Menggambar nota menjadi PNG selebar kertas 58 mm (32 huruf) atau 80 mm (40 huruf). */
export async function unduhNota(o: Nota, toko: Profil) {
  const besar = toko.ukuran_nota === 80;
  const lebar = besar ? 40 : 32;
  const [px, huruf] = besar ? [420, 14] : [300, 13.5];
  const potong = (t: string) => (t.length > lebar ? t.slice(0, lebar - 1) + '…' : t);
  const tengah = (t: string) => ' '.repeat(Math.floor((lebar - potong(t).length) / 2)) + potong(t);
  const bungkus = (t: string) => {
    const baris: string[] = [];
    let kini = '';
    for (const k of t.split(' ')) {
      if ((kini + ' ' + k).trim().length > lebar) { baris.push(kini); kini = k; } else kini = (kini + ' ' + k).trim();
    }
    return [...baris, kini].filter(Boolean).map(potong);
  };
  const kiriKanan = (a: string, b: string) => {
    const ruang = lebar - b.length - 1;
    const kiri = a.length > ruang ? a.slice(0, Math.max(1, ruang - 1)) + '…' : a;
    return kiri + ' '.repeat(Math.max(1, lebar - kiri.length - b.length)) + b;
  };
  const garis = '-'.repeat(lebar);
  const cap = capNota(o);
  const bon = o.metode_bayar === 'bon';

  const isi = [
    tengah(toko.nama_toko.toUpperCase()), ...bungkus(toko.alamat).map(tengah), tengah('WA ' + toko.no_wa), garis,
    kiriKanan('NOTA', o.kode), tglLengkap(o.tanggal), ...bungkus(`Pembeli: ${namaPembeli(o)}${o.proyek ? ' · ' + o.proyek : ''}`), ...bungkus('Barang: ' + AMBIL[o.cara_ambil]),
    ...(o.cara_ambil !== 'dibawa' && o.alamat_kirim ? bungkus('Alamat: ' + o.alamat_kirim) : []), garis,
    ...o.detail.flatMap((d) => [
      ...bungkus(d.nama_produk), kiriKanan(`  ${num(d.jumlah)} ${d.nama_satuan} x ${rp(d.harga_satuan)}`, rp(d.harga_satuan * d.jumlah)), ...(d.catatan ? bungkus('Catatan: ' + d.catatan) : []),
    ]),
    ...(o.ongkir ? [kiriKanan('Ongkos kirim' + (o.jarak_km != null ? ` ±${km(o.jarak_km)} km` : ''), rp(o.ongkir))] : []),
    garis, kiriKanan('TOTAL', rp(o.tagihan)), ...(cap ? [tengah(`** ${cap[0]}${cap[1] ? ' · ' + cap[1] : ''} **`)] : []),
    kiriKanan(bon ? 'Jatuh tempo' : 'Dibayar', bon ? tglLengkap(o.jatuh_tempo!) : o.sisa <= 0 ? o.metode_bayar : 'belum dibayar'),
    ...(bon && o.sisa > 0 ? [kiriKanan('Sisa bon', rp(o.sisa))] : []), ...(o.catatan ? bungkus('Catatan: ' + o.catatan) : []), '', tengah('Terima kasih'),
  ];

  await document.fonts.ready;
  const keluarga = getComputedStyle(document.documentElement).getPropertyValue('--mono');
  const tinggiBaris = Math.round(huruf * 1.55);
  const tinggi = isi.length * tinggiBaris + 36;
  const kanvas = document.createElement('canvas');
  kanvas.width = px * 2;
  kanvas.height = tinggi * 2;
  const g = kanvas.getContext('2d')!;
  g.scale(2, 2);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, px, tinggi);
  g.fillStyle = '#1C1917';
  g.font = `500 ${huruf}px ${keluarga}`;
  const kiri = Math.max(4, (px - g.measureText('0').width * lebar) / 2);
  isi.forEach((t, i) => g.fillText(t, kiri, 24 + i * tinggiBaris));
  const a = document.createElement('a');
  a.href = kanvas.toDataURL('image/png');
  a.download = `Nota-${o.kode}-${toko.ukuran_nota}mm.png`;
  a.click();
}
