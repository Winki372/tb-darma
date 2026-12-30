import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Luar } from '@/komponen/Dasar';
import { katalog, profil } from '@/lib/data';
import { teksOngkir } from '@/lib/toko';
import PilihBarang from './PilihBarang';

type Alamat = { params: Promise<{ id: string }> };
const cari = async (id: string) => (await katalog()).barang.find((p) => p.id_produk === id);

export async function generateMetadata({ params }: Alamat): Promise<Metadata> {
  return { title: (await cari((await params).id))?.nama_produk ?? 'Barang tidak ditemukan' };
}

// A3 · Detail barang
export default async function DetailBarang({ params }: Alamat) {
  await connection();
  const p = await cari((await params).id);
  if (!p) notFound();
  return <Luar><PilihBarang p={p} ongkir={teksOngkir(await profil())} /></Luar>;
}
