'use client';
import { useId, type ComponentProps, type ReactNode } from 'react';

type Lab = { label: ReactNode; opsional?: boolean };
const Label = ({ id, label, opsional }: Lab & { id: string }) => <label htmlFor={id}>{label}{opsional && <span className="opt-l"> (opsional)</span>}</label>;

export function Isian({ label, opsional, ubah, className = '', ...p }: Lab & { ubah: (v: string) => void } & ComponentProps<'input'>) {
  const id = useId();
  return <div className="fld"><Label id={id} label={label} opsional={opsional} /><input id={id} className={`in ${className}`} {...p} onChange={(e) => ubah(e.target.value)} /></div>;
}
export function Paragraf({ label, opsional, ubah, ...p }: Lab & { ubah: (v: string) => void } & ComponentProps<'textarea'>) {
  const id = useId();
  return <div className="fld"><Label id={id} label={label} opsional={opsional} /><textarea id={id} className="in" rows={2} {...p} onChange={(e) => ubah(e.target.value)} /></div>;
}
export function Pilih({ label, isi, ubah, opsi }: { label: ReactNode; isi: string; ubah: (v: string) => void; opsi: [string, string][] }) {
  const id = useId();
  return (
    <div className="fld"><label htmlFor={id}>{label}</label>
      <select id={id} className="in" value={isi} onChange={(e) => ubah(e.target.value)}>{opsi.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
    </div>
  );
}
/** Tombol pilihan sejajar */
export function Ruas<T extends string>({ isi, ubah, opsi, nama }: { isi: T; ubah: (v: T) => void; opsi: [T, ReactNode, (number | null)?][]; nama: string }) {
  return (
    <div className="seg" role="group" aria-label={nama}>
      {opsi.map(([v, t, n]) => <button type="button" key={v} className={v === isi ? 'on' : ''} aria-pressed={v === isi} onClick={() => ubah(v)}>{t}{n ? <span className="c">{n}</span> : null}</button>)}
    </div>
  );
}
/** Pilihan bertumpuk dengan keterangan */
export function Opsi<T extends string>({ isi, ubah, opsi, nama }: { isi: T; ubah: (v: T) => void; opsi: [T, string, string][]; nama: string }) {
  return (
    <div className="opts" role="radiogroup" aria-label={nama}>
      {opsi.map(([v, b, s]) => (
        <button type="button" key={v} className={`opt ${v === isi ? 'on' : ''}`} role="radio" aria-checked={v === isi} onClick={() => ubah(v)}>
          <span className="dot" /><span className="l"><b>{b}</b><span>{s}</span></span>
        </button>
      ))}
    </div>
  );
}
export const Cari = ({ isi, ubah, ...p }: { isi: string; ubah: (v: string) => void } & ComponentProps<'input'>) => (
  <div className="search">
    <svg className="ik" aria-hidden="true"><use href="/ikon.svg#search" /></svg>
    <input className="in" type="search" enterKeyHint="search" autoComplete="off" value={isi} {...p} onChange={(e) => ubah(e.target.value)} />
  </div>
);
export const Salah = ({ p }: { p: string }) => (p ? <p className="err" role="alert">{p}</p> : null);
export const Tambah = ({ kecil, isi, kurang, tambah, children }: { kecil?: boolean; isi?: ReactNode; kurang: () => void; tambah: () => void; children?: ReactNode }) => (
  <div className={`step${kecil ? ' sm' : ''}`}>
    <button type="button" onClick={kurang} aria-label="Kurangi">−</button>
    {children ?? <b>{isi}</b>}
    <button type="button" onClick={tambah} aria-label="Tambah">+</button>
  </div>
);
