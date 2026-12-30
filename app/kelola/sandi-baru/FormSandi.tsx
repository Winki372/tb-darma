'use client';
import { useState } from 'react';
import { Isian, Salah } from '@/komponen/Isian';
import { useKirim } from '@/komponen/useKirim';
import { gantiSandi } from '../masuk/aksi';

export default function FormSandi() {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  return (
    <form className="card stk login" onSubmit={(e) => {
      e.preventDefault();
      if (a.length < 10) return setPesan('Kata sandi minimal 10 huruf.');
      if (a !== b) return setPesan('Kedua kata sandi belum sama.');
      kirim(() => gantiSandi(a), { sukses: 'Kata sandi baru tersimpan' });
    }}>
      <p className="mut">Minimal 10 huruf. Jangan pakai kata sandi yang sama dengan akun lain.</p>
      <Isian label="Kata sandi baru" type="password" value={a} ubah={setA} autoComplete="new-password" />
      <Isian label="Ulangi kata sandi baru" type="password" value={b} ubah={setB} autoComplete="new-password" />
      <Salah p={pesan} />
      <button className="btn lg" disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan Kata Sandi'}</button>
    </form>
  );
}
