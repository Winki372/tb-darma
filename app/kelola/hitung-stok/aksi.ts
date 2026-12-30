'use server';
import { panggil, type Hasil } from '@/lib/hasil';
import { pemilik } from '@/lib/pemilik';
import { segarkan } from '@/lib/segarkan';

export async function hitungUlang(isi: { id_produk: string; hasil: number; sistem: number; alasan: string; id_batch: string; catatan: string }): Promise<Hasil<number>> {
  const r = await panggil<number>(await pemilik(), 'hitung_ulang_stok', { p: isi });
  if (r.ok) segarkan();
  return r;
}
