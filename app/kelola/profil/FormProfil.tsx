'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Kv, Layar, Sub } from '@/komponen/Dasar';
import { Isian, Paragraf, Pilih, Ruas, Salah } from '@/komponen/Isian';
import { useKirim } from '@/komponen/useKirim';
import { HARI, HARI_PANJANG, num, pnum, uang } from '@/lib/format';
import { jamBuka, jamLengkap, PESAN_WA, statusToko, teksJarakJauh, teksOngkir, URUTAN_HARI, waSah } from '@/lib/toko';
import type { Profil } from '@/lib/tipe';
import { simpanProfil } from './aksi';

const KETERANGAN = {
  jadwal: 'Status Buka/Tutup mengikuti hari operasional dan jam di samping.',
  buka: 'Toko ditandai Buka walau di luar jadwal.',
  libur: 'Tanda di website berubah merah “Libur” dan pesan libur tampil di halaman depan.',
};

export default function FormProfil({ awal }: { awal: Profil }) {
  const [f, setF] = useState({ ...awal, jam_buka: awal.jam_buka.slice(0, 5), jam_tutup: awal.jam_tutup.slice(0, 5) });
  const [titik, setTitik] = useState(`${awal.lat}, ${awal.lng}`);
  const [o, setO] = useState({ dasar: String(awal.ongkir_dasar), gratis: String(awal.ongkir_gratis), jarak: num(awal.ongkir_jarak), perKm: String(awal.ongkir_per_km) });
  const tarif = { ongkir_dasar: uang(o.dasar), ongkir_gratis: uang(o.gratis), ongkir_jarak: pnum(o.jarak), ongkir_per_km: uang(o.perKm) };
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  const set = (x: Partial<Profil>) => { setF((a) => ({ ...a, ...x })); setPesan(''); };
  const [status, warna] = statusToko(f);
  const khusus = f.jam_khusus ?? {};
  const biasa = URUTAN_HARI.filter((d) => !khusus[d]);

  const tanpa = (d: number) => Object.fromEntries(Object.entries(khusus).filter(([k]) => +k !== d));

  function simpan() {
    if (!f.nama_toko.trim()) return setPesan('Nama toko wajib diisi.');
    if (!f.no_wa.trim()) return setPesan('Nomor WhatsApp wajib diisi.');
    if (!waSah(f.no_wa)) return setPesan(PESAN_WA);
    if (!f.hari_buka.length) return setPesan('Pilih minimal satu hari operasional.');
    if (!f.jam_buka || !f.jam_tutup || f.jam_buka >= f.jam_tutup) return setPesan('Jam tutup harus setelah jam buka.');
    const salah = URUTAN_HARI.find((d) => khusus[d] && !(khusus[d][0] && khusus[d][1] && khusus[d][0] < khusus[d][1]));
    if (salah !== undefined) return setPesan(`Jam tutup hari ${HARI_PANJANG[salah]} harus setelah jam buka.`);
    const [lat, lng] = titik.split(',').map((x) => Number(x.trim() || NaN));
    if (!(lat >= -11.5 && lat <= 6.5 && lng >= 94 && lng <= 142)) return setPesan('Titik lokasi toko belum benar. Contoh: -7.41469, 111.01469');
    if (!(tarif.ongkir_jarak >= 0 && tarif.ongkir_jarak <= 500)) return setPesan('Jarak ongkos kirim diisi angka kilometer, misalnya 10.');
    if (tarif.ongkir_dasar > 1_000_000 || tarif.ongkir_per_km > 100_000) return setPesan('Ongkos kirim terlalu besar. Periksa lagi angkanya.');
    kirim(() => simpanProfil({
      nama: f.nama_toko, alamat: f.alamat, wa: f.no_wa, deskripsi: f.deskripsi, status: f.status_toko, pesan_libur: f.pesan_libur,
      hari: f.hari_buka, buka: f.jam_buka, tutup: f.jam_tutup, jam_khusus: khusus, lat, lng, ukuran_nota: f.ukuran_nota, ...tarif,
    }), { sukses: 'Profil tersimpan' });
  }

  return (
    <Layar judul="Profil toko" kembali="/kelola/lainnya">
      <div className="two">
        <div className="card">
          <Isian label="Nama toko" value={f.nama_toko} ubah={(v) => set({ nama_toko: v })} maxLength={60} />
          <Isian label="Alamat" value={f.alamat} ubah={(v) => set({ alamat: v })} maxLength={200} />
          <Isian label="Nomor WhatsApp pesanan" type="tel" value={f.no_wa} ubah={(v) => set({ no_wa: v })} maxLength={20} />
          <Paragraf label="Keterangan singkat (tampil 1–2 baris di website)" value={f.deskripsi} ubah={(v) => set({ deskripsi: v })} maxLength={300} />
          <Isian label="Titik lokasi toko (untuk menghitung jarak kirim)" value={titik} ubah={(v) => { setTitik(v); setPesan(''); }} className="mono" placeholder="-7.41469, 111.01469" />
          <p className="mut">Buka Google Maps, tekan lama di lokasi toko, lalu salin dua angka yang muncul.</p>
          <div className="mf"><b>Ongkos kirim</b>
            <div className="g2">
              <Isian label="Ongkir (Rp)" inputMode="numeric" className="mono" value={o.dasar} ubah={(dasar) => { setO({ ...o, dasar }); setPesan(''); }} maxLength={10} />
              <Isian label="Gratis mulai (Rp)" inputMode="numeric" className="mono" value={o.gratis} ubah={(gratis) => { setO({ ...o, gratis }); setPesan(''); }} maxLength={13} />
              <Isian label="Sampai jarak (km)" inputMode="decimal" className="mono" value={o.jarak} ubah={(jarak) => { setO({ ...o, jarak }); setPesan(''); }} maxLength={6} />
              <Isian label="Tambah per km (Rp)" inputMode="numeric" className="mono" value={o.perKm} ubah={(perKm) => { setO({ ...o, perKm }); setPesan(''); }} maxLength={8} />
            </div>
            <p className="mut">{teksOngkir(tarif)}. {teksJarakJauh(tarif)}{tarif.ongkir_per_km > 0 && '. '}Isi 0 pada kolom gratis bila tidak ada gratis ongkir.</p>
          </div>
          <span className="lab">Status toko</span>
          <Ruas nama="Status toko" isi={f.status_toko} ubah={(v) => set({ status_toko: v })} opsi={[['jadwal', 'Ikut jadwal'], ['buka', 'Buka sekarang'], ['libur', 'Tutup / Libur']]} />
          {f.status_toko === 'libur' && <Paragraf label="Pesan libur / pengumuman" value={f.pesan_libur} ubah={(v) => set({ pesan_libur: v })} maxLength={200} placeholder="Misalnya: TB Darma libur hari ini, buka kembali besok pukul 07.00" />}
          <span className="lab">Hari operasional</span>
          <div className="days" role="group" aria-label="Hari operasional">
            {URUTAN_HARI.map((d) => {
              const on = f.hari_buka.includes(d);
              return <button key={d} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={() => set(on ? { hari_buka: f.hari_buka.filter((x) => x !== d), jam_khusus: tanpa(d) } : { hari_buka: [...f.hari_buka, d] })}>{HARI[d]}</button>;
            })}
          </div>
          <div className="g2">
            <Isian label="Jam buka" type="time" value={f.jam_buka} ubah={(v) => set({ jam_buka: v })} />
            <Isian label="Jam tutup" type="time" value={f.jam_tutup} ubah={(v) => set({ jam_tutup: v })} />
          </div>
          {awal.jam_khusus && <div className="mf"><b>Jam berbeda di hari tertentu</b>
            {URUTAN_HARI.filter((d) => khusus[d]).map((d) => (
              <div key={d} className="g2">
                <Isian label={`${HARI_PANJANG[d]} buka`} type="time" value={khusus[d][0]} ubah={(v) => set({ jam_khusus: { ...khusus, [d]: [v, khusus[d][1]] } })} />
                <Isian label={`${HARI_PANJANG[d]} tutup`} type="time" value={khusus[d][1]} ubah={(v) => set({ jam_khusus: { ...khusus, [d]: [khusus[d][0], v] } })} />
                <button type="button" className="lnk bad" onClick={() => set({ jam_khusus: tanpa(d) })}>Hapus jam {HARI_PANJANG[d]}</button>
              </div>
            ))}
            {biasa.length > 0 && <Pilih label="Tambah hari" isi="" opsi={[['', 'Pilih hari…'], ...biasa.map((d): [string, string] => [String(d), HARI_PANJANG[d]])]}
              ubah={(v) => v && set({ jam_khusus: { ...khusus, [v]: [f.jam_buka, f.jam_tutup] }, hari_buka: f.hari_buka.includes(+v) ? f.hari_buka : [...f.hari_buka, +v] })} />}
            <p className="mut">Hari lain memakai jam buka di atas.</p>
          </div>}
          <span className="lab">Ukuran struk default (nota)</span>
          <Ruas nama="Ukuran struk" isi={String(f.ukuran_nota)} ubah={(v) => set({ ukuran_nota: Number(v) })} opsi={[['58', '58 mm (Kecil)'], ['80', '80 mm (Standar)']]} />
          <Salah p={pesan} />
          <div className="pair"><Link className="btn sec" href="/">Lihat Website</Link><button className="btn" onClick={simpan} disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan Profil'}</button></div>
        </div>
        <div className="stk">
          <Sub t="Pratinjau di website" />
          <div className="prevw">
            <div className="r1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="logo" src="/logo.svg" alt="" />
              <div className="nm"><b>{f.nama_toko || 'Nama toko'}</b><span><i className={warna}>● {status}</i> · {jamBuka(f)}</span></div>
            </div>
            {f.deskripsi && <p className="ket">{f.deskripsi}</p>}
            {f.status_toko === 'libur' && <div className="box bad"><b>{f.nama_toko} sedang libur</b><span>{f.pesan_libur || 'Toko tutup sementara.'}</span></div>}
            <Kv teks k="Jam buka" v={jamLengkap(f)} /><Kv teks k="Alamat" v={f.alamat} /><Kv k="WhatsApp pesanan" v={f.no_wa} />
          </div>
          <p className="mut">{KETERANGAN[f.status_toko]} Nomor WhatsApp dipakai sebagai tujuan pesanan dari website.</p>
        </div>
      </div>
    </Layar>
  );
}
