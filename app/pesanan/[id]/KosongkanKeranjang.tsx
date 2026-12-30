'use client';
import { useEffect, useRef } from 'react';
import { useKeranjang } from '@/komponen/Keranjang';

/** Keranjang dikosongkan sekali, setelah pesanan benar-benar tersimpan. */
export default function KosongkanKeranjang({ id }: { id: string }) {
  const { siap, ganti } = useKeranjang();
  const sudah = useRef(false);
  useEffect(() => {
    if (!siap || sudah.current) return;
    sudah.current = true;
    try {
      if (localStorage.getItem('tbdarma-pesanan') === id) return; // halaman dibuka ulang
      localStorage.setItem('tbdarma-pesanan', id);
    } catch { /* tidak masalah */ }
    ganti([]);
  }, [siap, id, ganti]);
  return null;
}
