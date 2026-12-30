import Link from 'next/link';
import type { ReactNode } from 'react';
import { fotoBarang } from '@/lib/toko';
import Kembali from './Kembali';

export type NamaIkon = 'home' | 'order' | 'truck' | 'wallet' | 'grid' | 'cart' | 'plus' | 'box' | 'check' | 'chart' | 'alert' | 'clock' | 'user' | 'store' | 'eye' | 'pin' | 'wa' | 'lock' | 'back' | 'sj' | 'users' | 'search' | 'copy' | 'ok' | 'down' | 'link' | 'out' | 'cash' | 'printer' | 'pen' | 'kanan';

/** Ikon diambil dari satu file /ikon.svg, jadi tidak menambah ukuran halaman. */
export const Ikon = ({ n, c = '' }: { n: NamaIkon; c?: string }) => (
  <svg className={`ik ${c}`} aria-hidden="true"><use href={`/ikon.svg#${n}`} /></svg>
);

export const Gambar = ({ p, c = 'th' }: { p: { foto_url: string; kategori: string; nama_produk: string }; c?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img className={c} src={fotoBarang(p)} alt={`Foto ${p.nama_produk}`} loading="lazy" decoding="async" />
);

export const Pil = ({ c = '', children }: { c?: string; children: ReactNode }) => <span className={`st ${c}`}>{children}</span>;

/** Isi satu layar: judul di atas, isi yang bisa digulir, dan tombol di bawah. */
export function Layar({ judul, kembali, kanan, kepala, kaki, kakiKhusus = '', sempit, children }: {
  judul?: string; kembali?: string; kanan?: ReactNode; kepala?: ReactNode; kaki?: ReactNode; kakiKhusus?: string; sempit?: boolean; children: ReactNode;
}) {
  return (
    <>
      {judul !== undefined && (
        <header className={`hd${kembali ? '' : ' nb'}`}>
          {kembali && <Kembali ke={kembali} />}
          <h1>{judul}</h1>
          {kanan}
        </header>
      )}
      {kepala}
      <div className="bd"><div className={`pg${sempit ? ' narrow' : ''}`}>{children}</div></div>
      {kaki && <div className={`ft ${kakiKhusus}`}>{kaki}</div>}
    </>
  );
}

/** Kerangka halaman pembeli dan penerima (tanpa menu pemilik). */
export const Luar = ({ children }: { children: ReactNode }) => (
  <div className="app"><main className="vp"><div className="scr">{children}</div></main></div>
);

/** Satu baris daftar. Bila "ke" diisi, baris bisa ditekan. */
export function Baris({ ke, depan, t, s, v, vs }: { ke?: string; depan?: ReactNode; t: ReactNode; s?: ReactNode; v?: ReactNode; vs?: ReactNode }) {
  const isi = (
    <>
      {depan}
      <div className="l"><div className="t">{t}</div>{s && <div className="s">{s}</div>}</div>
      {(v || vs) && <div className="r">{v && <b>{v}</b>}{vs}</div>}
      {ke && <Ikon n="kanan" c="ch" />}
    </>
  );
  return ke ? <Link className="it" href={ke} prefetch={false}>{isi}</Link> : <div className="it">{isi}</div>;
}
export const IkonBaris = ({ n }: { n: NamaIkon }) => <span className="ico"><Ikon n={n} /></span>;

/** Baris "keterangan ....... nilai" */
export const Kv = ({ k, v, tot, teks, c = '' }: { k: ReactNode; v: ReactNode; tot?: boolean; teks?: boolean; c?: string }) => (
  <div className={`kv${tot ? ' tot' : ''}`}><span>{k}</span><b className={`${teks ? 'tx ' : ''}${c}`}>{v}</b></div>
);
export const Kotak = ({ c, b, children }: { c: 'ok' | 'warn' | 'bad' | 'info' | 'mut'; b?: ReactNode; children?: ReactNode }) => (
  <div className={`box ${c}`}>{b && <b>{b}</b>}{children && <span>{children}</span>}</div>
);
export const Sub = ({ t, children }: { t: ReactNode; children?: ReactNode }) => <div className="sh"><h2>{t}</h2>{children}</div>;
export const TombolWa = ({ href, children, c = '', polos }: { href: string; children: ReactNode; c?: string; polos?: boolean }) => (
  <a className={`btn ${polos ? 'sec' : 'wa'} ${c}`} href={href} target="_blank" rel="noopener noreferrer"><Ikon n="wa" />{children}</a>
);
