import type { Metadata } from 'next';
import Link from 'next/link';
import { Kotak, Kv, Layar, Pil } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { semuaBarang } from '@/lib/data';
import { BULAN, BULAN_PANJANG, hariIni, num } from '@/lib/format';
import { ambil, pemilik } from '@/lib/pemilik';
import { perkirakan } from '@/lib/perkiraan';
import Grafik from './Grafik';
import PilihBarang from './PilihBarang';

export const metadata: Metadata = { title: 'Forecasting' };

// C5 · Forecasting
export default async function HalamanPerkiraan({ searchParams }: { searchParams: Promise<{ barang?: string }> }) {
  const { barang: dipilih } = await searchParams;
  const s = await pemilik();
  const barang = await semuaBarang();
  const p = barang.find((x) => x.id_produk === dipilih) ?? barang[0];
  if (!p) return <Kerangka><Layar judul="Forecasting" kembali="/kelola"><div className="empty">Belum ada barang.</div></Layar></Kerangka>;

  const riwayat = await ambil<{ bulan: string; jumlah: number }[]>(s.rpc('penjualan_bulanan', { p_produk: p.id_produk }));
  const [tahun, bulan] = hariIni().split('-').map(Number);
  const r = perkirakan(riwayat.map((x) => x.jumlah), p.stok_jual, p.stok_minimum, new Date(tahun, bulan, 0).getDate());
  const u = p.satuan_dasar;
  const pilih = <div className="card"><PilihBarang isi={p.id_produk} opsi={barang.map((x) => ({ id: x.id_produk, nama: x.nama_produk, ket: x.kategori }))} /></div>;
  const kaki = <Link className="btn" href={`/kelola/barang-masuk?barang=${p.id_produk}`}>Catat Barang Masuk</Link>;

  if (!r.cukup) {
    return (
      <Kerangka><Layar judul="Forecasting" kembali="/kelola" kaki={kaki}>{pilih}
        <Kotak c="warn" b="Belum cukup data">Perkiraan butuh catatan penjualan minimal 3 bulan. Rata-rata sederhana saat ini: {num(r.rata)} {u} per bulan.</Kotak>
      </Layar></Kerangka>
    );
  }
  // Disimpan sekali per bulan di tabel FORECASTING; bulan yang sama tidak ditimpa.
  await s.rpc('simpan_forecasting', { p_produk: p.id_produk, p_hasil: r.hasil, p_mape: r.mape === null ? null : +r.mape.toFixed(2), p_saran: r.saran });
  const perlu = p.stok_jual <= r.titikPesan;
  return (
    <Kerangka><Layar judul="Forecasting" kembali="/kelola" kaki={kaki}>{pilih}
      <div className="two">
        <div className="card">
          <div className="ct"><div><span className="mut">Perkiraan terjual {BULAN_PANJANG[bulan - 1]}</span><div className="price">{num(r.hasil)} <small>{u}</small></div></div>
            {r.mape !== null && <Pil c="p-mut">MAPE {num(Math.round(r.mape * 10) / 10)}%</Pil>}
          </div>
          <Grafik data={[...riwayat.map((x) => ({ label: BULAN[Number(x.bulan.slice(5, 7)) - 1], nilai: x.jumlah })), { label: BULAN[bulan - 1] + ' *', nilai: r.hasil }]} />
          <p className="mut">* perkiraan. Rata-rata bergerak tertimbang 3 bulan (0,5 · 0,3 · 0,2).{r.mape === null && ' MAPE belum ditampilkan karena data kurang dari 6 bulan.'}</p>
        </div>
        <div className="stk">
          <Kotak c={perlu ? 'warn' : 'ok'} b={perlu ? `Perlu segera belanja: ${num(r.saran)} ${u}` : 'Stok masih aman'}>
            {perlu ? 'Stok bisa dijual sudah di bawah titik pesan ulang.' : `Belum perlu belanja. Saran jumlah beli bulan ini ${num(r.saran)} ${u}.`}
          </Kotak>
          <div className="card">
            <Kv k="Bisa dijual sekarang" v={`${num(p.stok_jual)} ${u}`} /><Kv k="Titik pesan ulang" v={`${num(r.titikPesan)} ${u}`} />
            <p className="mut num">{num(Math.round(r.harian * 10) / 10)} {u}/hari × 7 hari + cadangan {num(p.stok_minimum)}</p>
            <Kv tot k="Saran beli" v={`${num(r.saran)} ${u}`} />
          </div>
          <p className="mut">Hasil disimpan di tabel FORECASTING periode {BULAN_PANJANG[bulan - 1]} {tahun}.</p>
        </div>
      </div>
    </Layar></Kerangka>
  );
}
