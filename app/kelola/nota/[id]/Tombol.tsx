'use client';
import { useState } from 'react';
import { Ikon, TombolWa } from '@/komponen/Dasar';
import { cetak } from '@/komponen/cetak';
import { Isian, Ruas, Salah } from '@/komponen/Isian';
import { kabar } from '@/komponen/Kabar';
import { useKirim } from '@/komponen/useKirim';
import { rp } from '@/lib/format';
import type { Nota, Profil } from '@/lib/tipe';
import { batalkanTransaksi, konfirmasiBayar } from './aksi';

export function KonfirmasiBayar({ id, sisa, metode: awal }: { id: string; sisa: number; metode: 'tunai' | 'transfer' }) {
  const [metode, setMetode] = useState(awal);
  const [ref, setRef] = useState('');
  const { sibuk, pesan, kirim } = useKirim();
  return (
    <div className="card">
      <div className="ct"><b>Konfirmasi Pembayaran</b><span className="mut num">{rp(sisa)}</span></div>
      <p className="mut">Pesanan sudah disetujui dan stok sudah dipotong, tetapi uang belum tercatat masuk.</p>
      <span className="lab">Metode</span>
      <Ruas nama="Metode" isi={metode} ubah={setMetode} opsi={[['tunai', 'Tunai'], ['transfer', 'Transfer']]} />
      {metode === 'transfer' && <Isian label="Nomor referensi" opsional className="mono" value={ref} ubah={setRef} maxLength={60} />}
      <Salah p={pesan} />
      <button className="btn" disabled={sibuk} onClick={() => kirim(() => konfirmasiBayar(id, metode, ref), { sukses: `Pembayaran ${rp(sisa)} tercatat · nota LUNAS` })}><Ikon n="ok" />{sibuk ? 'Menyimpan…' : 'Konfirmasi Sudah Dibayar'}</button>
    </div>
  );
}

export function Batalkan({ id }: { id: string }) {
  const [buka, setBuka] = useState(false);
  const [alasan, setAlasan] = useState('');
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  if (!buka) return <button className="lnk bad justify-center" onClick={() => setBuka(true)}>Batalkan transaksi</button>;
  return (
    <div className="card">
      <Isian label="Alasan pembatalan" value={alasan} ubah={(v) => { setAlasan(v); setPesan(''); }} maxLength={200} placeholder="Misalnya: salah input jumlah" autoFocus />
      <p className="mut">Stok dikembalikan ke kiriman asalnya dan pembayaran atau bon ikut dibatalkan. Data tidak dihapus.</p>
      <Salah p={pesan} />
      <div className="pair">
        <button className="btn sec" onClick={() => { setBuka(false); setPesan(''); }}>Tidak jadi</button>
        <button className="btn dgf" disabled={sibuk} onClick={() => (alasan.trim() ? kirim(() => batalkanTransaksi(id, alasan), { sukses: 'Transaksi dibatalkan, stok dan kas dikembalikan' }) : setPesan('Alasan pembatalan wajib diisi.'))}>Batalkan</button>
      </div>
    </div>
  );
}

export function TombolNota({ o, toko, wa }: { o: Nota; toko: Profil; wa: string }) {
  async function unduh() {
    const { unduhNota } = await import('./gambarNota'); // dimuat hanya saat dipakai
    await unduhNota(o, toko);
    kabar(`Gambar nota ${toko.ukuran_nota} mm diunduh`);
  }
  return (
    <>
      <TombolWa c="lg" href={wa}>Kirim Nota WA</TombolWa>
      <div className="pair">
        <button className="btn sec" onClick={unduh}><Ikon n="down" />Unduh Gambar</button>
        <button className="btn sec" onClick={() => cetak('nota', String(toko.ukuran_nota))}><Ikon n="printer" />Cetak / PDF</button>
      </div>
    </>
  );
}
