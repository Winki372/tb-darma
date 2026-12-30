'use server';
import { redirect } from 'next/navigation';
import { panggil, type Hasil } from '@/lib/hasil';
import { pemilik } from '@/lib/pemilik';
import { segarkan } from '@/lib/segarkan';

export type IsiSetuju = {
  id: string; bayar: 'tunai' | 'transfer' | 'bon'; ambil: 'dibawa' | 'diantar' | 'titip'; ongkir: number; tempo: string | null; proyek: string;
  lunas: boolean; ref: string; barang: { id_detail: string; jumlah: number }[];
};

export async function setujuiPesanan(isi: IsiSetuju): Promise<Hasil<string>> {
  const r = await panggil<string>(await pemilik(), 'setujui_pesanan', { p: isi });
  if (!r.ok) return r;
  segarkan();
  redirect(`/kelola/nota/${r.data}?baru=1`, 'replace');
}

export async function tolakPesanan(id: string, alasan: string): Promise<Hasil> {
  const r = await panggil(await pemilik(), 'tolak_pesanan', { p_id: id, p_alasan: alasan });
  if (!r.ok) return r;
  segarkan();
  redirect('/kelola/pesanan', 'replace');
}
