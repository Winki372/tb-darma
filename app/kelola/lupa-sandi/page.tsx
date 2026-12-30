import type { Metadata } from 'next';
import { Layar, Luar } from '@/komponen/Dasar';
import FormLupa from './FormLupa';

export const metadata: Metadata = { title: 'Lupa kata sandi' };

export default function LupaSandi() {
  return <Luar><Layar judul="Lupa kata sandi" kembali="/kelola/masuk"><FormLupa /></Layar></Luar>;
}
