'use client';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

/** Isi keranjang disimpan di HP pembeli. Harga hanya untuk tampilan; database memeriksa ulang saat memesan. */
export type IsiKeranjang = {
  id_produk: string; id_satuan: string; nama_produk: string; kategori: string; foto_url: string; satuan_dasar: string;
  nama_satuan: string; isi: number; harga: number; jumlah: number; catatan: string;
};
type Isi = { isi: IsiKeranjang[]; siap: boolean; total: number; ganti: (isi: IsiKeranjang[]) => void; tambah: (x: IsiKeranjang) => void };

const KUNCI = 'tbdarma-keranjang';
const Konteks = createContext<Isi | null>(null);
export const useKeranjang = () => useContext(Konteks)!;

function baca(): IsiKeranjang[] {
  try {
    const a = JSON.parse(localStorage.getItem(KUNCI) ?? '[]');
    return Array.isArray(a) ? a.filter((x) => x?.id_satuan && x.jumlah > 0 && x.harga > 0) : [];
  } catch { return []; }
}

export function Keranjang({ children }: { children: ReactNode }) {
  const [isi, setIsi] = useState<IsiKeranjang[]>([]);
  const [siap, setSiap] = useState(false);
  useEffect(() => {
    // localStorage hanya ada di browser, jadi keranjang dibaca setelah halaman tampil.
    const muat = () => setIsi(baca());
    muat();
    setSiap(true);
    window.addEventListener('storage', muat);
    return () => window.removeEventListener('storage', muat);
  }, []);

  const nilai = useMemo<Isi>(() => {
    const ganti = (baru: IsiKeranjang[]) => {
      setIsi(baru);
      try { localStorage.setItem(KUNCI, JSON.stringify(baru)); } catch { /* penyimpanan penuh: tetap jalan selama halaman dibuka */ }
    };
    return {
      isi, siap, ganti,
      total: isi.reduce((a, x) => a + x.harga * x.jumlah, 0),
      tambah: (x) => {
        const i = isi.findIndex((y) => y.id_satuan === x.id_satuan && y.catatan === x.catatan);
        ganti(i < 0 ? [...isi, x] : isi.map((y, j) => (j === i ? { ...x, jumlah: +(y.jumlah + x.jumlah).toFixed(3) } : y)));
      },
    };
  }, [isi, siap]);
  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}
