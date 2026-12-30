import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Baris, Ikon, IkonBaris, Kotak, Layar } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { profil, satuNota } from '@/lib/data';
import { num, rp, tgl } from '@/lib/format';
import { ambil, pemilik } from '@/lib/pemilik';
import { belumBayar, namaPembeli, teksNota, waLink } from '@/lib/toko';
import type { Nota } from '@/lib/tipe';
import { Batalkan, KonfirmasiBayar, TombolNota } from './Tombol';
import NotaKertas from './NotaKertas';

export const metadata: Metadata = { title: 'Nota' };

/** "Yang otomatis berubah": stok, kas, bon, titipan. Tampil sekali setelah menyimpan. */
function Otomatis({ o, sisaBon }: { o: Nota; sisaBon: number }) {
  return (
    <div className="card auto">
      <div className="ct"><b>Yang otomatis berubah</b></div>
      {o.detail.flatMap((d) => [
        ...d.batch_terpakai.map((b) => <Baris key={d.id_detail + b.id_batch} depan={<IkonBaris n="ok" />} t={`Stok ${d.nama_produk} −${num(b.jumlah)} ${d.satuan_dasar}`} s={`Diambil dari kiriman ${tgl(b.tanggal)} (FIFO)`} />),
        d.jumlah_kurang > 0 && <Baris key={d.id_detail} ke={`/kelola/barang-masuk?barang=${d.id_produk}`} depan={<IkonBaris n="alert" />} t={`${d.nama_produk}: kurang ${num(d.jumlah_kurang)} ${d.satuan_dasar}`} s="Stok gudang tidak cukup · ambil dari rekanan/pemasok, lalu catat di Barang Masuk" />,
      ])}
      {o.metode_bayar === 'bon' ? <Baris depan={<IkonBaris n="ok" />} t={`Bon ${o.nama_pelanggan} +${rp(o.tagihan)}`} s={`Sisa bon pelanggan kini ${rp(sisaBon)}`} />
        : o.sisa <= 0 ? <Baris depan={<IkonBaris n="ok" />} t={`Uang masuk +${rp(o.tagihan)}`} s="Tercatat sebagai pembayaran hari ini" />
          : <Baris depan={<IkonBaris n="clock" />} t={`Menunggu pembayaran ${rp(o.sisa)}`} s="Belum masuk kas hari ini · konfirmasi di sini setelah uang diterima" />}
      {o.cara_ambil === 'titip' && <Baris depan={<IkonBaris n="ok" />} t="Titipan baru" s="Muncul di Kiriman untuk dikirim bertahap" />}
      {o.cara_ambil === 'diantar' && <Baris depan={<IkonBaris n="ok" />} t="Perlu surat jalan" s="Buat sebelum barang diantar" />}
    </div>
  );
}

// B5 · Transaksi tersimpan / nota
export default async function HalamanNota({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ baru?: string }> }) {
  const { id } = await params;
  const s = await pemilik();
  const [o, toko] = await Promise.all([satuNota(id), profil()]);
  if (!o) notFound();
  const sah = o.status === 'disetujui';
  const baru = sah && (await searchParams).baru === '1';
  const [sj, bon] = await Promise.all([
    sah && o.cara_ambil === 'diantar' ? ambil<{ id_sj: string }[]>(s.from('surat_jalan').select('id_sj').eq('id_pesanan', id).neq('status', 'batal').limit(1)) : [],
    baru && o.metode_bayar === 'bon' ? ambil<{ sisa: number }[]>(s.from('nota').select('sisa').eq('id_pelanggan', o.id_pelanggan).eq('metode_bayar', 'bon').gt('sisa', 0)) : [],
  ]);
  const teks = teksNota(o, toko);
  const wa = o.no_wa ? waLink(o.no_wa, teks) : `https://wa.me/?text=${encodeURIComponent(teks)}`;

  return (
    <Kerangka>
      <Layar judul={baru ? 'Transaksi tersimpan' : `Nota ${o.kode}`} kembali={baru ? undefined : '/kelola/pesanan'} kanan={baru && <Link className="lnk" href="/kelola">Selesai</Link>}
        kaki={sah ? <TombolNota o={o} toko={toko} wa={wa} /> : <Link className="btn sec" href="/kelola/pesanan">Kembali ke pesanan</Link>}>
        <div className="two">
          <div className="stk">
            {baru && <p className="st p-ok whitespace-normal!">{belumBayar(o) ? 'Tersimpan · stok sudah diperbarui, pembayaran belum dicatat' : 'Tersimpan · stok, kas, dan bon sudah diperbarui'}</p>}
            <NotaKertas o={o} toko={toko} />
          </div>
          <div className="stk">
            {belumBayar(o) && <KonfirmasiBayar id={id} sisa={o.sisa} metode={o.metode_bayar === 'transfer' ? 'transfer' : 'tunai'} />}
            {sah && o.metode_bayar === 'bon' && (o.sisa > 0
              ? <><Kotak c="warn" b={`Sisa bon ${rp(o.sisa)}`}>Dibayar {rp(o.dibayar)} dari {rp(o.tagihan)} · jatuh tempo {tgl(o.jatuh_tempo!)}</Kotak>
                <Link className="btn sec" href={`/kelola/bon/${o.id_pelanggan}?nota=${id}`}><Ikon n="wallet" />Catat Pembayaran Bon</Link></>
              : <Kotak c="ok" b="Bon nota ini sudah lunas">Total dibayar {rp(o.dibayar)}</Kotak>)}
            {o.perlu_surat_jalan && <><Kotak c="info" b="Pesanan diantar">Buat surat jalan sebelum barang berangkat.</Kotak>
              <Link className="btn sec" href={`/kelola/kiriman/buat?pesanan=${id}`}><Ikon n="sj" />Buat Surat Jalan</Link></>}
            {sj[0] && <Link className="btn sec" href={`/kelola/surat-jalan/${sj[0].id_sj}`}><Ikon n="sj" />Lihat surat jalan</Link>}
            {baru && <Otomatis o={o} sisaBon={bon.reduce((a, x) => a + x.sisa, 0)} />}
            {sah ? <Batalkan id={id} /> : <Kotak c={o.status === 'menunggu' ? 'mut' : 'bad'} b={o.status === 'ditolak' ? 'Ditolak' : o.status === 'menunggu' ? 'Menunggu' : 'Batal'}>{o.status === 'menunggu' ? 'Pesanan belum dikonfirmasi.' : `Alasan: ${o.alasan_batal || '-'}`}</Kotak>}
            {o.status === 'batal' && <p className="mut">Pembeli pada nota: {namaPembeli(o)}. Data tetap tersimpan sebagai riwayat.</p>}
          </div>
        </div>
      </Layar>
    </Kerangka>
  );
}
