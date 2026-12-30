import type { Metadata } from 'next';
import { Baris, IkonBaris, Layar, Sub, type NamaIkon } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { Keluar } from '@/komponen/Menu';
import { hitunganMenu } from '@/lib/pemilik';

export const metadata: Metadata = { title: 'Lainnya' };

const ISI: [string, [string, string, string, NamaIkon][]][] = [
  ['Kiriman', [['Kiriman & surat jalan', 'Barang yang diantar, titipan, dan tanda terima', '/kelola/kiriman', 'truck']]],
  ['Stok & belanja', [
    ['Barang dan stok', 'Satuan, barang masuk, hitung ulang', '/kelola/barang', 'box'],
    ['Forecasting', 'Perkiraan penjualan dan saran belanja', '/kelola/perkiraan', 'chart'],
  ]],
  ['Keuangan & toko', [
    ['Laporan', 'Penjualan, untung, nilai stok, terlaris', '/kelola/laporan', 'cash'],
    ['Pelanggan', 'Mandor, tukang, perorangan langganan', '/kelola/pelanggan', 'users'],
    ['Profil toko', 'Tampil di halaman depan website', '/kelola/profil', 'store'],
    ['Lihat website pembeli', 'Tampilan seperti yang dilihat pembeli', '/', 'eye'],
  ]],
];

// D6 · Lainnya
export default async function Lainnya() {
  const { kiriman } = await hitunganMenu();
  return (
    <Kerangka menu><Layar judul="Lainnya" kaki={<Keluar className="btn dg" />}>
      {ISI.map(([judul, isi]) => (
        <div className="stk" key={judul}><Sub t={judul} />
          <div className="lst">{isi.map(([t, s, ke, i]) => <Baris key={ke} ke={ke} depan={<IkonBaris n={i} />} t={t} s={s} v={ke === '/kelola/kiriman' && kiriman ? kiriman : ''} />)}</div>
        </div>
      ))}
    </Layar></Kerangka>
  );
}
