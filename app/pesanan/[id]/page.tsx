import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Ikon, Kv, Layar, Luar, Pil, TombolWa } from '@/komponen/Dasar';
import KosongkanKeranjang from './KosongkanKeranjang';
import Link from 'next/link';
import { profil } from '@/lib/data';
import { dbPembeli } from '@/lib/db';
import { jamWib, km, num, rp } from '@/lib/format';
import { ambil } from '@/lib/pemilik';
import { AMBIL, BAYAR, labelSatuan, linkPeta, waLink } from '@/lib/toko';

export const metadata: Metadata = { title: 'Pesanan dibuat' };

type Pesanan = {
  kode: string; status: string; nama: string; tanggal: string; metode_bayar: keyof typeof BAYAR; cara_ambil: keyof typeof AMBIL; alamat_kirim: string;
  patokan: string; lat: number | null; lng: number | null; jarak_km: number | null; ongkir: number; wa_penerima: string; catatan: string; total: number;
  barang: { nama: string; satuan_dasar: string; nama_satuan: string; isi_satuan: number; jumlah: number; harga_satuan: number; catatan: string }[];
};

function teksWa(o: Pesanan, toko: string) {
  const b = [`Halo ${toko}, saya mau pesan (kode ${o.kode}):`];
  o.barang.forEach((x, i) => {
    b.push(`${i + 1}. ${x.nama}, ${num(x.jumlah)} ${labelSatuan(x.nama_satuan, x.isi_satuan, x.satuan_dasar)} = ${rp(x.harga_satuan * x.jumlah)}`);
    if (x.catatan) b.push(`   Catatan: ${x.catatan}`);
  });
  b.push('', `Total barang: ${rp(o.total)}`, `Pengiriman: ${AMBIL[o.cara_ambil]}`);
  if (o.cara_ambil !== 'dibawa') {
    b.push(`Alamat: ${o.alamat_kirim}`);
    if (o.patokan) b.push(`Patokan: ${o.patokan}`);
    if (o.jarak_km != null) b.push(`Jarak: ±${km(o.jarak_km)} km dari ${toko}`);
    if (o.lat != null && o.lng != null) b.push(`Lokasi peta: ${linkPeta(o.lat, o.lng)}`);
  }
  b.push(`Ongkos kirim: ${rp(o.ongkir)}`, `Pembayaran: ${BAYAR[o.metode_bayar]}`);
  if (o.catatan) b.push(`Catatan pesanan: ${o.catatan}`);
  b.push(`TOTAL BAYAR: ${rp(o.total + o.ongkir)}`, '', `Nama: ${o.nama}`);
  if (o.wa_penerima) b.push(`WA Penerima: ${o.wa_penerima}`);
  b.push('Mohon dikonfirmasi. Terima kasih.');
  return b.join('\n');
}

// A5 · Pesanan dibuat
export default async function PesananDibuat({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [o, toko] = await Promise.all([ambil<Pesanan | null>(dbPembeli().rpc('lihat_pesanan', { p_id: id })), profil()]);
  if (!o) notFound();
  const teks = teksWa(o, toko.nama_toko);
  const [status, warna] = o.status === 'menunggu' ? ['Menunggu konfirmasi toko', 'p-warn'] : o.status === 'disetujui' ? ['Disetujui', 'p-ok'] : ['Batal', 'p-bad'];
  return (
    <Luar>
      <KosongkanKeranjang id={id} />
      <Layar judul="Pesanan dibuat" kaki={<><TombolWa c="lg" href={waLink(toko.no_wa, teks)}>Buka WhatsApp</TombolWa><Link className="btn sec" href="/">Kembali ke Toko</Link></>}>
        <div className="two">
          <div className="stk">
            <div className="card ctr"><div className="okc"><Ikon n="ok" /></div><p className="mut">Kode pesanan</p><h2 className="h2 num">{o.kode}</h2><div><Pil c={warna}>{status}</Pil></div></div>
            <div className="card">
              <div className="ct"><b>Kirim pesanan lewat WhatsApp</b></div>
              <ol className="steps">
                <li>Tekan tombol hijau <b>“Buka WhatsApp”</b> di bawah.</li>
                <li>Kirim pesan pesanan yang sudah terisi otomatis tanpa mengubah kode pesanan.</li>
                <li>Tunggu balasan konfirmasi dari {toko.nama_toko} (pesanan otomatis batal jika tidak dikonfirmasi dalam 24 jam).</li>
              </ol>
            </div>
            <div className="card">
              <Kv k="Total barang" v={rp(o.total)} />
              <Kv k={`Ongkos kirim${o.jarak_km != null ? ` · ±${km(o.jarak_km)} km` : ''}`} v={rp(o.ongkir)} />
              <Kv tot k="Total bayar" v={rp(o.total + o.ongkir)} />
            </div>
          </div>
          <div className="chatbg"><div className="bubble">{teks}<div className="meta">{jamWib(o.tanggal)} ✓</div></div></div>
        </div>
      </Layar>
    </Luar>
  );
}
