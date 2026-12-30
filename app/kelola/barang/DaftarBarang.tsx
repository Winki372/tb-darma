'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useDeferredValue, useEffect, useState } from 'react';
import { Gambar, Ikon, Layar, Pil } from '@/komponen/Dasar';
import { Cari, Pilih } from '@/komponen/Isian';
import { cocok, num } from '@/lib/format';

export type BarisBarang = {
  id_produk: string; nama_produk: string; kategori: string; satuan_dasar: string; foto_url: string;
  gudang: number; titipan: number; stok_jual: number; stok_minimum: number; sering: number; lama: boolean; web: boolean;
};
const SEKALI = 40;

const habis = (p: BarisBarang) => p.stok_jual <= 0;
const tipis = (p: BarisBarang) => p.stok_jual > 0 && p.stok_jual < p.stok_minimum;
const STOK: [string, string, (p: BarisBarang) => boolean][] = [
  ['semua', 'Semua', () => true], ['habis', 'Habis', habis], ['tipis', 'Hampir Habis', tipis], ['lama', 'Stok Lama', (p) => p.lama],
  ['titipan', 'Ada Titipan', (p) => p.titipan > 0], ['sembunyi', 'Tidak di Website', (p) => !p.web],
];
// Daftar dari server sudah urut A–Z. Barang yang nilainya sama tetap urut A–Z.
const URUT: [string, string, (a: BarisBarang, b: BarisBarang) => number][] = [
  ['nama', 'Nama A–Z', () => 0], ['sedikit', 'Stok paling sedikit', (a, b) => a.stok_jual - b.stok_jual],
  ['banyak', 'Stok paling banyak', (a, b) => b.stok_jual - a.stok_jual], ['laku', 'Paling sering terjual', (a, b) => b.sering - a.sering],
];
const status = (p: BarisBarang) => (habis(p) ? <Pil c="p-bad">Habis</Pil> : tipis(p) ? <Pil c="p-warn">Hampir habis</Pil> : p.lama ? <Pil c="p-warn">Stok lama</Pil> : <Pil c="p-ok">Aman</Pil>);
const warna = (p: BarisBarang) => (habis(p) ? 't-bad' : tipis(p) ? 't-warn' : 't-ok');
const isiBar = (p: BarisBarang) => (habis(p) ? 0 : p.stok_minimum ? Math.max(4, Math.min(100, Math.round((p.stok_jual / (p.stok_minimum * 2)) * 100))) : 100);

