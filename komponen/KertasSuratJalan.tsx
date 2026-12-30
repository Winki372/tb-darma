import { jamWib, num, tgl, tglLengkap } from '@/lib/format';
import { labelSatuan } from '@/lib/toko';
import type { Profil, SuratJalan } from '@/lib/tipe';
import { Pil } from './Dasar';

/** Isi surat jalan. Dipakai di halaman pemilik (D9) dan halaman penerima (E1). */
export default function KertasSuratJalan({ z, toko }: { z: SuratJalan; toko: Profil }) {
  const [status, warna] = z.status === 'diterima' ? ['Diterima', 'p-ok'] : z.status === 'batal' ? ['Dibatalkan', 'p-bad'] : ['Dalam pengiriman', 'p-info'];
  return (
    <div className="sjdoc" id="sjdoc">
      <div className="kop">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo" src="/logo.svg" alt="" /><div className="l"><b>{toko.nama_toko}</b><span>{toko.alamat} · WA {toko.no_wa}</span></div>
      </div>
      <div className="ttl"><b>SURAT JALAN</b><Pil c={warna}>{status}</Pil></div>
      <div className="sjm">
        <div><span>Nomor</span><b className="num">{z.no_sj}</b></div><div><span>Tanggal</span><b>{tglLengkap(z.tanggal_kirim)}</b></div>
        <div><span>Kepada</span><b>{z.pelanggan}</b></div><div><span>Pesanan</span><b className="num">{z.kode}</b></div>
        <div className="full"><span>Alamat</span><b>{z.alamat}</b></div>
        {z.wa_penerima && <div className="full"><span>WA Penerima</span><b className="num">{z.wa_penerima}</b></div>}
        <div className="full"><span>Sopir</span><b>{z.sopir}</b></div>
      </div>
      <table className="sjtab">
        <thead><tr><th>Barang</th><th>Jumlah</th></tr></thead>
        <tbody>
          {z.barang.map((b, i) => (
            <tr key={i}>
              <td>{b.nama}{z.cara_ambil === 'titip' && z.status !== 'batal' && <small>sisa titipan {num(b.sisa)} {b.satuan_dasar}</small>}</td>
              <td>{b.isi_satuan === 1 || b.dikirim !== b.jumlah_dasar ? `${num(b.dikirim)} ${b.satuan_dasar}` : `${num(b.jumlah)} ${labelSatuan(b.nama_satuan, b.isi_satuan, b.satuan_dasar)}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="sjsign">
        <span>Tanda terima</span>
        {z.status === 'diterima' && <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {z.ttd_penerima ? <img src={z.ttd_penerima} alt={`Tanda tangan ${z.nama_penerima}`} /> : <div className="nosig">Ditandatangani di kertas</div>}
          <b>{z.nama_penerima}</b><small>Diterima {tgl(z.waktu_terima!)}, {jamWib(z.waktu_terima!)}</small>
        </>}
        {z.status === 'batal' && <div className="nosig">Dibatalkan: {z.alasan_batal}</div>}
        {z.status === 'dikirim' && <div className="nosig">Belum ditandatangani</div>}
      </div>
    </div>
  );
}
