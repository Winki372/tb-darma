'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Kotak, Layar } from '@/komponen/Dasar';
import CariPilih from '@/komponen/CariPilih';
import { Isian, Opsi, Salah } from '@/komponen/Isian';
import { kabar } from '@/komponen/Kabar';
import { useKirim } from '@/komponen/useKirim';
import { num, pnum, uang } from '@/lib/format';
import type { Barang } from '@/lib/tipe';
import { catatBarangMasuk } from './aksi';

type P = Pick<Barang, 'id_produk' | 'nama_produk' | 'kategori' | 'satuan_dasar' | 'satuan'>;
const angka = (n: number) => String(n).replace('.', ',');

export default function FormMasuk({ barang, terakhir, awal, pemasok, hariIni }: { barang: P[]; terakhir: Record<string, { pemasok: string; harga: number }>; awal: string; pemasok: string[]; hariIni: string }) {
  const router = useRouter();
  const mulai = (id: string) => {
    const p = barang.find((x) => x.id_produk === id)!;
    const s = p.satuan[p.satuan.length - 1];
    return { p: id, pemasok: terakhir[id]?.pemasok ?? '', satuan: s.id_satuan, isi: angka(s.isi_satuan_dasar), jumlah: '', beli: terakhir[id] ? String(terakhir[id].harga) : '', tanggal: hariIni };
  };
  const [f, setF] = useState(() => mulai(awal));
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  const id = useRef('');
  const set = (x: Partial<typeof f>) => { setF((a) => ({ ...a, ...x })); setPesan(''); };
  const p = barang.find((x) => x.id_produk === f.p)!;
  const s = p.satuan.find((x) => x.id_satuan === f.satuan) ?? p.satuan[0];
  const isi = s.isi_satuan_dasar > 1 ? pnum(f.isi) : 1;
  const tambah = (pnum(f.jumlah) || 0) * (isi || 0);

  function simpan() {
    const jumlah = pnum(f.jumlah);
    const beli = uang(f.beli);
    if (!(jumlah > 0) || !(beli > 0)) return setPesan('Jumlah dan harga beli wajib diisi.');
    if (!(isi > 0)) return setPesan(`Isi per ${s.nama_satuan} harus lebih dari 0.`);
    if (!f.pemasok.trim()) return setPesan('Nama pemasok wajib diisi.');
    if (!f.tanggal || f.tanggal > hariIni) return setPesan('Tanggal tidak boleh di masa depan.');
    id.current ||= crypto.randomUUID();
    kirim(() => catatBarangMasuk({ id: id.current, id_produk: f.p, id_satuan: s.id_satuan, jumlah, isi, harga_beli: beli, pemasok: f.pemasok, tanggal: f.tanggal }), {
      beres: (pakai) => {
        const n = pakai.reduce((a, x) => a + x.jumlah, 0);
        kabar(`${p.nama_produk} masuk ${num(tambah)} ${p.satuan_dasar}.${n ? ` ${num(n)} ${p.satuan_dasar} langsung dipakai untuk pesanan ${pakai.map((x) => x.kode).join(', ')} yang stoknya kurang.` : ''}`);
        router.replace(`/kelola/barang/${f.p}`);
      },
    });
  }
  return (
    <Layar judul="Catat barang masuk" kembali="/kelola" kaki={<button className="btn" onClick={simpan} disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan Barang Masuk'}</button>}>
      <div className="two">
        <div className="card">
          <CariPilih label="Barang" isi={f.p} ubah={(v) => { setF(mulai(v)); setPesan(''); }} opsi={barang.map((x) => ({ id: x.id_produk, nama: x.nama_produk, ket: x.kategori }))} />
          <Isian label="Pemasok" value={f.pemasok} ubah={(v) => set({ pemasok: v })} maxLength={80} list="daftar-pemasok" />
          <datalist id="daftar-pemasok">{pemasok.map((x) => <option key={x} value={x} />)}</datalist>
          <span className="lab">Satuan beli</span>
          <Opsi nama="Satuan beli" isi={s.id_satuan} ubah={(v) => set({ satuan: v, isi: angka(p.satuan.find((x) => x.id_satuan === v)!.isi_satuan_dasar) })}
            opsi={p.satuan.map((x) => [x.id_satuan, `Per ${x.nama_satuan}`, x.isi_satuan_dasar > 1 ? `Isi standar ${num(x.isi_satuan_dasar)} ${p.satuan_dasar}` : 'Satuan dasar'])} />
          {s.isi_satuan_dasar > 1 && <>
            <Isian label={`Isi per ${s.nama_satuan} (dalam ${p.satuan_dasar})`} inputMode="decimal" className="mono" value={f.isi} ubah={(v) => set({ isi: v })} />
            <p className="mut">Default dari master barang: {num(s.isi_satuan_dasar)} {p.satuan_dasar}. Ubah bila isi kemasan dari pemasok berbeda (misalnya 20 atau 30).</p>
          </>}
        </div>
        <div className="card">
          <div className="g2">
            <Isian label={`Jumlah (${s.nama_satuan})`} inputMode="decimal" value={f.jumlah} ubah={(jumlah) => set({ jumlah })} placeholder="Contoh: 2" />
            <Isian label={`Harga beli / ${p.satuan_dasar}`} inputMode="numeric" value={f.beli} ubah={(beli) => set({ beli })} maxLength={15} />
          </div>
          <Isian label="Tanggal masuk" type="date" max={hariIni} value={f.tanggal} ubah={(tanggal) => set({ tanggal })} />
          <Kotak c="ok" b={`Stok bertambah +${num(tambah)} ${p.satuan_dasar}`}>Dicatat sebagai batch baru supaya urutan FIFO dan umur stok terhitung.</Kotak>
          <Salah p={pesan} />
        </div>
      </div>
    </Layar>
  );
}
