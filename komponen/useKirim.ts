'use client';
import { unstable_rethrow } from 'next/navigation';
import { useState, useTransition } from 'react';
import { kabar } from './Kabar';

type Balasan<T> = { ok: true; data: T } | { ok: false; pesan: string; kode?: string };

/** Menjalankan penyimpanan ke server: tombol dikunci selama proses, isian tetap ada bila gagal. */
export function useKirim() {
  const [sibuk, mulai] = useTransition();
  const [pesan, setPesan] = useState('');
  function kirim<T>(aksi: () => Promise<Balasan<T>>, opsi: { sukses?: string; beres?: (data: T) => void; gagal?: (kode?: string) => void } = {}) {
    if (sibuk) return;
    setPesan('');
    mulai(async () => {
      try {
        const r = await aksi();
        if (!r.ok) { setPesan(r.pesan); opsi.gagal?.(r.kode); return; }
        if (opsi.sukses) kabar(opsi.sukses);
        opsi.beres?.(r.data);
      } catch (e) {
        try { unstable_rethrow(e); } catch (pindah) {
          // Server berhasil menyimpan lalu mengarahkan ke halaman lain.
          if (opsi.sukses) kabar(opsi.sukses);
          throw pindah;
        }
        setPesan('Belum tersimpan, coba lagi. Periksa sambungan internet.');
      }
    });
  }
  return { sibuk, pesan, setPesan, kirim };
}
