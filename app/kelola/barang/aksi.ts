'use server';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { panggil, type Hasil } from '@/lib/hasil';
import { pemilik } from '@/lib/pemilik';
import { segarkan } from '@/lib/segarkan';

export type IsiBarang = {
  id: string; nama: string; kategori: string; satuan_dasar: string; stok_minimum: number; batas_umur: number; tampil: boolean; foto_url: string;
  satuan: { id: string; nama: string; isi: number; harga: number }[];
};

export async function simpanBarang(isi: IsiBarang): Promise<Hasil<string>> {
  const r = await panggil<string>(await pemilik(), 'simpan_barang', { p: isi });
  if (!r.ok) return r;
  segarkan(true);
  redirect(`/kelola/barang/${r.data}`, 'replace');
}

export async function aturTampilWeb(id: string, tampil: boolean): Promise<Hasil> {
  const r = await panggil(await pemilik(), 'atur_tampil_web', { p_id: id, p_tampil: tampil });
  if (r.ok) segarkan(true);
  return r;
}

/** Foto sudah dikecilkan di HP. Di sini isinya diperiksa lagi: harus benar-benar JPEG atau WebP. */
export async function unggahFoto(data: FormData): Promise<Hasil<string>> {
  const s = await pemilik();
  const foto = data.get('foto');
  if (!(foto instanceof File) || foto.size === 0 || foto.size > 400_000) return { ok: false, pesan: 'Foto terlalu besar. Coba foto lain.' };
  const isi = new Uint8Array(await foto.arrayBuffer());
  const awal = Buffer.from(isi.subarray(0, 12)).toString('latin1');
  const jenis = awal.startsWith('\xFF\xD8\xFF') ? 'jpeg' : awal.startsWith('RIFF') && awal.endsWith('WEBP') ? 'webp' : '';
  if (!jenis) return { ok: false, pesan: 'File ini bukan foto JPG atau WebP.' };
  const nama = `${randomUUID()}.${jenis === 'jpeg' ? 'jpg' : 'webp'}`;
  const { error } = await s.storage.from('foto-barang').upload(nama, isi, { contentType: `image/${jenis}`, cacheControl: '31536000' });
  if (error) { console.error('unggahFoto', error.message); return { ok: false, pesan: 'Foto belum terunggah, coba lagi.' }; }
  return { ok: true, data: s.storage.from('foto-barang').getPublicUrl(nama).data.publicUrl };
}
