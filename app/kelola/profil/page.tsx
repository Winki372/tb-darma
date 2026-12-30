import type { Metadata } from 'next';
import Kerangka from '@/komponen/Kerangka';
import { ambil, pemilik } from '@/lib/pemilik';
import type { Profil } from '@/lib/tipe';
import FormProfil from './FormProfil';

export const metadata: Metadata = { title: 'Profil toko' };

// D7 · Profil toko
export default async function HalamanProfil() {
  const s = await pemilik();
  const p = await ambil<Profil>(s.from('profil_toko').select('*').single());
  return <Kerangka><FormProfil awal={p} /></Kerangka>;
}
