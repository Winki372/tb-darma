'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

declare global { interface Window { __pindah?: boolean } }

/** Menampilkan pesan singkat di bawah layar, misalnya kabar('Pelanggan ditambahkan'). */
export const kabar = (pesan: string) => window.dispatchEvent(new CustomEvent('kabar', { detail: pesan }));

export default function Kabar() {
  const [pesan, setPesan] = useState('');
  const jalur = usePathname();
  const awal = useRef(jalur);
  useEffect(() => { if (jalur !== awal.current) window.__pindah = true; }, [jalur]);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const tampil = (e: Event) => {
      setPesan((e as CustomEvent<string>).detail);
      clearTimeout(t);
      t = setTimeout(() => setPesan(''), 3200);
    };
    window.addEventListener('kabar', tampil);
    return () => { window.removeEventListener('kabar', tampil); clearTimeout(t); };
  }, []);
  return <div aria-live="polite">{pesan && <div className="toast" role="status">{pesan}</div>}</div>;
}
