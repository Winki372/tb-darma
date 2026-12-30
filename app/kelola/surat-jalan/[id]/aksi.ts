'use server';
import { panggil, type Hasil } from '@/lib/hasil';
import { pemilik } from '@/lib/pemilik';
import { segarkan } from '@/lib/segarkan';

export async function terimaDiKertas(id: string, nama: string): Promise<Hasil> {
  const r = await panggil(await pemilik(), 'terima_di_kertas', { p_id: id, p_nama: nama });
  if (r.ok) segarkan();
  return r;
}

export async function batalkanSuratJalan(id: string, alasan: string): Promise<Hasil> {
  const r = await panggil(await pemilik(), 'batalkan_surat_jalan', { p_id: id, p_alasan: alasan });
  if (r.ok) segarkan();
  return r;
}
