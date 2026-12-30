import type { Metadata } from 'next';
import Link from 'next/link';
import { Layar } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { KOLOM_NOTA, profil, rapikanNota, semuaBarang } from '@/lib/data';
import { ambil, pemilik } from '@/lib/pemilik';
import KartuPesanan from './KartuPesanan';

export const metadata: Metadata = { title: 'Pesanan' };

const TAB = [['menunggu', 'Menunggu'], ['disetujui', 'Disetujui'], ['batal', 'Batal']] as const;
const SEKALI = 20;

// B2 · Pesanan website dan transaksi toko
export default async function DaftarPesanan({ searchParams }: { searchParams: Promise<{ sumber?: string; tab?: string; n?: string }> }) {
  const p = await searchParams;
  const toko = p.sumber === 'toko';
  const tab = TAB.some(([v]) => v === p.tab) ? p.tab! : 'menunggu';
  const batas = Math.min(500, Math.max(SEKALI, Number(p.n) || SEKALI));
  const s = await pemilik();
  await s.rpc('batalkan_kedaluwarsa');

  let q = s.from('nota').select(KOLOM_NOTA).eq('sumber', toko ? 'toko' : 'web');
  if (!toko) q = tab === 'batal' ? q.in('status', ['batal', 'ditolak']) : q.eq('status', tab);
  const [mentah, barang, hitung, { nama_toko }] = await Promise.all([
    ambil<object[]>(q.order('tanggal', { ascending: !toko && tab === 'menunggu' }).limit(batas + 1)),
    semuaBarang(),
    s.from('pesanan').select('*', { count: 'exact', head: true }).eq('status', 'menunggu'),
    profil(),
  ]);
  const daftar = mentah.slice(0, batas).map(rapikanNota);
  const stok = Object.fromEntries(barang.map((b) => [b.id_produk, b.stok_jual]));
  const alamat = `/kelola/pesanan?${toko ? 'sumber=toko' : 'tab=' + tab}`;

  return (
    <Kerangka menu><Layar judul="Pesanan">
      <div className="seg">
        <Link href="/kelola/pesanan" replace className={toko ? '' : 'on'}>Pesanan Website{hitung.count ? <span className="c">{hitung.count}</span> : null}</Link>
        <Link href="/kelola/pesanan?sumber=toko" replace className={toko ? 'on' : ''}>Transaksi Toko</Link>
      </div>
      {!toko && (
        <div className="subt">
          {TAB.map(([v, t]) => <Link key={v} href={`/kelola/pesanan?tab=${v}`} replace className={v === tab ? 'on' : ''}>{t}{v === 'menunggu' && hitung.count ? <span className="qb">{hitung.count}</span> : null}</Link>)}
        </div>
      )}
      {daftar.length ? <div className="ocs">{daftar.map((o) => <KartuPesanan key={o.id_pesanan} o={o} stok={stok} toko={nama_toko} />)}</div> : <div className="empty">Tidak ada pesanan.</div>}
      {mentah.length > batas && <Link className="btn sec" href={`${alamat}&n=${batas + SEKALI}`} replace scroll={false}>Tampilkan lebih banyak</Link>}
      <p className="mut">{toko
        ? 'Nota dari kasir. Buka untuk kirim ulang lewat WA, cetak ulang, atau batalkan transaksi.'
        : 'Pesanan yang tidak dikonfirmasi dalam 24 jam berubah menjadi batal saat daftar ini dibuka, dan tidak memotong stok.'}</p>
    </Layar></Kerangka>
  );
}
