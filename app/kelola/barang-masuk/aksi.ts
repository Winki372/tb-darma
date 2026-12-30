'use server';
import { panggil, type Hasil } from '@/lib/hasil';
import { pemilik } from '@/lib/pemilik';
import { segarkan } from '@/lib/segarkan';

export type IsiMasuk = { id: string; id_produk: string; id_satuan: string; jumlah: number; isi: number; harga_beli: number; pemasok: string; tanggal: string };

/** Mengembalikan daftar pesanan yang kekurangannya langsung terpenuhi oleh kiriman ini. */
export async function catatBarangMasuk(isi: IsiMasuk): Promise<Hasil<{ kode: string; jumlah: number }[]>> {
  const r = await panggil<{ kode: string; jumlah: number }[]>(await pemilik(), 'catat_barang_masuk', { p: isi });
  if (r.ok) segarkan();
  return r;
}
