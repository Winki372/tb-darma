import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Baris, Layar, Pil, Sub, TombolWa } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { profil } from '@/lib/data';
import { hariIni, rp, selisihHari, tgl } from '@/lib/format';
import { ambil, pemilik } from '@/lib/pemilik';
import { AMBIL, BAYAR, waLink } from '@/lib/toko';
import type { Nota, Pelanggan } from '@/lib/tipe';
import FormBayar from './FormBayar';

export const metadata: Metadata = { title: 'Detail bon' };

type Bayar = { id_bayar: string; tanggal: string; jumlah: number; metode: string; no_referensi: string; id_pesanan: string };

// D4 · Detail bon satu pelanggan
export default async function DetailBon({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ nota?: string }> }) {
  const { id } = await params;
  const { nota: dipilih } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const s = await pemilik();
  const [c, semua, toko] = await Promise.all([
    ambil<Pelanggan | null>(s.from('pelanggan').select('*').eq('id_pelanggan', id).maybeSingle()),
    ambil<Nota[]>(s.from('nota').select('*').eq('id_pelanggan', id).order('tanggal', { ascending: false }).limit(300)),
    profil(),
  ]);
  if (!c) notFound();
  const bon = semua.filter((o) => o.metode_bayar === 'bon' && o.status === 'disetujui').reverse(); // paling lama dulu
  const lain = semua.filter((o) => o.metode_bayar !== 'bon' || o.status !== 'disetujui').slice(0, 30);
  const belum = bon.filter((o) => o.sisa > 0);
  const lunas = bon.filter((o) => o.sisa <= 0);
  const kode = new Map(bon.map((o) => [o.id_pesanan, o.kode]));
  const bayar = bon.length ? await ambil<Bayar[]>(s.from('pembayaran').select('*').in('id_pesanan', bon.slice(-100).map((o) => o.id_pesanan)).order('dibuat', { ascending: false }).limit(50)) : [];
  const jumlah = (k: 'tagihan' | 'dibayar' | 'sisa') => bon.reduce((a, o) => a + o[k], 0);
  const ini = hariIni();

  const baris = (o: Nota) => {
    const lewat = o.sisa > 0 && o.jatuh_tempo! < ini;
    return (
      <Baris key={o.id_pesanan} ke={`/kelola/nota/${o.id_pesanan}`} t={<span className="num">{o.kode}</span>} s={`${tgl(o.tanggal)}${o.proyek ? ' · ' + o.proyek : ''} · total ${rp(o.tagihan)}`}
        v={rp(o.sisa || o.tagihan)} vs={o.sisa ? <Pil c={lewat && selisihHari(o.jatuh_tempo!, ini) >= 14 ? 'p-bad' : 'p-warn'}>{lewat ? 'Lewat tempo' : 'Tempo'} {tgl(o.jatuh_tempo!)}</Pil> : <Pil c="p-ok">Lunas</Pil>} />
    );
  };
  const tagih = [`Halo ${c.nama}, berikut rincian bon di ${toko.nama_toko}:`, ...belum.map((o) => `${o.kode}${o.proyek ? ` (${o.proyek})` : ''}: sisa ${rp(o.sisa)}`), `Total sisa ${rp(jumlah('sisa'))}. Terima kasih.`].join('\n');

  const riwayat = (
    <div className="stk">
      <Sub t="Belum lunas" />
      {belum.length ? <div className="lst">{belum.map(baris)}</div> : <div className="empty">Tidak ada.</div>}
      {lunas.length > 0 && <><Sub t="Sudah lunas" /><div className="lst">{lunas.slice(-30).map(baris)}</div></>}
      {lain.length > 0 && (
        <><Sub t="Riwayat belanja lain" />
          <div className="lst">{lain.map((o) => (
            <Baris key={o.id_pesanan} ke={`/kelola/${o.status === 'menunggu' ? 'pesanan' : 'nota'}/${o.id_pesanan}`} t={<span className="num">{o.kode}</span>} s={`${tgl(o.tanggal)} · ${BAYAR[o.metode_bayar]} · ${AMBIL[o.cara_ambil]}`} v={rp(o.tagihan)}
              vs={o.status === 'disetujui' ? <Pil c="p-ok">Selesai</Pil> : o.status === 'menunggu' ? <Pil c="p-warn">Menunggu</Pil> : <Pil c="p-bad">Batal</Pil>} />
          ))}</div></>
      )}
      {bayar.length > 0 && (
        <><Sub t="Riwayat bayar" />
          <div className="card">{bayar.map((b) => (
            <div className="kv" key={b.id_bayar}><span>{tgl(b.tanggal)} · {b.metode} · <span className="num">{kode.get(b.id_pesanan)}</span>{b.no_referensi && ` · ref. ${b.no_referensi}`}</span><b>{rp(b.jumlah)}</b></div>
          ))}</div></>
      )}
    </div>
  );

  return (
    <Kerangka>
      <FormBayar key={dipilih ?? ''} nama={c.nama} idPelanggan={id} sisa={jumlah('sisa')} pilihan={belum.some((o) => o.id_pesanan === dipilih) ? dipilih! : ''}
        nota={belum.map((o) => ({ id: o.id_pesanan, kode: o.kode, proyek: o.proyek, sisa: o.sisa }))}
        tagih={c.no_wa && <TombolWa href={waLink(c.no_wa, tagih)}>Tagih lewat WA</TombolWa>}
        ringkasan={<div className="k3 s"><div><span>Total nota</span><b>{rp(jumlah('tagihan'))}</b></div><div><span>Dibayar</span><b className="t-ok">{rp(jumlah('dibayar'))}</b></div><div><span>Sisa</span><b className="t-bad">{rp(jumlah('sisa'))}</b></div></div>}
        riwayat={riwayat} />
    </Kerangka>
  );
}
