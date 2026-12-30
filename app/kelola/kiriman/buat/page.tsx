import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Gambar, Kv, Layar, Pil } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { satuNota } from '@/lib/data';
import { hariIni, num, tgl } from '@/lib/format';
import { ambil, pemilik } from '@/lib/pemilik';
import { labelSatuan, namaPembeli } from '@/lib/toko';
import FormKirim from './FormKirim';

export const metadata: Metadata = { title: 'Buat surat jalan' };

type Kirim = { id_kirim: string; jumlah_dikirim: number; surat_jalan: { no_sj: string; tanggal_kirim: string; sopir: string; status: string } };

// D2 · Kirim titipan / buat surat jalan
export default async function BuatSuratJalan({ searchParams }: { searchParams: Promise<{ pesanan?: string; detail?: string }> }) {
  const { pesanan = '', detail } = await searchParams;
  const o = await satuNota(pesanan);
  if (!o || o.status !== 'disetujui' || o.cara_ambil === 'dibawa') notFound();
  const s = await pemilik();

  if (o.cara_ambil === 'diantar') {
    return (
      <Kerangka><FormKirim judul="Buat surat jalan" idPesanan={o.id_pesanan} alamat={o.alamat_kirim} hariIni={hariIni()}>
        <div className="card">
          <div className="ct"><b className="num">{o.kode}</b><Pil c="p-pri">Antar semua</Pil></div><p className="mut">{namaPembeli(o)} · semua barang dikirim sekaligus.</p>
          {o.detail.map((d) => <div className="li" key={d.id_detail}><div className="top"><Gambar p={d} /><span className="n">{d.nama_produk}</span><b className="num">{num(d.jumlah)} {labelSatuan(d.nama_satuan, d.isi_satuan, d.satuan_dasar)}</b></div></div>)}
        </div>
      </FormKirim></Kerangka>
    );
  }
  const d = o.detail.find((x) => x.id_detail === detail);
  if (!d) notFound();
  const riwayat = (await ambil<Kirim[]>(s.from('pengiriman').select('id_kirim,jumlah_dikirim,surat_jalan(no_sj,tanggal_kirim,sopir,status)').eq('id_detail', d.id_detail))).filter((k) => k.surat_jalan.status !== 'batal');
  const dikirim = riwayat.reduce((a, k) => a + k.jumlah_dikirim, 0);
  const sisa = +(d.jumlah_dasar - dikirim).toFixed(3);
  const u = d.satuan_dasar;
  if (sisa <= 0) return <Kerangka><Layar judul="Kirim titipan" kembali="/kelola/kiriman"><div className="empty">Titipan ini sudah terkirim semua.</div></Layar></Kerangka>;
  return (
    <Kerangka><FormKirim judul="Kirim titipan" idPesanan={o.id_pesanan} idDetail={d.id_detail} alamat={o.alamat_kirim} sisa={sisa} satuan={u} hariIni={hariIni()}>
      <div className="stk">
        <div className="card">
          <div className="ct"><Gambar p={d} c="th md" /><div className="f1"><b>{namaPembeli(o)}</b><p className="mut">{d.nama_produk} · {o.alamat_kirim || 'alamat belum diisi'}</p></div></div>
          <div className="k3 s"><div><span>Dibeli</span><b>{num(d.jumlah_dasar)} {u}</b></div><div><span>Dikirim ({riwayat.length}×)</span><b>{num(dikirim)} {u}</b></div><div><span>Sisa titipan</span><b className="t-info">{num(sisa)} {u}</b></div></div>
          <div className="bar"><i style={{ width: Math.max(4, Math.round((dikirim / d.jumlah_dasar) * 100)) + '%' }} /></div>
        </div>
        {riwayat.length > 0 && <div className="card"><div className="ct"><b>Riwayat kiriman</b></div>
          {riwayat.map((k) => <Kv key={k.id_kirim} k={`${tgl(k.surat_jalan.tanggal_kirim)} · ${k.surat_jalan.no_sj} · ${k.surat_jalan.sopir}`} v={`${num(k.jumlah_dikirim)} ${u}`} />)}</div>}
      </div>
    </FormKirim></Kerangka>
  );
}
