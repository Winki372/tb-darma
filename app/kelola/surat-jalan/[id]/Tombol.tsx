'use client';
import { useState } from 'react';
import { Ikon } from '@/komponen/Dasar';
import { cetak } from '@/komponen/cetak';
import { Isian, Salah } from '@/komponen/Isian';
import { kabar } from '@/komponen/Kabar';
import { useKirim } from '@/komponen/useKirim';
import { batalkanSuratJalan, terimaDiKertas } from './aksi';

export const CetakSuratJalan = () => <button className="btn sec" onClick={() => cetak('sjdoc')}><Ikon n="printer" />Cetak / PDF</button>;

export function SalinLink({ link }: { link: string }) {
  return (
    <button className="btn sec sm" onClick={async () => {
      try { await navigator.clipboard.writeText(link); kabar('Link disalin'); } catch { kabar('Belum bisa menyalin. Tekan lama pada link di atas.'); }
    }}><Ikon n="copy" />Salin</button>
  );
}

export function UbahStatus({ id, titipan }: { id: string; titipan: boolean }) {
  const [mode, setMode] = useState<'' | 'kertas' | 'batal'>('');
  const [isi, setIsi] = useState('');
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  const ganti = (m: typeof mode) => { setMode(m); setIsi(''); setPesan(''); };
  if (!mode) {
    return <div className="card flex flex-col items-start"><button className="lnk" onClick={() => ganti('kertas')}>Penerima tanda tangan di kertas?</button><button className="lnk bad" onClick={() => ganti('batal')}>Batalkan surat jalan</button></div>;
  }
  const kertas = mode === 'kertas';
  const simpan = () => {
    if (!isi.trim()) return setPesan(kertas ? 'Nama penerima wajib diisi.' : 'Catatan pembatalan wajib diisi.');
    if (kertas) kirim(() => terimaDiKertas(id, isi), { sukses: 'Surat jalan ditandai diterima' });
    else kirim(() => batalkanSuratJalan(id, isi), { sukses: titipan ? 'Surat jalan dibatalkan, sisa titipan kembali' : 'Surat jalan dibatalkan' });
  };
  return (
    <div className="card">
      <Isian label={kertas ? 'Nama penerima (tanda tangan di kertas)' : 'Catatan pembatalan'} value={isi} ubah={(v) => { setIsi(v); setPesan(''); }} maxLength={kertas ? 60 : 200}
        placeholder={kertas ? 'Nama orang yang menerima' : 'Misalnya: salah input jumlah'} autoFocus />
      {!kertas && <p className="mut">{titipan ? 'Jumlah di surat jalan ini kembali menjadi sisa titipan.' : 'Pesanan kembali ke daftar "Perlu dibuat surat jalan".'}</p>}
      <Salah p={pesan} />
      <div className="pair"><button className="btn sec" onClick={() => ganti('')}>{kertas ? 'Batal' : 'Tidak jadi'}</button><button className={`btn ${kertas ? '' : 'dgf'}`} onClick={simpan} disabled={sibuk}>{kertas ? 'Tandai Diterima' : 'Batalkan'}</button></div>
    </div>
  );
}
