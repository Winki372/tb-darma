import { km, num, rp, tglLengkap } from '@/lib/format';
import { AMBIL, capNota, labelSatuan, namaPembeli } from '@/lib/toko';
import type { Nota, Profil } from '@/lib/tipe';

export default function NotaKertas({ o, toko }: { o: Nota; toko: Profil }) {
  const cap = capNota(o);
  const bon = o.metode_bayar === 'bon';
  return (
    <div className={`nota n${toko.ukuran_nota}`} id="nota">
      <div className="kop"><b>{toko.nama_toko.toUpperCase()}</b><span>{toko.alamat}</span><span>WA {toko.no_wa}</span></div>
      <div className="nh"><span>NOTA</span><span>{o.kode}</span></div>
      <div className="nm">
        <span>{tglLengkap(o.tanggal)}</span><span>Pembeli: {namaPembeli(o)}{o.proyek && ` · ${o.proyek}`}</span><span>Barang: {AMBIL[o.cara_ambil]}</span>
        {o.cara_ambil !== 'dibawa' && o.alamat_kirim && <span>Alamat: {o.alamat_kirim}</span>}
      </div>
      {o.detail.map((d) => (
        <div className="ln" key={d.id_detail}>
          <div className="a"><span>{d.nama_produk}</span><span>{rp(d.harga_satuan * d.jumlah)}</span></div>
          <div className="q">{num(d.jumlah)} {labelSatuan(d.nama_satuan, d.isi_satuan, d.satuan_dasar)} × {rp(d.harga_satuan)}</div>
          {d.catatan && <div className="q">Catatan: {d.catatan}</div>}
        </div>
      ))}
      {o.ongkir > 0 && <div className="tl"><span>Ongkos kirim{o.jarak_km != null && ` ±${km(o.jarak_km)} km`}</span><span>{rp(o.ongkir)}</span></div>}
      <div className="tl big"><span>TOTAL</span><span>{rp(o.tagihan)}</span></div>
      {cap && <div className={`stamp ${cap[2]}`}>{cap[0]}{cap[1] && <small>{cap[1]}</small>}</div>}
      <div className="tl"><span>{bon ? 'Jatuh tempo' : 'Dibayar'}</span><span>{bon ? (o.jatuh_tempo ? tglLengkap(o.jatuh_tempo) : '-') : o.status === 'disetujui' && o.sisa <= 0 ? o.metode_bayar : 'belum dibayar'}</span></div>
      {bon && o.sisa > 0 && <div className="tl"><span>Sisa bon</span><span>{rp(o.sisa)}</span></div>}
      {o.catatan && <div className="q nc">Catatan: {o.catatan}</div>}
      <p className="ty">Terima kasih atas kepercayaan Anda</p>
    </div>
  );
}
