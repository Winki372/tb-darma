'use server';
import { redirect } from 'next/navigation';
import { panggil, type Hasil } from '@/lib/hasil';
import { pemilik } from '@/lib/pemilik';
import { segarkan } from '@/lib/segarkan';

export type IsiPenjualan = {
  id: string; id_pelanggan: string; proyek: string; bayar: 'tunai' | 'transfer' | 'bon'; ambil: 'dibawa' | 'diantar' | 'titip';
  alamat: string; ongkir: number; tempo: string | null; barang: { id_satuan: string; jumlah: number }[];
};

/** tetap = true: tidak pindah ke nota, supaya bisa langsung mencatat penjualan berikutnya. */
export async function simpanPenjualan(isi: IsiPenjualan, tetap = false): Promise<Hasil<string>> {
  const r = await panggil<string>(await pemilik(), 'simpan_penjualan', { p: isi });
  if (!r.ok) return r;
  segarkan();
  if (tetap) return r;
  redirect(`/kelola/nota/${r.data}?baru=1`, 'replace');
}

/** Pelanggan baru langsung dari kasir */
export async function pelangganBaru(isi: { nama: string; wa: string; tipe: string }): Promise<Hasil<string>> {
  const r = await panggil<string>(await pemilik(), 'simpan_pelanggan', { p: isi });
  if (r.ok) segarkan();
  return r;
}
