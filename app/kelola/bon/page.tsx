import type { Metadata } from 'next';
import Link from 'next/link';
import { Baris, Layar, Pil } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { hariIni, inisial, rp, selisihHari, tgl } from '@/lib/format';
import { ambil, pemilik } from '@/lib/pemilik';

export const metadata: Metadata = { title: 'Bon & piutang' };

type Bon = { id_pelanggan: string; nama_pelanggan: string; proyek: string; sisa: number; jatuh_tempo: string };

// D3 · Bon dan piutang
export default async function HalamanBon({ searchParams }: { searchParams: Promise<{ urut?: string }> }) {
  const besar = (await searchParams).urut === 'besar';
  const s = await pemilik();
  const nota = await ambil<Bon[]>(s.from('nota').select('id_pelanggan,nama_pelanggan,proyek,sisa,jatuh_tempo').eq('metode_bayar', 'bon').gt('sisa', 0));

  // Digabung per pelanggan dan proyek
  const grup = new Map<string, Bon & { n: number }>();
  for (const o of nota) {
    const kunci = o.id_pelanggan + '|' + o.proyek;
    const g = grup.get(kunci);
    if (g) { g.sisa += o.sisa; g.n++; if (o.jatuh_tempo < g.jatuh_tempo) g.jatuh_tempo = o.jatuh_tempo; } else grup.set(kunci, { ...o, n: 1 });
  }
  const ini = hariIni();
  const daftar = [...grup.values()].sort((a, b) => (besar ? 0 : a.jatuh_tempo.localeCompare(b.jatuh_tempo)) || b.sisa - a.sisa);
  const lewat = daftar.filter((x) => x.jatuh_tempo < ini);
  const parah = lewat.some((x) => selisihHari(x.jatuh_tempo, ini) >= 14);

  return (
    <Kerangka menu><Layar judul="Bon & piutang">
      <section className="mhead">
        <span className="lab">Total bon belum lunas</span><p className="mbig">{rp(daftar.reduce((a, x) => a + x.sisa, 0))}</p>
        <div className="msplit"><span>Pelanggan<b>{new Set(daftar.map((x) => x.id_pelanggan)).size} · {daftar.length} proyek</b></span><span>Lewat tempo<b className={parah ? 't-bad' : lewat.length ? 't-warn' : ''}>{lewat.length} proyek</b></span></div>
      </section>
      <div className="seg">
        <Link href="/kelola/bon" replace className={besar ? '' : 'on'}>Jatuh Tempo</Link><Link href="/kelola/bon?urut=besar" replace className={besar ? 'on' : ''}>Terbesar</Link>
      </div>
      {daftar.length ? (
        <div className="lst">
          {daftar.map((x) => {
            const sisa = selisihHari(ini, x.jatuh_tempo);
            return (
              <Baris key={x.id_pelanggan + x.proyek} ke={`/kelola/bon/${x.id_pelanggan}`} depan={<span className="av">{inisial(x.nama_pelanggan)}</span>} t={x.nama_pelanggan}
                s={`${x.proyek ? 'Proyek ' + x.proyek : 'Tanpa proyek'} · ${x.n} nota`} v={rp(x.sisa)}
                vs={sisa < 0 ? <Pil c={sisa <= -14 ? 'p-bad' : 'p-warn'}>Lewat {-sisa} hari</Pil> : <Pil c={sisa <= 7 ? 'p-warn' : ''}>Tempo {tgl(x.jatuh_tempo)}</Pil>} />
            );
          })}
        </div>
      ) : <div className="empty">Semua bon sudah lunas.</div>}
    </Layar></Kerangka>
  );
}
