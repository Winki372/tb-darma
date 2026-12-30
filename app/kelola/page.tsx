import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Baris, Gambar, Ikon, IkonBaris, Pil, Sub } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { semuaBarang } from '@/lib/data';
import { hariIni, HARI, num, rp, selisihHari, tgl, tglLengkap } from '@/lib/format';
import { ambil, ambilSemua, pemilik } from '@/lib/pemilik';

export const metadata: Metadata = { title: 'Beranda' };

type Bon = { id_pelanggan: string; nama_pelanggan: string; sisa: number; jatuh_tempo: string };
const jumlah = (a: { sisa: number }[]) => rp(a.reduce((n, x) => n + x.sisa, 0));
const nama = (a: { nama_pelanggan: string }[]) => [...new Set(a.map((x) => x.nama_pelanggan))].join(', ');

// B1 · Beranda pemilik
export default async function Beranda() {
  const s = await pemilik();
  const ini = hariIni();
  await s.rpc('batalkan_kedaluwarsa');
  const [barang, masuk, web, bon, belum, perlu, kiriman, titipan, batch] = await Promise.all([
    semuaBarang(),
    ambil<{ tunai: number; bon: number }>(s.rpc('uang_masuk', { p_tanggal: ini })),
    ambil<{ tanggal: string }[]>(s.from('pesanan').select('tanggal').eq('status', 'menunggu')),
    ambil<Bon[]>(s.from('nota').select('id_pelanggan,nama_pelanggan,sisa,jatuh_tempo').eq('metode_bayar', 'bon').gt('sisa', 0)),
    ambil<{ sisa: number }[]>(s.from('nota').select('sisa').neq('metode_bayar', 'bon').gt('sisa', 0)),
    ambil<{ id_pesanan: string }[]>(s.from('nota').select('id_pesanan').eq('perlu_surat_jalan', true)),
    ambil<{ id_sj: string }[]>(s.from('surat_jalan').select('id_sj').eq('status', 'dikirim')),
    ambil<{ nama_pelanggan: string }[]>(s.from('titipan').select('nama_pelanggan')),
    ambilSemua<{ id_batch: string; id_produk: string; tanggal_masuk: string; sisa: number }>((a, b) => s.from('batch_stok').select('id_batch,id_produk,tanggal_masuk,sisa').gt('sisa', 0).order('id_batch').range(a, b)),
  ]);

  // Daftar tugas. Angka terkecil = paling mendesak (1xx merah, 2xx oranye, 3xx biru, 4xx biasa).
  const tugas: [number, ReactNode][] = [];
  const umurJam = (w: string) => (Date.now() - Date.parse(w)) / 36e5;
  const hampir = web.filter((o) => umurJam(o.tanggal) >= 18);
  const baru = web.length - hampir.length;
  if (hampir.length) {
    const sisa = Math.max(0, Math.floor(24 - Math.max(...hampir.map((o) => umurJam(o.tanggal)))));
    tugas.push([100, <Baris key="hampir" ke="/kelola/pesanan" depan={<IkonBaris n="order" />} t="Pesanan website hampir batal" s="Segera konfirmasi, batal otomatis setelah 24 jam" v={hampir.length} vs={<Pil c="p-bad">Sisa {sisa} jam</Pil>} />]);
  }
  if (baru) tugas.push([200, <Baris key="baru" ke="/kelola/pesanan" depan={<IkonBaris n="order" />} t="Pesanan website baru" s="Konfirmasi sebelum 24 jam" v={baru} vs={<Pil c="p-warn">Menunggu</Pil>} />]);

  const tipis = barang.filter((p) => p.stok_jual <= 0 || p.stok_jual < p.stok_minimum);
  for (const p of tipis) {
    const habis = p.stok_jual <= 0;
    tugas.push([habis ? 110 : 210, <Baris key={'stok' + p.id_produk} ke={`/kelola/barang/${p.id_produk}`} depan={<Gambar p={p} />} t={p.nama_produk}
      s={`Sisa ${num(p.stok_jual)} ${p.satuan_dasar} · minimum ${num(p.stok_minimum)}`} vs={<Pil c={habis ? 'p-bad' : 'p-warn'}>{habis ? 'Habis' : 'Stok menipis'}</Pil>} />]);
  }
  const lama = new Set<string>();
  for (const b of batch) {
    const p = barang.find((x) => x.id_produk === b.id_produk)!;
    const umur = selisihHari(b.tanggal_masuk, ini);
    if (!p.batas_umur_hari || umur <= p.batas_umur_hari) continue;
    lama.add(p.id_produk);
    tugas.push([220 + (9999 - umur) / 1e4, <Baris key={b.id_batch} ke={`/kelola/barang/${p.id_produk}`} depan={<Gambar p={p} />} t={`${p.nama_produk} masuk ${tgl(b.tanggal_masuk)}`}
      s={`Sisa ${num(b.sisa)} ${p.satuan_dasar} · jual dulu`} vs={<Pil c="p-warn">{umur} hari</Pil>} />]);
  }

  const telat = (o: Bon) => selisihHari(o.jatuh_tempo, ini);
  const dekat = bon.filter((o) => telat(o) >= -7);
  for (const [urutan, isi, warna] of [[120, dekat.filter((o) => telat(o) >= 14), 'p-bad'], [230, dekat.filter((o) => telat(o) > 0 && telat(o) < 14), 'p-warn']] as const) {
    if (isi.length) tugas.push([urutan, <Baris key={'lewat' + urutan} ke="/kelola/bon" depan={<IkonBaris n="wallet" />} t="Bon lewat jatuh tempo" s={nama(isi)} v={jumlah(isi)} vs={<Pil c={warna}>Lewat {Math.max(...isi.map(telat))} hari</Pil>} />]);
  }
  const segera = dekat.filter((o) => telat(o) <= 0);
  if (segera.length) tugas.push([240, <Baris key="tempo" ke="/kelola/bon" depan={<IkonBaris n="wallet" />} t="Bon jatuh tempo minggu ini" s={nama(segera)} v={jumlah(segera)} vs={<Pil c="p-warn">Tempo {tgl(segera.map((o) => o.jatuh_tempo).sort()[0])}</Pil>} />]);
  if (belum.length) tugas.push([250, <Baris key="belum" ke="/kelola/pesanan?tab=disetujui" depan={<IkonBaris n="cash" />} t="Pesanan menunggu pembayaran" s={`${belum.length} pesanan disetujui belum dibayar`} v={jumlah(belum)} vs={<Pil c="p-warn">Belum bayar</Pil>} />]);
  if (kiriman.length) tugas.push([300, <Baris key="ttd" ke="/kelola/kiriman" depan={<IkonBaris n="sj" />} t="Menunggu tanda terima" s="Surat jalan sudah berangkat" v={kiriman.length} vs={<Pil c="p-info">Dikirim</Pil>} />]);
  if (perlu.length) tugas.push([400, <Baris key="sj" ke="/kelola/kiriman" depan={<IkonBaris n="sj" />} t="Surat jalan perlu dibuat" s="Pesanan diantar belum punya surat jalan" v={perlu.length} />]);
  if (titipan.length) tugas.push([410, <Baris key="titip" ke="/kelola/kiriman" depan={<IkonBaris n="truck" />} t="Titipan belum dikirim" s={nama(titipan)} v={`${titipan.length} baris`} />]);
  tugas.sort((a, b) => a[0] - b[0]);

  const ringkas: [string, string, number][] = [
    ['Pesanan baru', '/kelola/pesanan', web.length], ['Stok perlu dicek', '/kelola/barang', new Set([...tipis.map((p) => p.id_produk), ...lama]).size],
    ['Bon ditagih', '/kelola/bon', new Set(dekat.map((o) => o.id_pelanggan)).size], ['Belum dikirim / diterima', '/kelola/kiriman', perlu.length + kiriman.length + titipan.length],
  ];
  return (
    <Kerangka menu>
      <header className="hd nb">
        <div className="tt"><h1>Beranda</h1><span>Halo, Pak Sadikin · {HARI[new Date(ini).getUTCDay()]}, {tglLengkap(ini)}</span></div>
        <Link className="btn hb" href="/kelola/kasir"><Ikon n="plus" />Catat Penjualan</Link>
        <Link className="icb hide-w" href="/kelola/lainnya" prefetch={false} aria-label="Lainnya"><Ikon n="user" /></Link>
      </header>
      <div className="bd"><div className="pg narrow">
        <section className="mhead">
          <span className="lab">Uang masuk hari ini</span><p className="mbig">{rp(masuk.tunai + masuk.bon)}</p>
          <div className="msplit"><span>Tunai &amp; transfer<b>{rp(masuk.tunai)}</b></span><span>Bayar bon<b>{rp(masuk.bon)}</b></span></div>
        </section>
        <Link className="btn cpm" href="/kelola/kasir"><Ikon n="plus" />Catat Penjualan (Kasir)</Link>
        <div className="quick">
          <Link href="/kelola/barang-masuk" prefetch={false}><Ikon n="box" />Barang Masuk</Link>
          <Link href="/kelola/hitung-stok" prefetch={false}><Ikon n="check" />Hitung Stok</Link>
          <Link href="/kelola/perkiraan" prefetch={false}><Ikon n="chart" />Forecasting</Link>
        </div>
        <div className="sums">{ringkas.map(([t, ke, n]) => <Link key={t} href={ke} prefetch={false}><span>{t}</span><b>{n}</b></Link>)}</div>
        <Sub t="Perlu dikerjakan"><span className="mut">{tugas.length} tugas · paling mendesak di atas</span></Sub>
        {tugas.length ? <div className="lst">{tugas.map((x) => x[1])}</div> : <div className="empty">Semua beres hari ini.</div>}
      </div></div>
    </Kerangka>
  );
}
