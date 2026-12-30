import type { Metadata } from 'next';
import Link from 'next/link';
import { Layar } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { semuaBarang } from '@/lib/data';
import { hariIni } from '@/lib/format';
import { ambil, pemilik } from '@/lib/pemilik';
import FormMasuk from './FormMasuk';

export const metadata: Metadata = { title: 'Catat barang masuk' };

// C3 · Barang masuk
export default async function BarangMasuk({ searchParams }: { searchParams: Promise<{ barang?: string }> }) {
  const { barang: dipilih } = await searchParams;
  const s = await pemilik();
  const [barang, batch] = await Promise.all([
    semuaBarang(),
    // 3.000 barang masuk terakhir, untuk mengisi pemasok dan harga beli secara otomatis
    Promise.all([0, 1000, 2000].map((n) => ambil<{ id_produk: string; pemasok: string; harga_beli: number }[]>(
      s.from('batch_stok').select('id_produk,pemasok,harga_beli').gt('harga_beli', 0).order('tanggal_masuk', { ascending: false }).order('id_batch').range(n, n + 999)))).then((x) => x.flat()),
  ]);
  const terakhir: Record<string, { pemasok: string; harga: number }> = {};
  for (const b of batch) terakhir[b.id_produk] ??= { pemasok: b.pemasok, harga: b.harga_beli };
  return (
    <Kerangka>
      {barang.length
        ? <FormMasuk barang={barang.map(({ id_produk, nama_produk, kategori, satuan_dasar, satuan }) => ({ id_produk, nama_produk, kategori, satuan_dasar, satuan }))} terakhir={terakhir}
            awal={barang.some((p) => p.id_produk === dipilih) ? dipilih! : barang[0].id_produk} pemasok={[...new Set(batch.map((b) => b.pemasok))]} hariIni={hariIni()} />
        : <Layar judul="Catat barang masuk" kembali="/kelola"><div className="empty">Belum ada barang. Tambahkan barang dulu.</div><Link className="btn" href="/kelola/barang/baru">Tambah Barang</Link></Layar>}
    </Kerangka>
  );
}
