import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Gambar, Ikon, Kv, Layar, Pil, Sub } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { semuaBarang } from '@/lib/data';
import { BULAN, hariIni, num, rp, selisihHari } from '@/lib/format';
import { ambil, pemilik } from '@/lib/pemilik';
import FormBarang from '../FormBarang';
import TampilWeb from './TampilWeb';

export const metadata: Metadata = { title: 'Detail barang' };

type Batch = { id_batch: string; pemasok: string; tanggal_masuk: string; sisa: number; harga_beli: number };

// C2 · Detail barang (kiriman FIFO)
export default async function DetailBarang({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ubah?: string }> }) {
  const { id } = await params;
  const { ubah } = await searchParams;
  const semua = await semuaBarang();
  const p = semua.find((x) => x.id_produk === id);
  if (!p) notFound();
  if (ubah) return <Kerangka><FormBarang awal={p} tambahSatuan={ubah === 'satuan'} kategori={[...new Set(semua.map((x) => x.kategori))]} /></Kerangka>;

  const s = await pemilik();
  const batch = await ambil<Batch[]>(s.from('batch_stok').select('id_batch,pemasok,tanggal_masuk,sisa,harga_beli').eq('id_produk', id).gt('sisa', 0).order('tanggal_masuk').order('dibuat'));
  const ini = hariIni();
  const u = p.satuan_dasar;
  return (
    <Kerangka>
      <Layar judul={p.nama_produk} kembali="/kelola/barang" kanan={<Link className="btn sec sm" href={`/kelola/barang/${id}?ubah=1`} prefetch={false}><Ikon n="pen" />Ubah</Link>}
        kaki={<><Link className="btn sec" href={`/kelola/hitung-stok?barang=${id}`}>Hitung Ulang / Rusak</Link><Link className="btn" href={`/kelola/perkiraan?barang=${id}`}>Lihat Forecasting</Link></>}>
        <div className="two">
          <div className="stk">
            <div className="card ct"><Gambar p={p} c="th md" /><div className="l f1"><b>{p.nama_produk}</b><p className="mut">{p.kategori} · satuan dasar {u} · min. {num(p.stok_minimum)}</p></div></div>
            <TampilWeb id={id} nama={p.nama_produk} tampil={p.tampil_di_web} />
            <div className="k3">
              <div><span>Di Gudang</span><b>{num(p.stok_jual + p.titipan - p.titipan_kurang)} {u}</b></div><div><span>Titipan</span><b>{num(p.titipan)} {u}</b></div><div><span>Bisa Dijual</span><b className="t-ok">{num(p.stok_jual)} {u}</b></div>
            </div>
            <div className="card">
              <div className="ct"><b>Satuan jual</b><Link className="lnk" href={`/kelola/barang/${id}?ubah=satuan`} prefetch={false}>+ Satuan besar</Link></div>
              {p.satuan.map((x) => <Kv key={x.id_satuan} k={`${x.nama_satuan}${x.isi_satuan_dasar === 1 ? ' (dasar)' : ` · isi ${num(x.isi_satuan_dasar)} ${u}`}`} v={rp(x.harga_jual)} />)}
            </div>
          </div>
          <div className="stk">
            <Sub t="Batch FIFO (dijual dari yang lama)" />
            {batch.length === 0 && <div className="empty">Stok kosong.</div>}
            {batch.length > 0 && <div className="lst">
              {batch.map((b) => {
                const umur = selisihHari(b.tanggal_masuk, ini);
                const tua = p.batas_umur_hari > 0 && umur > p.batas_umur_hari;
                const [, bln, tgl] = b.tanggal_masuk.split('-').map(Number);
                return (
                  <div className="btc" key={b.id_batch}>
                    <div className="dt"><b>{tgl}</b><span>{BULAN[bln - 1]}</span></div>
                    <div className="l"><b>Sisa {num(b.sisa)} {u}</b><span>{b.pemasok} · beli {rp(b.harga_beli)}</span></div>
                    <Pil c={tua ? 'p-warn' : 'p-mut'}>{umur} hari{tua && ' · Jual Dulu'}</Pil>
                  </div>
                );
              })}
            </div>}
            <p className="mut">Setiap penjualan yang disetujui mengambil batch paling lama dulu. Titipan pembeli tidak termasuk di sini.</p>
          </div>
        </div>
      </Layar>
    </Kerangka>
  );
}
