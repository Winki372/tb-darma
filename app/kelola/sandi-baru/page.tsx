import type { Metadata } from 'next';
import { Layar, Luar } from '@/komponen/Dasar';
import { pemilik } from '@/lib/pemilik';
import FormSandi from './FormSandi';

export const metadata: Metadata = { title: 'Kata sandi baru' };

export default async function SandiBaru() {
  await pemilik();
  return <Luar><Layar judul="Kata sandi baru"><FormSandi /></Layar></Luar>;
}
