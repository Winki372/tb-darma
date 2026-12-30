import { connection } from 'next/server';
import { Luar } from '@/komponen/Dasar';
import Toko from '@/komponen/Toko';
import { katalog } from '@/lib/data';
import { statusToko } from '@/lib/toko';

// A1 · Halaman depan
export default async function Depan() {
  await connection();
  const { profil, barang } = await katalog();
  return <Luar><Toko profil={profil} barang={barang} status={statusToko(profil)} cariAwal="" kategoriAwal="Semua" /></Luar>;
}
