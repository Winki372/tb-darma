import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Baris, Gambar, Ikon, IkonBaris, Layar, Pil, Sub } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { num, tgl } from '@/lib/format';
import { ambil, pemilik } from '@/lib/pemilik';

export const metadata: Metadata = { title: 'Kiriman & surat jalan' };

type Titipan = { id_detail: string; id_pesanan: string; nama_pelanggan: string; nama_produk: string; kategori: string; foto_url: string; satuan_dasar: string; jumlah_dasar: number; dikirim: number; sisa: number };
type SJ = { id_sj: string; no_sj: string; tanggal_kirim: string; sopir: string; status: string; pesanan: { pelanggan: { nama: string } } };

const Bagian = ({ judul, n, children }: { judul: string; n: number; children: ReactNode }) => (
  <><Sub t={<>{judul} <span className="qb">{n}</span></>} />{n ? <div className="lst">{children}</div> : <div className="empty">Tidak ada.</div>}</>
);
const STATUS: Record<string, ReactNode> = { diterima: <Pil c="p-ok">Diterima</Pil>, batal: <Pil c="p-bad">Dibatalkan</Pil>, dikirim: <Pil c="p-info">Menunggu TTD</Pil> };
const barisSJ = (z: SJ) => (
  <Baris key={z.id_sj} ke={`/kelola/surat-jalan/${z.id_sj}`} depan={<IkonBaris n="sj" />} t={<span className="num">{z.no_sj}</span>} s={`${z.pesanan.pelanggan.nama} · ${tgl(z.tanggal_kirim)} · ${z.sopir.split(' · ')[0]}`} vs={STATUS[z.status]} />
);

// D1 · Kiriman
export default async function Kiriman() {
  const s = await pemilik();
  const kolom = 'id_sj,no_sj,tanggal_kirim,sopir,status,pesanan(pelanggan(nama))';
  const [perlu, tunggu, selesai, titipan] = await Promise.all([
    ambil<{ id_pesanan: string; kode: string; nama_pelanggan: string; alamat_kirim: string; detail_pesanan: { count: number }[] }[]>(
      s.from('nota').select('id_pesanan,kode,nama_pelanggan,alamat_kirim,detail_pesanan(count)').eq('perlu_surat_jalan', true).order('tanggal')),
    ambil<SJ[]>(s.from('surat_jalan').select(kolom).eq('status', 'dikirim').order('dibuat')),
    ambil<SJ[]>(s.from('surat_jalan').select(kolom).neq('status', 'dikirim').order('dibuat', { ascending: false }).limit(5)),
    ambil<Titipan[]>(s.from('titipan').select('*').order('tanggal')),
  ]);
  return (
    <Kerangka menu><Layar judul="Kiriman & surat jalan" kembali="/kelola/lainnya">
      <div className="two">
        <div className="stk">
          <Bagian judul="Perlu dibuat surat jalan" n={perlu.length}>
            {perlu.map((o) => <Baris key={o.id_pesanan} ke={`/kelola/kiriman/buat?pesanan=${o.id_pesanan}`} depan={<IkonBaris n="truck" />} t={<span className="num">{o.kode}</span>} s={`${o.nama_pelanggan} · ${o.alamat_kirim || 'alamat diisi saat membuat surat jalan'}`} v={`${o.detail_pesanan[0].count} barang`} />)}
          </Bagian>
          <Bagian judul="Menunggu tanda terima" n={tunggu.length}>{tunggu.map(barisSJ)}</Bagian>
        </div>
        <div className="stk">
          <Bagian judul="Titipan belum dikirim" n={titipan.length}>
            {titipan.map((x) => (
              <Link className="it" key={x.id_detail} href={`/kelola/kiriman/buat?pesanan=${x.id_pesanan}&detail=${x.id_detail}`} prefetch={false}>
                <Gambar p={x} />
                <div className="l"><div className="t">{x.nama_pelanggan}</div><div className="s">{x.nama_produk} · dikirim <span className="num">{num(x.dikirim)}/{num(x.jumlah_dasar)}</span> {x.satuan_dasar}</div>
                  <div className="bar"><i style={{ width: Math.max(4, Math.round((x.dikirim / x.jumlah_dasar) * 100)) + '%' }} /></div></div>
                <div className="r"><b>{num(x.sisa)} {x.satuan_dasar}</b><span className="mut">sisa</span></div><Ikon n="kanan" c="ch" />
              </Link>
            ))}
          </Bagian>
          <p className="mut">Titipan sudah dibayar atau masuk bon, dan tidak dihitung sebagai stok yang bisa dijual.</p>
          {selesai.length > 0 && <Bagian judul="Surat jalan terakhir" n={selesai.length}>{selesai.map(barisSJ)}</Bagian>}
        </div>
      </div>
    </Layar></Kerangka>
  );
}
