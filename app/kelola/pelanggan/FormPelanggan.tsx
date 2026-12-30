'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Isian, Pilih, Salah } from '@/komponen/Isian';
import { useKirim } from '@/komponen/useKirim';
import { PESAN_WA, waSah } from '@/lib/toko';
import type { Pelanggan } from '@/lib/tipe';
import { hapusPelanggan, simpanPelanggan } from './aksi';

const TIPE: [string, string][] = [['mandor', 'Mandor'], ['tukang', 'Tukang'], ['perorangan', 'Perorangan']];

export default function FormPelanggan({ awal }: { awal?: Pelanggan }) {
  const router = useRouter();
  const [f, setF] = useState({ nama: awal?.nama ?? '', wa: awal?.no_wa ?? '', tipe: awal?.tipe ?? 'mandor' });
  const [yakin, setYakin] = useState(false);
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  const kartu = useRef<HTMLDivElement>(null);
  useEffect(() => { if (awal) kartu.current?.scrollIntoView({ block: 'center' }); }, [awal]);
  const set = (x: Partial<typeof f>) => { setF({ ...f, ...x }); setPesan(''); };
  const selesai = () => router.replace('/kelola/pelanggan');

  function simpan() {
    if (!f.nama.trim()) return setPesan('Nama wajib diisi.');
    if (f.wa.trim() && !waSah(f.wa)) return setPesan(PESAN_WA);
    kirim(() => simpanPelanggan({ id: awal?.id_pelanggan ?? '', ...f }), {
      sukses: awal ? 'Perubahan pelanggan tersimpan' : 'Pelanggan ditambahkan',
      beres: () => (awal ? selesai() : setF({ nama: '', wa: '', tipe: f.tipe })),
    });
  }
  return (
    <div className="card" ref={kartu}>
      <div className="ct"><b>{awal ? 'Ubah pelanggan' : 'Tambah pelanggan'}</b></div>
      <Isian label="Nama" value={f.nama} ubah={(nama) => set({ nama })} maxLength={60} placeholder="Nama pelanggan" />
      <Isian label="Nomor WhatsApp" type="tel" value={f.wa} ubah={(wa) => set({ wa })} maxLength={20} placeholder="08…" />
      <Pilih label="Tipe" isi={f.tipe} ubah={(tipe) => set({ tipe: tipe as Pelanggan['tipe'] })} opsi={TIPE} />
      <Salah p={pesan} />
      <button className="btn sec" onClick={simpan} disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan Pelanggan'}</button>
      {awal && (yakin
        ? <div className="pair"><button className="btn sec sm" onClick={() => setYakin(false)}>Tidak jadi</button><button className="btn dgf sm" disabled={sibuk} onClick={() => kirim(() => hapusPelanggan(awal.id_pelanggan), { sukses: 'Pelanggan dihapus', beres: selesai })}>Ya, hapus</button></div>
        : <div className="ct"><button className="lnk" onClick={selesai}>Batal ubah</button><button className="lnk bad" onClick={() => setYakin(true)}>Hapus pelanggan</button></div>)}
    </div>
  );
}
