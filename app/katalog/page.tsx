import type { Metadata } from 'next';
import { Luar } from '@/komponen/Dasar';
import Toko from '@/komponen/Toko';
import { katalog } from '@/lib/data';
import { statusToko } from '@/lib/toko';

export const metadata: Metadata = { title: 'Katalog' };

// A2 · Daftar barang
export default async function Katalog({ searchParams }: { searchParams: Promise<{ q?: string | string[]; kategori?: string | string[] }> }) {
  const { q, kategori } = await searchParams;
  const { profil, barang } = await katalog();
  const kat = typeof kategori === 'string' && barang.some((p) => p.kategori === kategori) ? kategori : 'Semua';
  return <Luar><Toko profil={profil} barang={barang} status={statusToko(profil)} cariAwal={typeof q === 'string' ? q.slice(0, 60) : ''} kategoriAwal={kat} /></Luar>;
}
