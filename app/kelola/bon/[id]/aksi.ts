'use server';
import { panggil, type Hasil } from '@/lib/hasil';
import { pemilik } from '@/lib/pemilik';
import { segarkan } from '@/lib/segarkan';

export async function bayarBon(isi: { id: string; id_pelanggan: string; id_pesanan: string; jumlah: number; metode: string; ref: string }): Promise<Hasil<number>> {
  const r = await panggil<number>(await pemilik(), 'bayar_bon', { p: isi });
  if (r.ok) segarkan();
  return r;
}
