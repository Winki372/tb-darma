import type { Metadata } from 'next';
import { Layar } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { semuaBarang } from '@/lib/data';
import { ambil, ambilSemua, pemilik } from '@/lib/pemilik';
import FormHitung, { type Batch, type Riwayat } from './FormHitung';

export const metadata: Metadata = { title: 'Hitung ulang stok' };

type Mentah = Omit<Riwayat, 'nama' | 'satuan'> & { batch_stok: { produk: { nama_produk: string; satuan_dasar: string } } };

// C4 · Hitung ulang stok
export default async function HitungStok({ searchParams }: { searchParams: Promise<{ barang?: string }> }) {
  const { barang: dipilih } = await searchParams;
  const s = await pemilik();
  const [barang, batch, riwayat] = await Promise.all([
    semuaBarang(),
    ambilSemua<Batch>((a, b) => s.from('batch_stok').select('id_batch,id_produk,tanggal_masuk,sisa').gt('sisa', 0).order('tanggal_masuk').order('id_batch').range(a, b)),
    ambil<Mentah[]>(s.from('penyesuaian_stok').select('id_penyesuaian,tanggal,jumlah_sistem,jumlah_fisik,alasan,batch_stok(produk(nama_produk,satuan_dasar))').order('tanggal', { ascending: false }).limit(5)),
  ]);
  if (!barang.length) return <Kerangka><Layar judul="Hitung ulang stok" kembali="/kelola"><div className="empty">Belum ada barang.</div></Layar></Kerangka>;
  return (
    <Kerangka>
      <FormHitung barang={barang.map((p) => ({ id: p.id_produk, nama: p.nama_produk, kategori: p.kategori, satuan: p.satuan_dasar, stok: p.stok_jual }))} batch={batch}
        awal={barang.some((p) => p.id_produk === dipilih) ? dipilih! : barang[0].id_produk}
        riwayat={riwayat.map(({ batch_stok, ...r }) => ({ ...r, nama: batch_stok.produk.nama_produk, satuan: batch_stok.produk.satuan_dasar }))} />
    </Kerangka>
  );
}
