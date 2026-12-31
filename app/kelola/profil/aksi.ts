'use server';
import { panggil, type Hasil } from '@/lib/hasil';
import { pemilik } from '@/lib/pemilik';
import { segarkan } from '@/lib/segarkan';

export type IsiProfil = {
  nama: string; alamat: string; wa: string; deskripsi: string; status: string; pesan_libur: string; hari: number[]; buka: string; tutup: string; jam_khusus: Record<string, [string, string]>;
  lat: number; lng: number; ukuran_nota: number;
  ongkir_dasar: number; ongkir_jarak: number; ongkir_per_km: number; ongkir_gratis: number;
};

export async function simpanProfil(isi: IsiProfil): Promise<Hasil> {
  const r = await panggil(await pemilik(), 'simpan_profil', { p: isi });
  if (r.ok) segarkan(true);
  return r;
}
