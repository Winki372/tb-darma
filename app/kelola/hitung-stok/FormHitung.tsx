'use client';
import { useState } from 'react';
import { Kv, Layar } from '@/komponen/Dasar';
import CariPilih from '@/komponen/CariPilih';
import { Isian, Pilih, Ruas, Salah } from '@/komponen/Isian';
import { kabar } from '@/komponen/Kabar';
import { useKirim } from '@/komponen/useKirim';
import { num, pnum, tgl } from '@/lib/format';
import { hitungUlang } from './aksi';

export type Batch = { id_batch: string; id_produk: string; tanggal_masuk: string; sisa: number };
export type Riwayat = { id_penyesuaian: string; tanggal: string; jumlah_sistem: number; jumlah_fisik: number; alasan: string; nama: string; satuan: string };
const beda = (d: number) => (d > 0 ? '+' : '') + num(d);

export default function FormHitung({ barang, batch, awal, riwayat }: { barang: { id: string; nama: string; kategori: string; satuan: string; stok: number }[]; batch: Batch[]; awal: string; riwayat: Riwayat[] }) {
  const [id, setId] = useState(awal);
  const [hasil, setHasil] = useState('');
  const [alasan, setAlasan] = useState<'salah catat' | 'rusak' | 'hilang'>('salah catat');
  const [idBatch, setIdBatch] = useState('');
  const [catatan, setCatatan] = useState('');
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  const p = barang.find((x) => x.id === id)!;
  const isi = pnum(hasil);
  const selisih = hasil.trim() === '' || Number.isNaN(isi) ? null : +(isi - p.stok).toFixed(3);
  const pilihan = batch.filter((b) => b.id_produk === id);

  function simpan() {
    if (hasil.trim() === '') return setPesan('Isi hasil hitung.');
    if (!(isi >= 0)) return setPesan('Hasil hitung tidak boleh negatif.');
    if (selisih! > 0 && alasan !== 'salah catat') return setPesan('Barang rusak atau hilang mengurangi stok, hasil hitung harus lebih kecil dari angka aplikasi.');
    if (selisih! < 0 && alasan === 'rusak') {
      const b = pilihan.find((x) => x.id_batch === idBatch);
      if (!b) return setPesan('Pilih batch yang rusak.');
      if (-selisih! > b.sisa) return setPesan(`Batch ${tgl(b.tanggal_masuk)} hanya bersisa ${num(b.sisa)} ${p.satuan}.`);
    }
    kirim(() => hitungUlang({ id_produk: id, hasil: isi, sistem: p.stok, alasan, id_batch: alasan === 'rusak' ? idBatch : '', catatan }), {
      beres: (d) => { kabar(d ? `Stok ${p.nama} disesuaikan ${beda(d)} ${p.satuan}` : 'Stok cocok, tidak ada perubahan'); setHasil(''); setCatatan(''); setIdBatch(''); },
    });
  }
  return (
    <Layar judul="Hitung ulang stok" kembali="/kelola" kaki={<button className="btn" onClick={simpan} disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan Penyesuaian'}</button>}>
      <div className="two">
        <div className="card">
          <p className="mut">Cocokkan angka di aplikasi dengan barang asli. Selisih disimpan beserta alasannya, tidak dihapus.</p>
          <CariPilih label="Barang" isi={id} ubah={(v) => { setId(v); setIdBatch(''); setHasil(''); setPesan(''); }} opsi={barang.map((x) => ({ id: x.id, nama: x.nama, ket: x.kategori }))} />
          <div className="g2">
            <div className="box mut"><span>Menurut aplikasi</span><b className="num">{num(p.stok)} {p.satuan}</b></div>
            <div className={`box ${selisih === null ? 'mut' : selisih < 0 ? 'bad' : selisih > 0 ? 'info' : 'ok'}`}><span>Selisih</span><b className="num">{selisih === null ? '–' : `${beda(selisih)} ${p.satuan}${selisih === 0 ? ' · cocok' : ''}`}</b></div>
          </div>
          <Isian label={`Hasil hitung di toko (${p.satuan})`} inputMode="decimal" placeholder="Contoh: 4,5" value={hasil} ubah={(v) => { setHasil(v); setPesan(''); }} maxLength={12} />
        </div>
        <div className="card">
          <span className="lab">Alasan</span>
          <Ruas nama="Alasan" isi={alasan} ubah={(v) => { setAlasan(v); setPesan(''); }} opsi={[['salah catat', 'Salah catat'], ['rusak', 'Rusak'], ['hilang', 'Hilang']]} />
          {alasan === 'rusak' && (pilihan.length
            ? <Pilih label="Batch yang rusak" isi={idBatch} ubah={(v) => { setIdBatch(v); setPesan(''); }} opsi={[['', 'Pilih batch'], ...pilihan.map((b): [string, string] => [b.id_batch, `Masuk ${tgl(b.tanggal_masuk)} · sisa ${num(b.sisa)} ${p.satuan}`])]} />
            : <p className="err">Tidak ada batch dengan sisa stok.</p>)}
          <Isian label="Catatan" opsional value={catatan} ubah={setCatatan} maxLength={200} placeholder="Misalnya: ditimbang ulang" />
          <Salah p={pesan} />
          {riwayat.length > 0 && <><span className="lab">Riwayat terakhir</span>
            {riwayat.map((r) => <Kv key={r.id_penyesuaian} k={`${r.nama} · ${r.alasan} · ${tgl(r.tanggal)}`} v={`${beda(r.jumlah_fisik - r.jumlah_sistem)} ${r.satuan}`} />)}</>}
        </div>
      </div>
    </Layar>
  );
}
