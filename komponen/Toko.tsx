'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { cocok, kapital, num, rp } from '@/lib/format';
import { fotoBarang, jamBuka, jamLengkap, teksOngkir, waLink } from '@/lib/toko';
import type { BarangWeb, Profil } from '@/lib/tipe';
import { Ikon } from './Dasar';
import { Cari } from './Isian';
import { kabar } from './Kabar';
import Kembali from './Kembali';
import { useKeranjang } from './Keranjang';

const SEKALI_TAMPIL = 24;

/** A1 dan A2 memakai komponen yang sama, jadi mencari dari halaman depan tidak memuat ulang halaman. */
export default function Toko({ profil, barang, status, cariAwal, kategoriAwal }: {
  profil: Profil; barang: BarangWeb[]; status: [string, string]; cariAwal: string; kategoriAwal: string;
}) {
  const depan = usePathname() === '/';
  const [q, setQ] = useState(cariAwal);
  const [kat, setKat] = useState(kategoriAwal);
  const [batas, setBatas] = useState(SEKALI_TAMPIL);
  const { isi, total } = useKeranjang();
  const kotak = useRef<HTMLDivElement>(null);
  const cari = useDeferredValue(q);

  // Kembali ke halaman depan mengosongkan pencarian.
  useEffect(() => { if (depan) setQ(''); }, [depan]);

  function ketik(v: string) {
    setQ(v);
    setBatas(SEKALI_TAMPIL);
    if (!depan || !v.trim()) return;
    window.history.pushState(null, '', '/katalog');
    window.__pindah = true;
    requestAnimationFrame(() => {
      const el = kotak.current?.querySelector('input');
      el?.focus();
      el?.setSelectionRange(v.length, v.length);
    });
  }

  const semuaKat = ['Semua', ...[...new Set(barang.map((p) => p.kategori))].sort()];
  const daftar = barang.filter((p) => (kat === 'Semua' || p.kategori === kat) && cocok(p.nama_produk, cari));
  const tombolKeranjang = (
    <Link className="icb" href="/keranjang" prefetch={false} aria-label="Keranjang"><Ikon n="cart" />{isi.length > 0 && <span className="qb">{isi.length}</span>}</Link>
  );

  return (
    <>
      {!depan && <header className="hd"><Kembali ke="/" /><h1>Katalog</h1>{tombolKeranjang}</header>}
      <div className="shead" ref={kotak}>
        {depan && (
          <>
            <div className="r1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="logo" src="/logo.svg" alt="" />
              <div className="nm"><b>{profil.nama_toko}</b><span><i className={status[1]}>● {status[0]}</i> · {jamBuka(profil)}</span></div>
              {tombolKeranjang}
            </div>
            {profil.deskripsi && <p className="ket">{profil.deskripsi}</p>}
          </>
        )}
        <Cari isi={q} ubah={ketik} placeholder="Cari semen, paku, cat, keramik..." aria-label="Cari barang" maxLength={60} />
        <div className="ktabs" role="group" aria-label="Kategori">
          {semuaKat.map((k) => <button key={k} className={k === kat ? 'on' : ''} aria-pressed={k === kat} onClick={() => { setKat(k); setBatas(SEKALI_TAMPIL); }}>{k}</button>)}
        </div>
      </div>
      <div className="bd"><div className="pg">
        {depan && profil.status_toko === 'libur' && (
          <div className="box bad" role="status"><b>{profil.nama_toko} sedang libur</b><span>{profil.pesan_libur || 'Toko tutup sementara.'}</span></div>
        )}
        {!depan && <p className="mut">Menampilkan <span className="num">{daftar.length}</span> barang</p>}
        <div className="pgrid">{daftar.slice(0, batas).map((p) => <Kartu key={p.id_produk} p={p} />)}</div>
        {daftar.length > batas && <button className="btn sec" onClick={() => setBatas(batas + SEKALI_TAMPIL)}>Tampilkan lebih banyak ({daftar.length - batas} lagi)</button>}
        {daftar.length === 0 && (
          <div className="empty">{barang.length ? 'Barang tidak ditemukan.' : 'Belum ada barang di katalog.'}<br />
            <a className="lnk" href={waLink(profil.no_wa, `Halo ${profil.nama_toko}, saya mencari barang: ${q}`)} target="_blank" rel="noopener noreferrer">Tanya lewat WhatsApp</a>
          </div>
        )}
        {depan && (
          <footer className="sfoot">
            <div className="row"><Ikon n="pin" /><span><b>{profil.nama_toko}</b> · {profil.alamat}</span></div>
            <div className="row"><Ikon n="clock" /><span>{jamLengkap(profil)}</span></div>
            <div className="row"><Ikon n="truck" /><span>Bisa diantar · {teksOngkir(profil)}</span></div>
            <div className="row"><Ikon n="wa" /><span className="num">{profil.no_wa}</span></div>
            <a className="btn wa sm" href={waLink(profil.no_wa, `Halo ${profil.nama_toko}, saya mau tanya barang.`)} target="_blank" rel="noopener noreferrer"><Ikon n="wa" />Chat WA</a>
          </footer>
        )}
      </div></div>
      {isi.length > 0 && (
        <div className="ft">
          <Link className="cartbar" href="/keranjang">
            <span className="l"><b>{isi.length} barang · {rp(total)}</b><span>Belum termasuk ongkos kirim</span></span><span className="go">Lihat Keranjang →</span>
          </Link>
        </div>
      )}
    </>
  );
}

function Kartu({ p }: { p: BarangWeb }) {
  const { isi, tambah } = useKeranjang();
  const ada = isi.filter((x) => x.id_produk === p.id_produk);
  const [dasar, besar] = p.satuan;
  return (
    <div className="pc">
      <Link className="luas" href={`/barang/${p.id_produk}`} prefetch={false} aria-label={p.nama_produk} />
      <div className="im">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={fotoBarang(p)} alt="" loading="lazy" decoding="async" />
        {ada.length > 0 && <span className="qb">{ada.length === 1 ? num(ada[0].jumlah) + '×' : ada.length + ' item'}</span>}
      </div>
      <div className="b">
        <span className="n">{p.nama_produk}</span>
        <span className="pr">{rp(dasar.harga_jual)}<small> /{dasar.nama_satuan}</small></span>
        <span className="gr">{besar && `${kapital(besar.nama_satuan)} ${rp(besar.harga_jual)}`}</span>
        <div className="pf">
          <button className="add" aria-label={`Tambah ${p.nama_produk}`} onClick={() => {
            tambah({
              id_produk: p.id_produk, id_satuan: dasar.id_satuan, nama_produk: p.nama_produk, kategori: p.kategori, foto_url: p.foto_url, satuan_dasar: p.satuan_dasar,
              nama_satuan: dasar.nama_satuan, isi: dasar.isi_satuan_dasar, harga: dasar.harga_jual, jumlah: 1, catatan: '',
            });
            kabar(`${p.nama_produk} masuk keranjang`);
          }}>{ada.length ? '+ Tambah lagi' : '+ Tambah'}</button>
        </div>
      </div>
    </div>
  );
}
