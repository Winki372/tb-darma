'use server';
import { panggil, type Hasil } from '@/lib/hasil';
import { pemilik } from '@/lib/pemilik';
import { segarkan } from '@/lib/segarkan';

export async function konfirmasiBayar(id: string, metode: string, ref: string): Promise<Hasil> {
  const r = await panggil(await pemilik(), 'konfirmasi_bayar', { p_id: id, p_metode: metode, p_ref: ref });
  if (r.ok) segarkan();
  return r;
}

export async function batalkanTransaksi(id: string, alasan: string): Promise<Hasil> {
  const r = await panggil(await pemilik(), 'batalkan_transaksi', { p_id: id, p_alasan: alasan });
  if (r.ok) segarkan();
  return r;
}
