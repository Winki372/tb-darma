'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Gambar, Ikon, Layar, Pil } from '@/komponen/Dasar';
import { Paragraf, Salah, Tambah } from '@/komponen/Isian';
import { useKeranjang } from '@/komponen/Keranjang';
import { num, pnum, rp } from '@/lib/format';
import { labelSatuan } from '@/lib/toko';
import type { BarangWeb } from '@/lib/tipe';

export default function PilihBarang({ p, ongkir }: { p: BarangWeb; ongkir: string }) {
  const router = useRouter();
  const { isi, tambah } = useKeranjang();
  const [idSatuan, setIdSatuan] = useState(p.satuan[0].id_satuan);
  const [teks, setTeks] = useState('1');
  const [catatan, setCatatan] = useState('');
  const [salah, setSalah] = useState('');

  const dasar = p.satuan[0];
  const s = p.satuan.find((x) => x.id_satuan === idSatuan) ?? dasar;
  const jumlah = pnum(teks) || 0;
  const hemat = (dasar.harga_jual / dasar.isi_satuan_dasar) * s.isi_satuan_dasar - s.harga_jual;
  const ubah = (d: number) => { setTeks(num(Math.max(1, jumlah + d)).replace(/\./g, '')); setSalah(''); };

  function masukkan() {
    if (!(jumlah > 0)) return setSalah('Isi jumlah lebih dari 0.');
    if (jumlah > 100000) return setSalah('Jumlah terlalu besar. Hubungi toko lewat WhatsApp.');
    tambah({
      id_produk: p.id_produk, id_satuan: s.id_satuan, nama_produk: p.nama_produk, kategori: p.kategori, foto_url: p.foto_url, satuan_dasar: p.satuan_dasar,
      nama_satuan: s.nama_satuan, isi: s.isi_satuan_dasar, harga: s.harga_jual, jumlah: +jumlah.toFixed(3), catatan: catatan.trim(),
    });
    router.push('/keranjang');
  }

  return (
    <Layar judul="Detail barang" kembali="/katalog"
      kanan={<Link className="icb" href="/keranjang" prefetch={false} aria-label="Keranjang"><Ikon n="cart" />{isi.length > 0 && <span className="qb">{isi.length}</span>}</Link>}
      kaki={<div className="subbar"><div className="l"><span>Subtotal</span><b>{rp(s.harga_jual * jumlah)}</b></div><button className="btn" onClick={masukkan}>Masukkan Keranjang</button></div>}>
      <div className="det">
        <Gambar p={p} c="ph" />
        <div className="stk">
          <div><Pil c="p-mut">{p.kategori}</Pil></div>
          <h2 className="h2">{p.nama_produk}</h2>
          <div className="price">{rp(s.harga_jual)}<small> /{s.nama_satuan}</small></div>
          <div className="card">
            <div className="ct"><b>Pilih satuan</b></div>
            <div className="units lg" role="radiogroup" aria-label="Pilih satuan">
              {p.satuan.map((x) => (
                <button key={x.id_satuan} className={x === s ? 'on' : ''} role="radio" aria-checked={x === s} onClick={() => setIdSatuan(x.id_satuan)}>
                  {labelSatuan(x.nama_satuan, x.isi_satuan_dasar, p.satuan_dasar)}
                </button>
              ))}
            </div>
            {s.isi_satuan_dasar > 1 && (
              <p className="mut num">{rp(s.harga_jual / s.isi_satuan_dasar)} per {p.satuan_dasar}{hemat > 0 && ` · hemat ${rp(hemat)} dibanding beli per ${p.satuan_dasar}`}</p>
            )}
          </div>
          <div className="card">
            <div className="ct"><b>Jumlah</b><span className="mut num">{s.isi_satuan_dasar > 1 && jumlah > 0 && `= ${num(jumlah * s.isi_satuan_dasar)} ${p.satuan_dasar}`}</span></div>
            <div className="ct">
              <Tambah kurang={() => ubah(-1)} tambah={() => ubah(1)}>
                <input className="in qin" inputMode="decimal" aria-label="Jumlah" value={teks} onChange={(e) => { setTeks(e.target.value); setSalah(''); }} />
              </Tambah>
              <span className="mut">{s.nama_satuan}</span>
            </div>
            <Salah p={salah} />
          </div>
          <div className="card"><Paragraf label="Catatan / permintaan khusus" opsional value={catatan} ubah={setCatatan} maxLength={200} placeholder="Misalnya: warna putih, besi dipotong 6 m" /></div>
          <p className="mut">{ongkir}. Toko mengonfirmasi pesanan lewat WhatsApp.</p>
        </div>
      </div>
    </Layar>
  );
}
