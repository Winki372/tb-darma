'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Gambar, Ikon, Kv, Layar } from '@/komponen/Dasar';
import { Isian, Opsi, Paragraf, Ruas, Salah, Tambah } from '@/komponen/Isian';
import { useKeranjang } from '@/komponen/Keranjang';
import { useKirim } from '@/komponen/useKirim';
import { km, num, rp } from '@/lib/format';
import { gratisOngkir, hitungOngkir, jarakKm, labelSatuan, PESAN_WA, teksJarakJauh, teksOngkir, waSah } from '@/lib/toko';
import type { Profil } from '@/lib/tipe';
import { buatPesanan, type IsiPesanan } from './aksi';

// Peta hanya dimuat bila barang diantar atau dititip.
const Peta = dynamic(() => import('./Peta'), { ssr: false, loading: () => <div className="amap" /> });

const KOSONG = {
  nama: '', wa: '', wa_penerima: '', ambil: 'diantar' as IsiPesanan['ambil'], bayar: 'tunai' as IsiPesanan['bayar'],
  lat: null as number | null, lng: null as number | null, alamat: '', patokan: '', catatan: '',
};

export default function Checkout({ toko, harga }: { toko: Profil; harga: Record<string, number> }) {
  const { isi, siap, ganti, total } = useKeranjang();
  const [f, setF] = useState(KOSONG);
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  const [berubah, setBerubah] = useState('');
  const id = useRef(''); // tetap sama saat dicoba ulang, supaya pesanan tidak dobel
  const set = (x: Partial<typeof KOSONG>) => { setF((a) => ({ ...a, ...x })); setPesan(''); };

  // Samakan harga keranjang dengan harga toko saat ini.
  useEffect(() => {
    if (!siap) return;
    const beda = isi.filter((x) => harga[x.id_satuan] && harga[x.id_satuan] !== x.harga);
    if (!beda.length) return;
    ganti(isi.map((x) => ({ ...x, harga: harga[x.id_satuan] ?? x.harga })));
    setBerubah(beda.map((x) => x.nama_produk).join(', '));
  }, [siap, isi, harga, ganti]);

  if (!siap) return <Layar judul="Keranjang" kembali="/katalog"><div className="tl-muat" /></Layar>;
  if (!isi.length) {
    return (
      <Layar judul="Keranjang" kembali="/katalog">
        <div className="empty">Keranjang masih kosong.</div>
        <Link className="btn sec" href="/katalog">Lihat Katalog</Link>
      </Layar>
    );
  }

  const antar = f.ambil !== 'dibawa';
  const jarak = f.lat != null && f.lng != null ? jarakKm(toko.lat, toko.lng, f.lat, f.lng) : null;
  const ongkir = antar && jarak != null ? hitungOngkir(toko, jarak, total) : 0;
  const kurang = antar && toko.ongkir_dasar > 0 && toko.ongkir_gratis > 0 && !gratisOngkir(toko, total) ? toko.ongkir_gratis - total : 0;
  const hilang = isi.filter((x) => !harga[x.id_satuan]);
  const jumlah = (i: number, d: number) => ganti(isi.map((x, j) => (j === i ? { ...x, jumlah: +(x.jumlah + d).toFixed(3) } : x)).filter((x) => x.jumlah > 0));

  function periksa() {
    if (hilang.length) return `${hilang[0].nama_produk} sudah tidak dijual. Hapus dari keranjang dulu.`;
    if (!f.nama.trim()) return 'Nama wajib diisi.';
    if (!f.wa.trim()) return 'Nomor WhatsApp wajib diisi.';
    if (!waSah(f.wa)) return PESAN_WA;
    if (f.wa_penerima.trim() && !waSah(f.wa_penerima)) return 'Nomor WA penerima tidak valid. Kosongkan atau isi nomor WA Indonesia, contoh 081234567890.';
    if (antar && jarak == null) return 'Pilih titik lokasi kirim di peta.';
    if (antar && !f.alamat.trim()) return 'Alamat detail wajib diisi untuk barang diantar atau dititip.';
    return '';
  }
  function pesanSekarang() {
    const salah = periksa();
    if (salah) return setPesan(salah);
    id.current ||= crypto.randomUUID();
    const barang = isi.map((x) => ({ id_satuan: x.id_satuan, jumlah: x.jumlah, harga: x.harga, catatan: x.catatan }));
    kirim(() => buatPesanan({ ...f, id: id.current, barang }));
  }

  return (
    <Layar judul="Keranjang" kembali="/katalog"
      kaki={<button className="btn wa lg" onClick={pesanSekarang} disabled={sibuk}><Ikon n="wa" />{sibuk ? 'Menyimpan pesanan…' : 'Pesan lewat WhatsApp'}</button>}>
      <div className="two">
        <div className="stk">
          {berubah && <div className="box warn" role="status"><b>Harga diperbarui</b><span>{berubah} memakai harga terbaru dari toko.</span></div>}
          {isi.map((x, i) => (
            <div className="card ci" key={x.id_satuan + x.catatan}>
              <Gambar p={x} c="" />
              <div>
                <div className="n">{x.nama_produk}</div>
                <div className="u num">{rp(x.harga)} / {labelSatuan(x.nama_satuan, x.isi, x.satuan_dasar)}</div>
                {x.catatan && <div className="cn">Catatan: {x.catatan}</div>}
                {!harga[x.id_satuan] && <p className="err">Sudah tidak dijual. <button className="lnk bad" onClick={() => ganti(isi.filter((_, j) => j !== i))}>Hapus</button></p>}
                <div className="rw"><Tambah kecil isi={num(x.jumlah)} kurang={() => jumlah(i, -1)} tambah={() => jumlah(i, 1)} /><b>{rp(x.harga * x.jumlah)}</b></div>
              </div>
            </div>
          ))}
          <div className="card"><Paragraf label="Catatan pesanan" opsional value={f.catatan} ubah={(catatan) => set({ catatan })} maxLength={300} placeholder="Misalnya: minta dicarikan pasir juga, kirim sore hari" /></div>
        </div>
        <div className="stk">
          <div className="card">
            <div className="ct"><b>Data pemesan</b></div>
            <Isian label="Nama" value={f.nama} ubah={(nama) => set({ nama })} maxLength={60} autoComplete="name" placeholder="Nama pemesan" />
            <Isian label="Nomor WhatsApp" value={f.wa} ubah={(wa) => set({ wa })} type="tel" maxLength={20} autoComplete="tel" placeholder="08…" />
            <Isian label="Nomor WA penerima" opsional value={f.wa_penerima} ubah={(v) => set({ wa_penerima: v })} type="tel" maxLength={20} placeholder="08…" />
          </div>
          <div className="card">
            <div className="ct"><b>Cara pengiriman</b></div>
            <Opsi nama="Cara pengiriman" isi={f.ambil} ubah={(ambil) => set({ ambil })} opsi={[
              ['dibawa', 'Ambil di toko', 'Datang sendiri, ongkos kirim Rp0'],
              ['diantar', 'Diantar', teksOngkir(toko)],
              ['titip', 'Titip di toko, kirim bertahap', 'Barang dibayar dulu, diantar sesuai permintaan'],
            ]} />
          </div>
          {antar ? (
            <div className="card">
              <div className="ct"><b>Alamat kirim</b></div>
              <Peta toko={toko} titik={f.lat != null && f.lng != null ? { lat: f.lat, lng: f.lng } : null} alamat={f.alamat} ubah={set} />
              <div className="pinrow"><Ikon n="pin" />
                {jarak == null
                  ? <span className="mut">Klik peta atau geser pin merah ke lokasi kirim. Bisa juga cari alamat atau pakai lokasi HP.</span>
                  : <span><b className="num">±{km(jarak)} km dari {toko.nama_toko}</b><br /><span className="mut num">Ongkos kirim {ongkir ? rp(ongkir) : "gratis"}{ongkir > 0 && jarak > toko.ongkir_jarak && ` · ${teksJarakJauh(toko)}`}</span></span>}
              </div>
              <Isian label="Alamat detail" value={f.alamat} ubah={(alamat) => set({ alamat })} maxLength={250} placeholder="Terisi dari peta, bisa diubah: jalan, nomor, RT/RW" />
              <Isian label="Patokan" opsional value={f.patokan} ubah={(patokan) => set({ patokan })} maxLength={150} placeholder="Misalnya: depan masjid, pagar hijau" />
            </div>
          ) : (
            <div className="card"><div className="pinrow"><Ikon n="store" /><span><b>Ambil sendiri di {toko.nama_toko}</b><br /><span className="mut">{toko.alamat} · ongkos kirim Rp0</span></span></div></div>
          )}
          <div className="card">
            <div className="ct"><b>Metode pembayaran</b></div>
            <Ruas nama="Metode pembayaran" isi={f.bayar} ubah={(bayar) => set({ bayar })} opsi={[['tunai', 'Tunai'], ['transfer', 'Transfer']]} />
            <p className="mut">Pembayaran Bon khusus pelanggan langganan, dengan konfirmasi toko lewat WhatsApp.</p>
          </div>
          <div className="card">
            <Kv k={`Total barang (${isi.length})`} v={rp(total)} />
            <Kv k={`Ongkos kirim${antar && jarak != null ? ` · ±${km(jarak)} km` : ''}`} v={antar && jarak == null ? 'pilih lokasi' : rp(ongkir)} c={antar && jarak == null ? 't-warn' : ''} />
            <Kv tot k="Total yang harus dibayar" v={rp(total + ongkir)} />
            {kurang > 0 && <p className="mut">Belanja {rp(kurang)} lagi untuk gratis ongkir.</p>}
          </div>
          <Salah p={pesan} />
        </div>
      </div>
    </Layar>
  );
}
