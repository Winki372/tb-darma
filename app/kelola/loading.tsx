'use client';
import { usePathname } from 'next/navigation';
import { MenuSamping } from '@/komponen/Menu';

/** Tampilan sementara selama data diambil. */
export default function Memuat() {
  if (/masuk|sandi/.test(usePathname().replace('barang-masuk', ''))) return null;
  return (
    <div className="app"><MenuSamping />
      <main className="vp"><div className="scr" aria-busy="true"><header className="hd nb"><h1>Memuat…</h1></header>
        <div className="bd"><div className="pg">{[60, 90, 75].map((w) => <div className="card" key={w}><div className="tl-muat" style={{ width: w + '%' }} /><div className="tl-muat" style={{ width: w / 2 + '%' }} /></div>)}</div></div>
      </div></main>
    </div>
  );
}
