import type { Metadata } from 'next';
import { Kotak, Layar, Luar } from '@/komponen/Dasar';
import FormMasuk from './FormMasuk';

export const metadata: Metadata = { title: 'Masuk' };

// B0 · Masuk pemilik toko
export default async function Masuk({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  const { link } = await searchParams;
  return (
    <Luar><Layar judul="Masuk">
      {link && <Kotak c="warn" b="Link sudah tidak berlaku">Minta link baru, lalu buka di HP dan browser yang sama.</Kotak>}
      <FormMasuk />
    </Layar></Luar>
  );
}
