import type { Metadata } from 'next';
import Link from 'next/link';
import { Baris, Gambar, IkonBaris, Kv, Layar, Sub } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { hariIni, num, rp } from '@/lib/format';
import { ambil, pemilik } from '@/lib/pemilik';

export const metadata: Metadata = { title: 'Laporan' };

type Laporan = {
  penjualan: number; untung: number; masuk_tunai: number; masuk_bon: number; bon_belum: number; nilai_stok: number;
  terlaris: { nama_produk: string; satuan_dasar: string; kategori: string; foto_url: string; jumlah: number }[];
};

// D5 · Laporan
export default async function HalamanLaporan({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const sehari = (await searchParams).periode === 'hari';
  const s = await pemilik();
  const ini = hariIni();
  const r = await ambil<Laporan>(s.rpc('laporan', { p_dari: sehari ? ini : ini.slice(0, 8) + '01', p_sampai: ini }));
  return (
    <Kerangka><Layar judul="Laporan" kembali="/kelola/lainnya">
      <div className="seg">
        <Link href="/kelola/laporan?periode=hari" replace className={sehari ? 'on' : ''}>Hari Ini</Link><Link href="/kelola/laporan" replace className={sehari ? '' : 'on'}>Bulan Ini</Link>
      </div>
      <div className="g2">
        <div className="kpi"><IkonBaris n="cash" /><span>Penjualan</span><b>{rp(r.penjualan)}</b></div>
        <div className="kpi"><IkonBaris n="chart" /><span>Untung kotor</span><b className={r.untung < 0 ? 't-bad' : 't-ok'}>{rp(r.untung)}</b></div>
      </div>
      <div className="two">
        <div className="card">
          <div className="ct"><b>Arus kas &amp; stok</b></div>
          <Kv k="Tunai dan transfer masuk" v={rp(r.masuk_tunai)} /><Kv k="Pembayaran bon masuk" v={rp(r.masuk_bon)} /><Kv k="Bon belum lunas (semua periode)" v={rp(r.bon_belum)} c="t-bad" /><Kv tot k="Nilai stok" v={rp(r.nilai_stok)} />
          <p className="mut">Nilai stok = sisa batch × harga beli. Untung kotor = harga jual dikurangi modal. Ongkos kirim tidak dihitung sebagai penjualan.</p>
        </div>
        <div className="stk"><Sub t="Barang terlaris" />
          {r.terlaris.length
            ? <div className="lst">{r.terlaris.map((p, i) => <Baris key={p.nama_produk} depan={<Gambar p={p} c="th md" />} t={`${i + 1}. ${p.nama_produk}`} s={p.kategori} v={`${num(p.jumlah)} ${p.satuan_dasar}`} />)}</div>
            : <div className="empty">Belum ada penjualan.</div>}
        </div>
      </div>
    </Layar></Kerangka>
  );
}
