import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { db } from './db';

/** Memastikan yang membuka halaman adalah pemilik toko. Selain itu dikirim ke halaman masuk. */
export const pemilik = cache(async () => {
  const s = await db();
  const { data } = await s.auth.getClaims();
  if (data?.claims.app_metadata?.peran !== 'pemilik') redirect('/kelola/masuk');
  return s;
});

export const hitunganMenu = cache(async () => {
  const s = await pemilik();
  const { data } = await s.rpc('hitungan_menu');
  return (data ?? { pesanan: 0, kiriman: 0 }) as { pesanan: number; kiriman: number };
});

/** Ambil data atau hentikan halaman dengan pesan yang jelas (ditangkap error.tsx). */
export async function ambil<T>(permintaan: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await permintaan;
  if (error) throw new Error('Data gagal dimuat: ' + error.message);
  return data as T;
}

/** Supabase mengirim paling banyak 1.000 baris sekali minta. Fungsi ini meminta lagi sampai semuanya terambil. */
export async function ambilSemua<T>(minta: (dari: number, sampai: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const semua: T[] = [];
  for (let dari = 0; ; dari += 1000) {
    const bagian = await ambil<T[]>(minta(dari, dari + 999));
    semua.push(...bagian);
    if (bagian.length < 1000) return semua;
  }
}
