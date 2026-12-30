'use client';
import { useState } from 'react';
import { Isian, Salah } from '@/komponen/Isian';
import { useKirim } from '@/komponen/useKirim';
import { kirimLinkSandi } from '../masuk/aksi';

export default function FormLupa() {
  const [email, setEmail] = useState('');
  const [terkirim, setTerkirim] = useState(false);
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  if (terkirim) {
    return <div className="box ok login"><b>Periksa email</b><span>Kalau {email} terdaftar, link atur ulang sudah dikirim. Buka link itu di HP dan browser yang sama.</span></div>;
  }
  return (
    <form className="card stk login" onSubmit={(e) => {
      e.preventDefault();
      if (!email.includes('@')) return setPesan('Isi email yang terdaftar.');
      kirim(() => kirimLinkSandi(email), { beres: () => setTerkirim(true) });
    }}>
      <p className="mut">Link untuk membuat kata sandi baru dikirim ke email pemilik.</p>
      <Isian label="Email" type="email" value={email} ubah={setEmail} autoComplete="username" />
      <Salah p={pesan} />
      <button className="btn" disabled={sibuk}>{sibuk ? 'Mengirim…' : 'Kirim Link'}</button>
    </form>
  );
}
