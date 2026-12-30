import type { Metadata } from 'next';
import Kerangka from '@/komponen/Kerangka';
import { semuaBarang, semuaPelanggan } from '@/lib/data';
import { hariIni, tambahHari } from '@/lib/format';
import Kasir from './Kasir';

export const metadata: Metadata = { title: 'Kasir' };

// B4 · Kasir / catat penjualan
export default async function HalamanKasir() {
  const [barang, pelanggan] = await Promise.all([semuaBarang(), semuaPelanggan()]);
  return <Kerangka><Kasir barang={barang.filter((p) => p.satuan.length).sort((a, b) => b.sering - a.sering)} pelanggan={pelanggan} tempoAwal={tambahHari(hariIni(), 14)} /></Kerangka>;
}
