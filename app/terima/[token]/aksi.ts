'use server';
import { revalidatePath } from 'next/cache';
import { dbPembeli } from '@/lib/db';
import { panggil, type Hasil } from '@/lib/hasil';

export async function terimaBarang(token: string, nama: string, ttd: string): Promise<Hasil> {
  if (typeof ttd !== 'string' || ttd.length > 80_000) return { ok: false, pesan: 'Tanda tangan terlalu besar. Hapus lalu ulangi.' };
  const r = await panggil(dbPembeli(), 'terima_surat_jalan', { p_token: token, p_nama: nama, p_ttd: ttd });
  if (r.ok) revalidatePath('/terima/[token]', 'page');
  return r;
}
