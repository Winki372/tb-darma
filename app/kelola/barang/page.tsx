import type { Metadata } from 'next';
import Kerangka from '@/komponen/Kerangka';
import { semuaBarang } from '@/lib/data';
import { hariIni, selisihHari } from '@/lib/format';
import DaftarBarang from './DaftarBarang';

export const metadata: Metadata = { title: 'Barang dan stok' };

// C1 · Barang dan stok
export default async function HalamanBarang() {
  const ini = hariIni();
  const barang = (await semuaBarang()).map((p) => ({
    id_produk: p.id_produk, nama_produk: p.nama_produk, kategori: p.kategori, satuan_dasar: p.satuan_dasar, foto_url: p.foto_url,
    gudang: p.stok_jual + p.titipan - p.titipan_kurang, titipan: p.titipan, stok_jual: p.stok_jual, stok_minimum: p.stok_minimum, sering: p.sering, web: p.tampil_di_web,
    lama: p.batas_umur_hari > 0 && p.batch_tertua !== null && selisihHari(p.batch_tertua, ini) > p.batas_umur_hari,
  }));
  return <Kerangka><DaftarBarang barang={barang} /></Kerangka>;
}
