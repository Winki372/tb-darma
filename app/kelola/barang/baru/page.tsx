import type { Metadata } from 'next';
import Kerangka from '@/komponen/Kerangka';
import { semuaBarang } from '@/lib/data';
import FormBarang from '../FormBarang';

export const metadata: Metadata = { title: 'Barang baru' };

export default async function BarangBaru() {
  const kategori = [...new Set((await semuaBarang()).map((p) => p.kategori))];
  return <Kerangka><FormBarang kategori={kategori} /></Kerangka>;
}
