'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Gambar, Layar } from '@/komponen/Dasar';
import { Isian, Salah } from '@/komponen/Isian';
import { useKirim } from '@/komponen/useKirim';
import { pnum, uang } from '@/lib/format';
import type { Barang } from '@/lib/tipe';
import { simpanBarang, unggahFoto } from './aksi';
import { kecilkanFoto } from './kecilkanFoto';

const angka = (n: number) => String(n).replace('.', ',');
const KOSONG = { id: '', nama: '', isi: '', harga: '' };

export default function FormBarang({ awal, kategori, tambahSatuan }: { awal?: Barang; kategori: string[]; tambahSatuan?: boolean }) {
  const router = useRouter();
  const [f, setF] = useState({
    nama: awal?.nama_produk ?? '', kategori: awal?.kategori ?? '', dasar: awal?.satuan_dasar ?? '', min: angka(awal?.stok_minimum ?? 0), umur: String(awal?.batas_umur_hari ?? 0),
    tampil: awal?.tampil_di_web ?? true, foto: awal?.foto_url ?? '',
  });
  const [satuan, setSatuan] = useState([
    ...(awal?.satuan.map((s) => ({ id: s.id_satuan, nama: s.nama_satuan, isi: angka(s.isi_satuan_dasar), harga: String(s.harga_jual) })) ?? [KOSONG]), ...(tambahSatuan ? [KOSONG] : []),
  ]);
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  const foto = useKirim();
  const set = (x: Partial<typeof f>) => { setF((a) => ({ ...a, ...x })); setPesan(''); };
  const setS = (i: number, x: Partial<typeof KOSONG>) => { setSatuan(satuan.map((s, j) => (j === i ? { ...s, ...x } : s))); setPesan(''); };

  function pilihFoto(file?: File) {
    if (!file) return;
    foto.kirim(async () => {
      const kecil = await kecilkanFoto(file);
      if (!kecil) return { ok: false as const, pesan: 'Foto tidak bisa dibaca. Pakai foto JPG atau PNG.' };
      const data = new FormData();
      data.append('foto', kecil);
      return unggahFoto(data);
    }, { sukses: 'Foto siap. Tekan Simpan Barang.', beres: (url) => set({ foto: url }) });
  }

  function simpan() {
    if (!f.nama.trim() || !f.kategori.trim() || !f.dasar.trim()) return setPesan('Nama, kategori, dan satuan dasar wajib diisi.');
    const min = pnum(f.min);
    const umur = pnum(f.umur);
    if (!(min >= 0)) return setPesan('Stok minimum tidak boleh negatif.');
    if (!(umur >= 0) || !Number.isInteger(umur)) return setPesan('Batas umur diisi angka hari, 0 bila tidak dibatasi.');
    const isi = satuan.map((s, i) => ({ id: s.id, nama: i ? s.nama.trim() : f.dasar.trim(), isi: i ? pnum(s.isi) : 1, harga: uang(s.harga) }));
    for (const [i, s] of isi.entries()) {
      if (!s.nama) return setPesan(`Nama satuan baris ${i + 1} wajib diisi.`);
      if (!(s.isi > 0)) return setPesan(`Isi satuan ${s.nama} harus lebih dari 0.`);
      if (!(s.harga > 0)) return setPesan(`Harga jual satuan ${s.nama} wajib diisi.`);
    }
    if (new Set(isi.map((s) => s.nama.toLowerCase())).size < isi.length) return setPesan('Nama satuan tidak boleh sama.');
    kirim(() => simpanBarang({ id: awal?.id_produk ?? '', nama: f.nama, kategori: f.kategori, satuan_dasar: f.dasar, stok_minimum: min, batas_umur: umur, tampil: f.tampil, foto_url: f.foto, satuan: isi }),
      { sukses: awal ? 'Perubahan barang tersimpan' : `Barang ${f.nama.trim()} ditambahkan` });
  }

  return (
    <Layar judul={awal ? 'Ubah barang' : 'Barang baru'} kembali={awal ? `/kelola/barang/${awal.id_produk}` : '/kelola/barang'}
      kaki={<><button className="btn sec" onClick={() => router.back()}>Batal</button><button className="btn" onClick={simpan} disabled={sibuk || foto.sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan Barang'}</button></>}>
      <div className="two">
        <div className="card">
          <div className="foto">
            <Gambar p={{ foto_url: f.foto, kategori: f.kategori, nama_produk: f.nama || 'barang' }} c="th md" />
            <div className="f1">
              <label className="btn sec sm">{foto.sibuk ? 'Mengunggah…' : f.foto ? 'Ganti foto' : 'Pilih foto'}
                <input type="file" accept="image/*" className="sr-only" disabled={foto.sibuk} onChange={(e) => { pilihFoto(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              <p className="mut">Foto dikecilkan otomatis supaya hemat kuota.</p>
            </div>
          </div>
          <Salah p={foto.pesan} />
          <Isian label="Nama barang" value={f.nama} ubah={(nama) => set({ nama })} maxLength={80} placeholder="Misalnya: Pasir cor" />
          <div className="g2">
            <Isian label="Kategori" value={f.kategori} ubah={(v) => set({ kategori: v })} maxLength={40} list="daftar-kategori" placeholder="Semen, Cat…" />
            <Isian label="Satuan dasar" value={f.dasar} ubah={(dasar) => set({ dasar })} maxLength={20} placeholder="sak, kg, meter" />
          </div>
          <datalist id="daftar-kategori">{kategori.map((k) => <option key={k} value={k} />)}</datalist>
          <div className="g2">
            <Isian label="Stok minimum" inputMode="decimal" value={f.min} ubah={(min) => set({ min })} />
            <Isian label="Batas umur (hari)" inputMode="numeric" value={f.umur} ubah={(umur) => set({ umur })} />
          </div>
          <p className="mut">Isi 0 pada batas umur bila barang tidak punya batas simpan.</p>
          <label className="chk"><input type="checkbox" checked={f.tampil} onChange={(e) => set({ tampil: e.target.checked })} />Tampilkan di katalog website</label>
        </div>
        <div className="card">
          <div className="ct"><b>Satuan jual</b><button className="lnk" onClick={() => setSatuan([...satuan, KOSONG])}>+ Tambah satuan besar</button></div>
          {satuan.map((s, i) => (
            <div className="satc" key={i}>
              <div className="hdr"><span>{i ? `Satuan ${i + 1}` : 'Satuan dasar'}</span>{i > 0 && <button className="lnk bad" onClick={() => setSatuan(satuan.filter((_, j) => j !== i))}>Hapus</button>}</div>
              <div className="grid">
                {i === 0
                  ? <><Isian label="Nama" value={f.dasar || '(ikut satuan dasar)'} ubah={() => {}} disabled /><Isian label="Isi" value="1" ubah={() => {}} disabled /></>
                  : <><Isian label="Nama satuan besar" value={s.nama} ubah={(nama) => setS(i, { nama })} maxLength={20} placeholder="dus, palet, gulung" />
                    <Isian label={`Isi per satuan (${f.dasar || 'dasar'})`} inputMode="decimal" value={s.isi} ubah={(isi) => setS(i, { isi })} /></>}
                <div className="full"><Isian label="Harga jual" inputMode="numeric" value={s.harga} ubah={(harga) => setS(i, { harga })} maxLength={15} placeholder="Rp" /></div>
              </div>
            </div>
          ))}
          <p className="mut">Isi satuan besar ditulis dalam satuan dasar, misalnya dus = 25 kg. Di website tampil sebagai “dus (25 kg)”. Isi 0 atau harga kosong ditolak.</p>
          <Salah p={pesan} />
        </div>
      </div>
    </Layar>
  );
}
