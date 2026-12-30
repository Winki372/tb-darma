import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Kotak, Layar } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { profil, satuNota, semuaBarang } from '@/lib/data';
import { hariIni, tambahHari } from '@/lib/format';
import Konfirmasi from './Konfirmasi';

export const metadata: Metadata = { title: 'Konfirmasi pesanan' };

// B3 · Konfirmasi pesanan website
export default async function KonfirmasiPesanan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [o, barang, toko] = await Promise.all([satuNota(id), semuaBarang(), profil()]);
  if (!o) notFound();
  if (o.status !== 'menunggu') {
    return (
      <Kerangka><Layar judul={o.kode} kembali="/kelola/pesanan">
        <Kotak c="mut" b={`Pesanan sudah diproses (${o.status}).`} /><Link className="btn sec" href={`/kelola/nota/${id}`}>Lihat Nota</Link>
      </Layar></Kerangka>
    );
  }
  const stok = Object.fromEntries(barang.map((b) => [b.id_produk, b.stok_jual]));
  return <Kerangka><Konfirmasi o={o} stok={stok} toko={toko.nama_toko} tempoAwal={tambahHari(hariIni(), 14)} umur={(Date.now() - Date.parse(o.tanggal)) / 36e5} /></Kerangka>;
}
