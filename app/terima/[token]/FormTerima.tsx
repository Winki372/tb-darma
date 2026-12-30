'use client';
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Layar } from '@/komponen/Dasar';
import { Isian, Salah } from '@/komponen/Isian';
import { useKirim } from '@/komponen/useKirim';
import { terimaBarang } from './aksi';

/** Kotak tanda tangan. Garis disimpan sebagai titik, jadi tidak hilang saat HP diputar. */
function useTandaTangan() {
  const ref = useRef<HTMLCanvasElement>(null);
  const garis = useRef<[number, number][][]>([]);
  const aktif = useRef(false);

  function gambar(k: HTMLCanvasElement, lebar: number, tinggi: number, skala: number) {
    k.width = lebar * skala;
    k.height = tinggi * skala;
    const g = k.getContext('2d')!;
    g.scale(skala, skala);
    g.lineWidth = 2.4;
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = '#1C1917';
    for (const jalur of garis.current) {
      g.beginPath();
      jalur.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      if (jalur.length === 1) g.lineTo(jalur[0][0] + 0.1, jalur[0][1]);
      g.stroke();
    }
  }
  const lukis = () => { const k = ref.current; if (k?.clientWidth) gambar(k, k.clientWidth, k.clientHeight, window.devicePixelRatio || 1); };
  useEffect(() => { lukis(); window.addEventListener('resize', lukis); return () => window.removeEventListener('resize', lukis); });

  const titik = (e: PointerEvent): [number, number] => { const r = ref.current!.getBoundingClientRect(); return [Math.round(e.clientX - r.left), Math.round(e.clientY - r.top)]; };
  return {
    kanvas: {
      ref,
      onPointerDown: (e: PointerEvent) => { e.preventDefault(); ref.current!.setPointerCapture(e.pointerId); aktif.current = true; garis.current.push([titik(e)]); lukis(); },
      onPointerMove: (e: PointerEvent) => {
        if (!aktif.current) return;
        const jalur = garis.current[garis.current.length - 1];
        const t = titik(e);
        const g = ref.current!.getContext('2d')!; // cukup menggambar sambungan terakhir, supaya lancar di HP lama
        g.beginPath();
        g.moveTo(...jalur[jalur.length - 1]);
        g.lineTo(...t);
        g.stroke();
        jalur.push(t);
      },
      onPointerUp: () => { aktif.current = false; },
      onPointerCancel: () => { aktif.current = false; },
    },
    hapus: () => { garis.current = []; lukis(); },
    /** Gambar kecil untuk disimpan, atau kosong bila belum cukup goresan */
    hasil: () => {
      if (garis.current.reduce((a, j) => a + j.length, 0) < 8) return '';
      const k = document.createElement('canvas');
      gambar(k, ref.current!.clientWidth, ref.current!.clientHeight, Math.min(1, 380 / ref.current!.clientWidth));
      return k.toDataURL('image/png');
    },
  };
}

export default function FormTerima({ token, judul, children }: { token: string; judul: string; children: ReactNode }) {
  const [nama, setNama] = useState('');
  const ttd = useTandaTangan();
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  function simpan() {
    if (!nama.trim()) return setPesan('Nama penerima wajib diisi.');
    const gambar = ttd.hasil();
    if (!gambar) return setPesan('Minta penerima tanda tangan dulu.');
    kirim(() => terimaBarang(token, nama, gambar), { sukses: 'Tanda terima tersimpan' });
  }
  return (
    <Layar judul={judul} kaki={<button className="btn lg" onClick={simpan} disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan Tanda Terima'}</button>}>
      <div className="two">
        {children}
        <div className="card">
          <div className="ct"><b>Cocokkan barang, lalu tanda tangan</b></div>
          <Isian label="Nama penerima" value={nama} ubah={(v) => { setNama(v); setPesan(''); }} maxLength={60} placeholder="Nama orang yang menerima barang" />
          <div className="fld"><span className="lab">Tanda tangan</span>
            <div className="padw"><canvas className="pad" aria-label="Area tanda tangan" {...ttd.kanvas} /><span className="gx">×</span><span className="gl" /><span className="gt">Tanda tangan di atas garis</span></div>
            <button type="button" className="lnk" onClick={ttd.hapus}>Hapus tanda tangan</button>
          </div>
          <Salah p={pesan} />
        </div>
      </div>
    </Layar>
  );
}
