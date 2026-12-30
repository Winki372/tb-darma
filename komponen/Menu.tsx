'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { keluar } from '@/app/kelola/masuk/aksi';

type Hitungan = { pesanan: number; kiriman: number };
type Butir = [string, string, string, keyof Hitungan | '', RegExp?];
const Ik = ({ n }: { n: string }) => <svg className="ik" aria-hidden="true"><use href={`/ikon.svg#${n}`} /></svg>;

const SAMPING: [string, Butir[]][] = [
  ['Operasional', [
    ['/kelola', 'Beranda', 'home', ''],
    ['/kelola/pesanan', 'Pesanan Website', 'order', 'pesanan', /^\/kelola\/(pesanan|nota)/],
    ['/kelola/kiriman', 'Kiriman & Surat Jalan', 'truck', 'kiriman', /^\/kelola\/(kiriman|surat-jalan)/],
  ]],
  ['Stok & Belanja', [
    ['/kelola/barang', 'Barang & Stok', 'box', '', /^\/kelola\/barang(\/|$)/],
    ['/kelola/barang-masuk', 'Catat Barang Masuk', 'box', ''],
    ['/kelola/hitung-stok', 'Hitung Ulang Stok', 'check', ''],
    ['/kelola/perkiraan', 'Forecasting', 'chart', ''],
  ]],
  ['Keuangan & Toko', [
    ['/kelola/bon', 'Bon & Piutang', 'wallet', '', /^\/kelola\/bon/],
    ['/kelola/laporan', 'Laporan', 'cash', ''],
    ['/kelola/pelanggan', 'Pelanggan', 'users', ''],
    ['/kelola/profil', 'Profil Toko', 'store', ''],
    ['/', 'Lihat Web Pembeli', 'eye', ''],
  ]],
];
// Catat penjualan paling sering dipakai, jadi letaknya di tengah dan paling besar.
const BAWAH: Butir[] = [
  ['/kelola', 'Beranda', 'home', ''], ['/kelola/pesanan', 'Pesanan', 'order', 'pesanan'], ['/kelola/kasir', 'Catat', 'plus', ''],
  ['/kelola/bon', 'Bon', 'wallet', ''], ['/kelola/lainnya', 'Lainnya', 'grid', 'kiriman', /^\/kelola\/(lainnya|kiriman)$/],
];

/** Menu kiri, hanya tampil di tablet dan laptop */
export function MenuSamping({ hitungan, toko }: { hitungan?: Hitungan; toko?: string }) {
  const jalur = usePathname();
  return (
    <nav className="snav" aria-label="Menu utama">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="brand"><img className="logo" src="/logo.svg" alt="" /><div><b>{toko ?? 'TB Darma'}</b><span>Pemilik toko · Sadikin</span></div></div>
      <Link className="btn sm my-2" href="/kelola/kasir" prefetch={false} aria-current={jalur === '/kelola/kasir' ? 'page' : undefined}><Ik n="plus" />Catat Penjualan</Link>
      {SAMPING.map(([judul, isi]) => (
        <div key={judul}><h5>{judul}</h5>
          {isi.map(([ke, t, i, h, pola]) => (
            <Link key={ke} href={ke} prefetch={false} className={`sl ${(pola ? pola.test(jalur) : jalur === ke) ? 'on' : ''}`}>
              <Ik n={i} /><span>{t}</span>{h && hitungan?.[h] ? <span className="qb cnt">{hitungan[h]}</span> : null}
            </Link>
          ))}
        </div>
      ))}
      <h5 />
      <Keluar className="sl out" />
    </nav>
  );
}

/** Menu bawah, hanya tampil di HP */
export function MenuBawah({ hitungan }: { hitungan: Hitungan }) {
  const jalur = usePathname();
  return (
    <nav className="nav" aria-label="Navigasi bawah">
      {BAWAH.map(([ke, t, i, h, pola]) => {
        const aktif = pola ? pola.test(jalur) : jalur === ke;
        const kasir = ke === '/kelola/kasir';
        return (
          <Link key={ke} href={ke} prefetch={kasir ? undefined : false} className={kasir ? 'utama' : aktif ? 'on' : ''} aria-current={aktif ? 'page' : undefined}>
            <Ik n={i} />{t}{h && hitungan[h] ? <span className="qb">{hitungan[h]}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function Keluar({ className }: { className: string }) {
  const [tanya, setTanya] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setTanya(true)}><Ik n="out" /><span>Keluar</span></button>
      {tanya && (
        <div className="modal" onClick={() => setTanya(false)}>
          <form className="sheet" role="dialog" aria-modal="true" aria-label="Keluar" action={keluar} onClick={(e) => e.stopPropagation()}>
            <h4>Keluar dari halaman kelola?</h4>
            <p className="mut">Untuk masuk lagi, isi email dan kata sandi.</p>
            <button className="btn dgf" autoFocus>Keluar</button>
            <button type="button" className="btn sec" onClick={() => setTanya(false)}>Batal</button>
          </form>
        </div>
      )}
    </>
  );
}
