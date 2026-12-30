import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Luar } from '@/komponen/Dasar';
import { katalog } from '@/lib/data';
import Checkout from './Checkout';

export const metadata: Metadata = { title: 'Keranjang' };

// A4 · Keranjang dan checkout
export default async function HalamanKeranjang() {
  await connection();
  const { profil, barang } = await katalog();
  const harga = Object.fromEntries(barang.flatMap((p) => p.satuan.map((s) => [s.id_satuan, s.harga_jual])));
  return <Luar><Checkout toko={profil} harga={harga} /></Luar>;
}
