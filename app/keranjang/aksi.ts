'use server';
import { updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { dbPembeli } from '@/lib/db';
import { panggil, type Hasil } from '@/lib/hasil';

export type IsiPesanan = {
  id: string; nama: string; wa: string; wa_penerima: string; ambil: 'dibawa' | 'diantar' | 'titip'; bayar: 'tunai' | 'transfer';
  lat: number | null; lng: number | null; alamat: string; patokan: string; catatan: string;
  barang: { id_satuan: string; jumlah: number; harga: number; catatan: string }[];
};

/** Menyimpan pesanan website. Harga, jarak, dan ongkos kirim dihitung ulang di database. */
export async function buatPesanan(isi: IsiPesanan): Promise<Hasil<string>> {
  const r = await panggil<string>(dbPembeli(), 'buat_pesanan_web', { p: isi });
  if (!r.ok) {
    if (r.kode === 'PH001' || r.pesan.startsWith('Ada barang')) updateTag('katalog');
    return r;
  }
  redirect(`/pesanan/${r.data}`, 'replace');
}
