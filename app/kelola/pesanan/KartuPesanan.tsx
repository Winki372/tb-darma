import Link from 'next/link';
import { Ikon, Pil } from '@/komponen/Dasar';
import { inisial, jamWib, km, num, rp, tgl } from '@/lib/format';
import { AMBIL, BAYAR, labelSatuan, namaPembeli, statusBayar, waLink } from '@/lib/toko';
import type { Nota } from '@/lib/tipe';

/** Jumlah tiap barang yang dibutuhkan satu pesanan, dalam satuan dasar */
function kebutuhan(detail: { id_produk: string; jumlah_dasar: number }[]) {
  const n: Record<string, number> = {};
  for (const d of detail) n[d.id_produk] = (n[d.id_produk] ?? 0) + d.jumlah_dasar;
  return n;
}
const lamaJam = (jam: number) => (jam < 1 ? 'baru saja' : `${Math.floor(jam)} jam lalu`);

export default function KartuPesanan({ o, stok, toko }: { o: Nota; stok: Record<string, number>; toko: string }) {
  const tunggu = o.status === 'menunggu';
  const perlu = kebutuhan(o.detail);
  const umur = (Date.now() - Date.parse(o.tanggal)) / 36e5;
  const nama = namaPembeli(o);
  const [bayar, warna] = statusBayar(o);
  const status = tunggu
    ? umur >= 18 ? <Pil c="p-bad">Hampir batal · sisa {Math.max(0, Math.floor(24 - umur))} jam</Pil> : <Pil c="p-warn">Menunggu · {lamaJam(umur)}</Pil>
    : o.status === 'disetujui' ? <Pil c={warna}>{bayar}</Pil> : <Pil c="p-bad">{o.status === 'ditolak' ? 'Ditolak' : 'Batal'}</Pil>;

  return (
    <article className="oc">
      <Link className="luas" href={`/kelola/${tunggu ? 'pesanan' : 'nota'}/${o.id_pesanan}`} prefetch={false} aria-label={`${tunggu ? 'Periksa pesanan' : 'Lihat nota'} ${o.kode}`} />
      <div className="oh"><div><b>{o.kode}</b><span className="mut">{tgl(o.tanggal)} · {jamWib(o.tanggal)}</span></div>{status}</div>
      <div className="ob">
        <span className="av">{inisial(nama)}</span>
        <div className="l"><b>{nama}</b>{o.no_wa && <span className="mut num">{o.no_wa}</span>}</div>
        {o.no_wa && <a className="wab" href={waLink(o.no_wa, `Halo ${nama}, ini ${toko} soal pesanan ${o.kode}.`)} target="_blank" rel="noopener noreferrer" aria-label={`Chat WA ${nama}`}><Ikon n="wa" />WA</a>}
      </div>
      <div className="oi">
        {o.detail.slice(0, 3).map((d) => {
          const ada = stok[d.id_produk] ?? 0;
          const butuh = perlu[d.id_produk];
          return (
            <div className="r" key={d.id_detail}>
              <span className="n">{d.nama_produk}
                {d.catatan && <span className="xc">Catatan: {d.catatan}</span>}
                {tunggu && (butuh <= ada
                  ? <span className="sk ok">✓ Stok cukup ({num(ada)} {d.satuan_dasar})</span>
                  : <span className="sk bad">⚠ Stok gudang {num(ada)} · kurang {num(butuh - ada)} {d.satuan_dasar}</span>)}
              </span>
              <span className="q">{num(d.jumlah)} {labelSatuan(d.nama_satuan, d.isi_satuan, d.satuan_dasar)}</span>
            </div>
          );
        })}
        {o.detail.length > 3 && <div className="more">+{o.detail.length - 3} barang lainnya</div>}
      </div>
      <div className="om">
        <div><Ikon n="truck" /><span>{AMBIL[o.cara_ambil]}{o.cara_ambil !== 'dibawa' && o.alamat_kirim && ` · ${o.alamat_kirim}`}{o.jarak_km != null && <> · <b className="num">±{km(o.jarak_km)} km dari toko</b></>}</span></div>
        <div><Ikon n="wallet" /><span>{BAYAR[o.metode_bayar]}{o.proyek && ` · ${o.proyek}`}</span></div>
        {o.catatan && <div><Ikon n="pen" /><span>Catatan pembeli: {o.catatan}</span></div>}
      </div>
      <div className="of">
        <div className="l"><span>Total tagihan{o.ongkir > 0 && ` · termasuk ongkir ${rp(o.ongkir)}`}</span><b>{rp(o.tagihan)}</b></div>
        <span className={`act${tunggu ? '' : ' sec'}`}>{tunggu ? 'Periksa & Konfirmasi ›' : 'Lihat Detail / Nota ›'}</span>
      </div>
    </article>
  );
}
