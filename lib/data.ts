import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { dbPembeli } from './db';
import { ambil, ambilSemua, pemilik } from './pemilik';
import { urutSatuan } from './toko';
import type { Barang, BarangWeb, Nota, Pelanggan, Profil, Satuan } from './tipe';

const abjad = <T extends { nama_produk: string }>(a: T[]) => a.sort((x, y) => x.nama_produk.localeCompare(y.nama_produk, 'id'));

/** Profil toko dan barang di website. Disimpan sementara supaya halaman pembeli cepat;
 *  langsung diperbarui saat pemilik mengubah barang atau profil (lihat updateTag di lib/segarkan.ts). */
export const katalog = unstable_cache(
  async () => {
    const s = dbPembeli();
    const [profil, barang] = await Promise.all([
      ambil<Profil>(s.from('profil_toko').select('*').single()),
      ambilSemua<Omit<BarangWeb, 'satuan'> & { satuan_produk: Satuan[] }>((a, b) =>
        s.from('produk').select('id_produk,nama_produk,kategori,satuan_dasar,foto_url,satuan_produk(id_satuan,nama_satuan,isi_satuan_dasar,harga_jual,aktif)').eq('tampil_di_web', true).order('id_produk').range(a, b)),
    ]);
    const rapi = barang.map(({ satuan_produk, ...p }) => ({ ...p, satuan: urutSatuan(satuan_produk).map(({ aktif: _, ...x }) => x) })).filter((p) => p.satuan.length);
    return { profil, barang: abjad(rapi) as BarangWeb[] };
  },
  ['katalog'],
  { tags: ['katalog'], revalidate: 300 },
);

export const profil = async () => (await katalog()).profil;

/** Semua barang beserta stoknya. Hanya untuk pemilik. */
export const semuaBarang = cache(async () => {
  const s = await pemilik();
  type Baris = Omit<Barang, 'satuan'> & { satuan_produk: Satuan[] };
  type Stok = Pick<Barang, 'id_produk' | 'stok_jual' | 'titipan' | 'titipan_kurang' | 'batch_tertua' | 'sering'>;
  const [barang, stok] = await Promise.all([
    ambilSemua<Baris>((a, b) => s.from('produk').select('*,satuan_produk(id_satuan,nama_satuan,isi_satuan_dasar,harga_jual,aktif)').order('id_produk').range(a, b)),
    ambilSemua<Stok>((a, b) => s.from('stok_barang').select('*').order('id_produk').range(a, b)),
  ]);
  const peta = new Map(stok.map((x) => [x.id_produk, x]));
  return abjad(barang.map(({ satuan_produk, ...p }) => ({ ...p, ...peta.get(p.id_produk)!, satuan: urutSatuan(satuan_produk) }))) as Barang[];
});

export const KOLOM_NOTA =
  '*,detail_pesanan(id_detail,urutan,nama_satuan,isi_satuan,jumlah,jumlah_dasar,harga_satuan,catatan,batch_terpakai,jumlah_kurang,satuan_produk(produk(id_produk,nama_produk,kategori,foto_url,satuan_dasar)))';

/* eslint-disable @typescript-eslint/no-explicit-any */
export function rapikanNota(o: any): Nota {
  const { detail_pesanan, ...n } = o;
  const detail = (detail_pesanan ?? []).sort((a: any, b: any) => a.urutan - b.urutan).map(({ satuan_produk, ...d }: any) => ({ ...d, ...satuan_produk.produk }));
  return { ...n, detail };
}

export async function satuNota(id: string): Promise<Nota | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const s = await pemilik();
  const o = await ambil<object | null>(s.from('nota').select(KOLOM_NOTA).eq('id_pesanan', id).maybeSingle());
  return o && rapikanNota(o);
}

export const semuaPelanggan = cache(async () => {
  const s = await pemilik();
  return ambil<Pelanggan[]>(s.from('pelanggan').select('*').neq('tipe', 'umum').order('nama'));
});
