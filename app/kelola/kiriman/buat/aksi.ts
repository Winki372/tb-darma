'use server';
import { redirect } from 'next/navigation';
import { panggil, type Hasil } from '@/lib/hasil';
import { pemilik } from '@/lib/pemilik';
import { segarkan } from '@/lib/segarkan';

export async function buatSuratJalan(isi: { id: string; id_pesanan: string; id_detail: string | null; jumlah: number | null; tanggal: string; sopir: string; alamat: string }): Promise<Hasil<string>> {
  const r = await panggil<string>(await pemilik(), 'buat_surat_jalan', { p: isi });
  if (!r.ok) return r;
  segarkan();
  redirect(`/kelola/surat-jalan/${r.data}`, 'replace');
}