export default function DaftarBarang({ barang }: { barang: BarisBarang[] }) {
  // Pilihan disimpan di alamat halaman, jadi tidak hilang setelah membuka satu barang lalu kembali.
  const alamat = useSearchParams();
  const kategori = [...new Set(barang.map((p) => p.kategori))].sort((a, b) => a.localeCompare(b, 'id'));
  const [f, setF] = useState(() => {
    const sah = (nama: string, boleh: string[], bawaan: string) => { const v = alamat.get(nama); return v && boleh.includes(v) ? v : bawaan; };
    return { q: (alamat.get('q') ?? '').slice(0, 60), stok: sah('stok', STOK.map((x) => x[0]), 'semua'), kat: sah('kategori', kategori, ''), urut: sah('urut', URUT.map((x) => x[0]), 'nama') };
  });
  const [batas, setBatas] = useState(SEKALI);
  const ubah = (x: Partial<typeof f>) => { setF((a) => ({ ...a, ...x })); setBatas(SEKALI); };

  useEffect(() => {
    const t = setTimeout(() => {
      const p = new URLSearchParams();
      if (f.q.trim()) p.set('q', f.q.trim());
      if (f.stok !== 'semua') p.set('stok', f.stok);
      if (f.kat) p.set('kategori', f.kat);
      if (f.urut !== 'nama') p.set('urut', f.urut);
      const tujuan = '/kelola/barang' + (p.size ? `?${p}` : '');
      if (window.location.pathname === '/kelola/barang' && window.location.pathname + window.location.search !== tujuan) window.history.replaceState(null, '', tujuan);
    }, 300);
    return () => clearTimeout(t);
  }, [f]);

  const cari = useDeferredValue(f.q);
  const dasar = barang.filter((p) => (!f.kat || p.kategori === f.kat) && cocok(`${p.nama_produk} ${p.kategori}`, cari));
  const daftar = dasar.filter(STOK.find((x) => x[0] === f.stok)![2]).sort(URUT.find((x) => x[0] === f.urut)![2]);
  const disaring = f.q.trim() !== '' || f.stok !== 'semua' || f.kat !== '';
  const tampil = daftar.slice(0, batas);

  return (
    <Layar judul="Barang dan stok" kembali="/kelola" kanan={<Link className="btn sm" href="/kelola/barang/baru"><Ikon n="plus" />Barang</Link>}
      kepala={
        <div className="shead">
          <Cari isi={f.q} ubah={(q) => ubah({ q })} placeholder="Cari nama barang atau kategori..." aria-label="Cari barang" maxLength={60} />
          <div className="chips" role="group" aria-label="Kondisi stok">
            {STOK.map(([v, t, isi]) => <button key={v} className={`chip ${f.stok === v ? 'on' : ''}`} aria-pressed={f.stok === v} onClick={() => ubah({ stok: v })}>{t} <span className="num">({num(dasar.filter(isi).length)})</span></button>)}
          </div>
        </div>
      }
      kaki={<><Link className="btn sec" href="/kelola/hitung-stok">Hitung Ulang Stok</Link><Link className="btn" href="/kelola/barang-masuk">Catat Barang Masuk</Link></>}>
      <div className="g2">
        <Pilih label="Kategori" isi={f.kat} ubah={(kat) => ubah({ kat })} opsi={[['', 'Semua'], ...kategori.map((k): [string, string] => [k, k])]} />
        <Pilih label="Urutkan" isi={f.urut} ubah={(urut) => ubah({ urut })} opsi={URUT.map(([v, t]) => [v, t])} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="mut" role="status">Menampilkan <span className="num">{num(daftar.length)}</span> dari <span className="num">{num(barang.length)}</span> barang</p>
        {disaring && <button className="lnk" onClick={() => ubah({ q: '', stok: 'semua', kat: '' })}>Hapus filter</button>}
      </div>
      {daftar.length === 0 && <div className="empty">{barang.length ? 'Tidak ada barang yang cocok.' : 'Belum ada barang.'}</div>}
      {daftar.length > 0 && <>
        <div className="lst m-only">
          {tampil.map((p) => (
            <Link className="sc" key={p.id_produk} href={`/kelola/barang/${p.id_produk}`} prefetch={false}>
              <div className="top"><Gambar p={p} c="th md" />
                <div className="l"><b>{p.nama_produk}</b><span>{p.kategori} · min. {num(p.stok_minimum)} {p.satuan_dasar}{!p.web && ' · tidak tampil di web'}</span></div>{status(p)}
              </div>
              <div className="mini3">
                <div><span>Gudang</span><b>{num(p.gudang)}</b></div><div><span>Titipan</span><b>{num(p.titipan)}</b></div>
                <div><span>Bisa Dijual</span><b className={warna(p)}>{num(p.stok_jual)} {p.satuan_dasar}</b></div>
              </div>
              <div className="bar"><i className={tipis(p) ? 'w' : ''} style={{ width: isiBar(p) + '%' }} /></div>
            </Link>
          ))}
        </div>
        <div className="tw w-only"><table className="tbl">
          <thead><tr><th>Barang</th><th>Kategori</th><th className="n">Gudang</th><th className="n">Titipan</th><th className="n">Bisa dijual</th><th>Status</th></tr></thead>
          <tbody>
            {tampil.map((p) => (
              <tr key={p.id_produk}>
                <td><Link className="pn" href={`/kelola/barang/${p.id_produk}`} prefetch={false}><Gambar p={p} />{p.nama_produk}</Link></td><td>{p.kategori}</td>
                <td className="n">{num(p.gudang)} {p.satuan_dasar}</td><td className="n">{num(p.titipan)}</td><td className="n"><b>{num(p.stok_jual)} {p.satuan_dasar}</b></td><td>{status(p)}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {daftar.length > batas && <button className="btn sec" onClick={() => setBatas(batas + SEKALI)}>Tampilkan lebih banyak ({num(daftar.length - batas)} lagi)</button>}
      </>}
    </Layar>
  );
}
