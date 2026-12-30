'use client';
import { useId, useRef, useState } from 'react';
import { cocok, num } from '@/lib/format';
import { Cari } from './Isian';

const SEKALI = 30;

/** Pengganti daftar pilihan biasa untuk barang yang jumlahnya banyak: ditekan, diketik, lalu dipilih. */
export default function CariPilih({ label, isi, ubah, opsi }: { label: string; isi: string; ubah: (id: string) => void; opsi: { id: string; nama: string; ket: string }[] }) {
  const id = useId();
  const [buka, setBuka] = useState(false);
  const [q, setQ] = useState('');
  const tombol = useRef<HTMLButtonElement>(null);
  const hasil = buka ? opsi.filter((x) => cocok(`${x.nama} ${x.ket}`, q)) : [];
  const tutup = () => { setBuka(false); setQ(''); tombol.current?.focus(); };
  const pilih = (v: string) => { tutup(); if (v !== isi) ubah(v); };

  return (
    <div className="fld" onKeyDown={(e) => { if (e.key === 'Escape' && buka) tutup(); }}>
      <span className="lab" id={id}>{label}</span>
      <button type="button" ref={tombol} className="in cp" aria-expanded={buka} aria-labelledby={`${id} ${id}n`} onClick={() => (buka ? tutup() : setBuka(true))}>
        <span id={`${id}n`}>{opsi.find((x) => x.id === isi)?.nama}</span><span className="lnk" aria-hidden="true">{buka ? 'Tutup' : 'Ganti'}</span>
      </button>
      {buka && (
        <div className="cpl">
          <Cari isi={q} ubah={setQ} autoFocus placeholder="Ketik nama barang atau kategori..." aria-label="Cari pilihan barang" maxLength={60}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (hasil[0]) pilih(hasil[0].id); } }} />
          <div className="isi">
            {hasil.slice(0, SEKALI).map((x) => <button type="button" key={x.id} className={x.id === isi ? 'on' : ''} aria-pressed={x.id === isi} onClick={() => pilih(x.id)}><b>{x.nama}</b><span>{x.ket}</span></button>)}
            {hasil.length === 0 && <p className="mut">Barang tidak ditemukan.</p>}
            {hasil.length > SEKALI && <p className="mut">{num(hasil.length - SEKALI)} barang lagi. Ketik namanya untuk mempersempit.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
