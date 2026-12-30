'use server';
import { panggil, type Hasil } from '@/lib/hasil';
import { pemilik } from '@/lib/pemilik';
import { segarkan } from '@/lib/segarkan';

export async function simpanPelanggan(isi: { id: string; nama: string; wa: string; tipe: string }): Promise<Hasil<string>> {
  const r = await panggil<string>(await pemilik(), 'simpan_pelanggan', { p: isi });
  if (r.ok) segarkan();
  return r;
}

export async function hapusPelanggan(id: string): Promise<Hasil> {
  const r = await panggil(await pemilik(), 'hapus_pelanggan', { p_id: id });
  if (r.ok) segarkan();
  return r;
}
