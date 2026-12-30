'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Isian, Salah } from '@/komponen/Isian';
import { useKirim } from '@/komponen/useKirim';
import { masuk } from './aksi';

export default function FormMasuk() {
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  return (
    <form className="card stk login" onSubmit={(e) => {
      e.preventDefault();
      if (!email.includes('@') || !sandi) return setPesan('Isi email dan kata sandi.');
      kirim(() => masuk(email, sandi));
    }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="lgp" src="/logo-panjang.svg" alt="TB Darma" />
      <h2 className="h2">Masuk pemilik toko</h2>
      <p className="mut">Khusus pemilik toko. Data stok, bon, dan harga beli tidak terlihat oleh pembeli.</p>
      <Isian label="Email" type="email" value={email} ubah={setEmail} autoComplete="username" />
      <Isian label="Kata sandi" type="password" value={sandi} ubah={setSandi} autoComplete="current-password" />
      <Salah p={pesan} />
      <button className="btn lg" disabled={sibuk}>{sibuk ? 'Memeriksa…' : 'Masuk'}</button>
      <Link className="btn sec" href="/">← Kembali ke website pembeli</Link>
      <Link className="lnk" href="/kelola/lupa-sandi">Lupa kata sandi? Atur ulang lewat email</Link>
    </form>
  );
}
