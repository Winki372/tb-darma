'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Kv, Layar } from '@/komponen/Dasar';
import { Cari, Isian, Pilih, Ruas, Salah, Tambah } from '@/komponen/Isian';
import { kabar } from '@/komponen/Kabar';
import { useKirim } from '@/komponen/useKirim';
import { cocok, num, pnum, rp } from '@/lib/format';
import { labelSatuan, PESAN_WA, waSah } from '@/lib/toko';
import type { Barang, Pelanggan } from '@/lib/tipe';
import { pelangganBaru, simpanPenjualan, type IsiPenjualan } from './aksi';

type Baris = { p: string; s: string; teks: string };
const SEKALI = 40;

export default function Kasir({ barang, pelanggan, tempoAwal }: { barang: Barang[]; pelanggan: Pelanggan[]; tempoAwal: string }) {
  const [baris, setBaris] = useState<Baris[]>([]);
  const [tab, setTab] = useState<'pilih' | 'rincian'>('pilih');
  const [q, setQ] = useState('');
  const [kat, setKat] = useState('Semua');
  const [batas, setBatas] = useState(SEKALI);
  const [ganti, setGanti] = useState(false);
  const [baru, setBaru] = useState<{ nama: string; wa: string; tipe: string } | null>(null);
  const [f, setF] = useState({ jenis: 'umum' as 'umum' | 'pel', pel: pelanggan[0]?.id_pelanggan ?? '', proyek: '', bayar: 'tunai' as IsiPenjualan['bayar'], ambil: 'dibawa' as IsiPenjualan['ambil'], tempo: tempoAwal, ongkir: '', alamat: '' });
  const [selesai, setSelesai] = useState<{ id: string; total: number } | null>(null);
  const kotakCari = useRef<HTMLElement>(null);
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  const id = useRef(''); // penjualan yang sama tidak tersimpan dua kali
  const set = (x: Partial<typeof f>) => { setF((a) => ({ ...a, ...x })); setPesan(''); };

  const produk = (x: string) => barang.find((p) => p.id_produk === x)!;
  const satuan = (b: Baris) => { const p = produk(b.p); return p.satuan.find((s) => s.id_satuan === b.s) ?? p.satuan[0]; };
  const jml = (b: Baris) => pnum(b.teks) || 0;
  const terpakai = (p: string, kecuali = -1) => baris.reduce((a, b, i) => (b.p === p && i !== kecuali ? a + jml(b) * satuan(b).isi_satuan_dasar : a), 0);
  const total = baris.reduce((a, b) => a + Math.round(satuan(b).harga_jual * jml(b)), 0);
  const ongkir = f.ambil === 'diantar' ? pnum(f.ongkir) : 0;
  const pembeli = f.jenis === 'pel' ? pelanggan.find((c) => c.id_pelanggan === f.pel) : undefined;
  const cukup = (p: Barang, butuh: number, sudah: number) => {
    if (butuh + sudah <= p.stok_jual) return true;
    kabar(`Stok ${p.nama_produk} tidak cukup. Sisa ${num(Math.max(0, p.stok_jual - sudah))} ${p.satuan_dasar}.`);
    return false;
  };
  const ubahBaris = (i: number, x: Partial<Baris>) => { setBaris(baris.map((b, j) => (j === i ? { ...b, ...x } : b))); setPesan(''); };

  /** Jumlah diketik langsung di daftar barang. Dikosongkan = barang batal dicatat. */
  function ketik(p: Barang, i: number, teks: string) {
    if (i >= 0) return teks.trim() ? ubahBaris(i, { teks }) : setBaris(baris.filter((_, j) => j !== i));
    if (teks.trim()) { setBaris([...baris, { p: p.id_produk, s: p.satuan[0].id_satuan, teks }]); setPesan(''); }
  }
  function satuanLain(p: Barang) {
    const sisa = p.satuan.find((s) => !baris.some((b) => b.p === p.id_produk && b.s === s.id_satuan));
    if (sisa && cukup(p, sisa.isi_satuan_dasar, terpakai(p.id_produk))) setBaris([...baris, { p: p.id_produk, s: sisa.id_satuan, teks: '1' }]);
  }
  function tambahKurang(i: number, d: number) {
    const b = baris[i];
    const n = jml(b) + d;
    if (n <= 0) return setBaris(baris.filter((_, j) => j !== i));
    if (d > 0 && !cukup(produk(b.p), n * satuan(b).isi_satuan_dasar, terpakai(b.p, i))) return;
    ubahBaris(i, { teks: angka(n) });
  }
  function gantiSatuan(i: number, s: string) {
    const p = produk(baris[i].p);
    const isi = p.satuan.find((x) => x.id_satuan === s)!.isi_satuan_dasar;
    if (cukup(p, jml(baris[i]) * isi, terpakai(p.id_produk, i))) ubahBaris(i, { s });
  }

  function simpan(tetap = false) {
    if (!baris.length) return setPesan('Tambahkan minimal satu barang.');
    if (baris.some((b) => !(jml(b) > 0))) return setPesan('Jumlah barang harus lebih dari 0.');
    for (const b of baris) if (terpakai(b.p) > produk(b.p).stok_jual) return setPesan(`Stok tidak cukup: ${produk(b.p).nama_produk} (sisa ${num(produk(b.p).stok_jual)} ${produk(b.p).satuan_dasar}).`);
    if (f.bayar === 'bon' && !pembeli) return setPesan('Bon wajib memilih pelanggan, bukan Pembeli umum.');
    if (f.bayar === 'bon' && !f.tempo) return setPesan('Jatuh tempo bon wajib diisi.');
    if (f.ambil === 'titip' && !pembeli) return setPesan('Titipan wajib memilih pelanggan.');
    if (f.ambil === 'diantar' && !f.alamat.trim()) return setPesan('Alamat kirim wajib diisi untuk barang diantar.');
    if (!(ongkir >= 0)) return setPesan('Ongkos kirim tidak valid.');
    id.current ||= crypto.randomUUID();
    kirim(() => simpanPenjualan({
      id: id.current, id_pelanggan: pembeli?.id_pelanggan ?? '', proyek: f.proyek, bayar: f.bayar, ambil: f.ambil, alamat: f.alamat, ongkir: Math.round(ongkir),
      tempo: f.bayar === 'bon' ? f.tempo : null, barang: baris.map((b) => ({ id_satuan: b.s, jumlah: jml(b) })),
    }, tetap), {
      beres: (idNota) => { setSelesai({ id: idNota, total }); setBaris([]); setQ(''); id.current = ''; },
    });
  }
  function simpanPelanggan() {
    if (!baru!.nama.trim()) return setPesan('Nama pelanggan wajib diisi.');
    if (baru!.wa.trim() && !waSah(baru!.wa)) return setPesan(PESAN_WA);
    kirim(() => pelangganBaru(baru!), { sukses: `Pelanggan ${baru!.nama.trim()} ditambahkan`, beres: (pel) => { set({ jenis: 'pel', pel }); setBaru(null); setGanti(false); } });
  }

  const daftar = barang.filter((p) => (kat === 'Semua' || p.kategori === kat) && cocok(p.nama_produk, q));
  const kategori = ['Semua', ...[...new Set(barang.map((p) => p.kategori))].sort()];
  const kurangPelanggan = !pembeli && (f.bayar === 'bon' || f.ambil === 'titip');
  const tombol = (c = '') => <button className={`btn ${c}`} onClick={() => simpan()} disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan Penjualan'}</button>;
  const semua = rp(total + (ongkir || 0));
  const biasa = f.bayar === 'tunai' && f.ambil === 'dibawa'; // paling sering: dibayar tunai dan langsung dibawa

  const kaki = tab === 'rincian'
    ? <div className="subbar"><div className="l"><span>{baris.length} barang</span><b>{semua}</b></div>{tombol()}</div>
    : baris.length
      ? biasa
        ? <><Salah p={pesan} /><div className="flex gap-2"><button className="btn sec w-auto! flex-none" onClick={() => setTab('rincian')}>Bon / Antar</button><button className="btn px-2!" onClick={() => simpan(true)} disabled={sibuk}>{sibuk ? 'Menyimpan…' : `Simpan Tunai ${semua}`}</button></div></>
        : <button className="cartbar" onClick={() => setTab('rincian')}><span className="l"><b>{baris.length} barang · {semua}</b><span>Atur satuan, jumlah, dan bayar</span></span><span className="go">Lanjut Bayar →</span></button>
      : selesai
        ? <div className="box ok" role="status"><b>Tersimpan · {rp(selesai.total)}</b><span>Stok dan kas sudah diperbarui. <Link className="lnk" href={`/kelola/nota/${selesai.id}`}>Lihat nota</Link></span></div>
        : <div className="cartbar idle"><span className="l"><b>0 barang</b><span>Ketik jumlah di samping nama barang</span></span></div>;

  return (
    <Layar judul="Kasir · Catat penjualan" kembali="/kelola" kaki={kaki} kakiKhusus="pos-ft">
      <div className={`pos t-${tab}`}>
        <div className="ptabs o0"><Ruas nama="Langkah" isi={tab} ubah={setTab} opsi={[['pilih', 'Pilih Barang'], ['rincian', `Rincian (${baris.length})`]]} /></div>
        <section className="pos-cat o2" ref={kotakCari}>
          <Cari isi={q} ubah={(v) => { setQ(v); setBatas(SEKALI); }} placeholder="Ketik nama barang..." aria-label="Cari barang kasir" />
          <div className="chips">{kategori.map((k) => <button key={k} className={`chip ${k === kat ? 'on' : ''}`} aria-pressed={k === kat} onClick={() => { setKat(k); setBatas(SEKALI); }}>{k}</button>)}</div>
          {daftar.length > 0 && <p className="mut">Yang paling sering terjual ada di atas. Ketik jumlahnya, lalu simpan.</p>}
          {daftar.length ? (
            <div className="lst">
              {daftar.slice(0, batas).map((p) => {
                const milik = baris.map((b, i) => ({ b, i })).filter((x) => x.b.p === p.id_produk);
                const lebih = terpakai(p.id_produk) > p.stok_jual;
                const habis = p.stok_jual <= 0;
                return (
                  <div className={`kr${milik.length ? ' on' : ''}${habis ? ' habis' : ''}`} key={p.id_produk}>
                    <div className="l"><b>{p.nama_produk}</b><span className={lebih || p.stok_jual < p.stok_minimum ? 't-warn' : ''}>{habis ? 'Stok habis' : lebih ? `Stok hanya ${num(p.stok_jual)} ${p.satuan_dasar}` : `Stok ${num(p.stok_jual)} ${p.satuan_dasar}`}</span></div>
                    {(milik.length ? milik : [{ b: { p: p.id_produk, s: p.satuan[0].id_satuan, teks: '' }, i: -1 }]).map(({ b, i }, n) => {
                      const s = satuan(b);
                      return (
                        <div className="b" key={n}>
                          <div className="units">
                            {p.satuan.length > 1 && i >= 0
                              ? p.satuan.map((x) => <button key={x.id_satuan} className={x === s ? 'on' : ''} aria-pressed={x === s} onClick={() => gantiSatuan(i, x.id_satuan)}>{x.nama_satuan} {rp(x.harga_jual)}</button>)
                              : <span className="mut num">{rp(s.harga_jual)} /{s.nama_satuan}</span>}
                          </div>
                          <Tambah kecil kurang={() => i >= 0 && tambahKurang(i, -1)} tambah={() => (i >= 0 ? tambahKurang(i, 1) : !habis && ketik(p, -1, '1'))}>
                            <input className="qin" inputMode="decimal" placeholder="0" disabled={habis} aria-label={`Jumlah ${p.nama_produk}${n ? ' ' + s.nama_satuan : ''}`} value={b.teks} onChange={(e) => ketik(p, i, e.target.value)}
                              onKeyDown={(e) => { if (e.key === 'Enter') { setQ(''); kotakCari.current?.querySelector('input')?.focus(); } }} />
                          </Tambah>
                        </div>
                      );
                    })}
                    {milik.length > 0 && milik.length < p.satuan.length && <button className="lnk" onClick={() => satuanLain(p)}>+ satuan lain</button>}
                  </div>
                );
              })}
            </div>
          ) : <div className="empty">Barang tidak ditemukan.</div>}
          {daftar.length > batas && <button className="btn sec sm" onClick={() => setBatas(batas + SEKALI)}>Tampilkan lebih banyak</button>}
        </section>
        <aside className="pos-panel">
          <div className="o1 stk">
            <div className="pembeli">
              <div className="l"><span>Pembeli</span><b>{pembeli ? pembeli.nama + (f.proyek ? ' · ' + f.proyek : '') : 'Pembeli umum'}</b></div>
              <button className="btn sec sm" onClick={() => { setGanti(!ganti); setBaru(null); }}>{ganti ? 'Selesai' : 'Ganti / + Pelanggan'}</button>
            </div>
            {ganti && (
              <div className="pedit">
                <Ruas nama="Jenis pembeli" isi={f.jenis} ubah={(jenis) => set({ jenis })} opsi={[['umum', 'Pembeli umum'], ['pel', 'Pelanggan']]} />
                {f.jenis === 'pel' && !baru && <>
                  {pelanggan.length > 0 && <Pilih label="Pelanggan" isi={f.pel} ubah={(pel) => set({ pel })} opsi={pelanggan.map((c) => [c.id_pelanggan, c.nama])} />}
                  <Isian label="Nama proyek" opsional value={f.proyek} ubah={(proyek) => set({ proyek })} maxLength={80} placeholder="Misalnya: Ruko A" />
                  <button className="lnk" onClick={() => setBaru({ nama: '', wa: '', tipe: 'mandor' })}>+ Pelanggan baru</button>
                </>}
                {f.jenis === 'pel' && baru && (
                  <div className="mf"><b>Pelanggan baru</b>
                    <Isian label="Nama" value={baru.nama} ubah={(nama) => { setBaru({ ...baru, nama }); setPesan(''); }} maxLength={60} placeholder="Nama pelanggan" />
                    <Isian label="Nomor WhatsApp" type="tel" value={baru.wa} ubah={(wa) => { setBaru({ ...baru, wa }); setPesan(''); }} maxLength={20} placeholder="08…" />
                    <Pilih label="Tipe" isi={baru.tipe} ubah={(tipe) => setBaru({ ...baru, tipe })} opsi={[['mandor', 'Mandor'], ['tukang', 'Tukang'], ['perorangan', 'Perorangan']]} />
                    <Salah p={pesan} />
                    <div className="pair"><button className="btn sec sm" onClick={() => { setBaru(null); setPesan(''); }}>Batal</button><button className="btn sm" onClick={simpanPelanggan} disabled={sibuk}>Simpan</button></div>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="card o3 rin">
            <div className="ct"><b>Daftar belanja</b><span className="mut">{baris.length} barang</span></div>
            {baris.length === 0 && <p className="mut">Belum ada barang. Ketik jumlah di samping nama barang.</p>}
            {baris.map((b, i) => {
              const p = produk(b.p);
              const s = satuan(b);
              return (
                <div className="li" key={b.p + b.s + i}>
                  <div className="top"><span className="n">{p.nama_produk}</span><button className="x" onClick={() => setBaris(baris.filter((_, j) => j !== i))} aria-label={`Hapus ${p.nama_produk}`}>×</button></div>
                  {p.satuan.length > 1 && <div className="units">{p.satuan.map((x) => <button key={x.id_satuan} className={x === s ? 'on' : ''} aria-pressed={x === s} onClick={() => gantiSatuan(i, x.id_satuan)}>{labelSatuan(x.nama_satuan, x.isi_satuan_dasar, p.satuan_dasar)}</button>)}</div>}
                  <div className="bot flex-wrap">
                    <Tambah kecil kurang={() => tambahKurang(i, -1)} tambah={() => tambahKurang(i, 1)}><input className="qin" inputMode="decimal" aria-label={`Rincian jumlah ${p.nama_produk}`} value={b.teks} onChange={(e) => ubahBaris(i, { teks: e.target.value })} /></Tambah>
                    <span className="mut num whitespace-nowrap">× {rp(s.harga_jual)}</span><b className="ml-auto">{rp(s.harga_jual * jml(b))}</b>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="card o4 rin">
            <span className="lab">Pembayaran</span>
            <Ruas nama="Pembayaran" isi={f.bayar} ubah={(bayar) => set({ bayar })} opsi={[['tunai', 'Tunai'], ['transfer', 'Transfer'], ['bon', 'Bon']]} />
            {f.bayar === 'bon' && <Isian label="Jatuh tempo bon" type="date" value={f.tempo} ubah={(tempo) => set({ tempo })} />}
            <span className="lab">Cara ambil</span>
            <Ruas nama="Cara ambil" isi={f.ambil} ubah={(ambil) => set({ ambil })} opsi={[['dibawa', 'Dibawa'], ['diantar', 'Diantar'], ['titip', 'Dititip']]} />
            {kurangPelanggan && (
              <div className="box warn" role="alert"><b>{f.bayar === 'bon' && f.ambil === 'titip' ? 'Bon dan titipan' : f.bayar === 'bon' ? 'Bon' : 'Titipan'} wajib memilih pelanggan</b>
                <span>Pembeli masih “Pembeli umum”. <button className="lnk" onClick={() => { set({ jenis: 'pel' }); setGanti(true); setTab('rincian'); }}>Pilih pelanggan</button></span></div>
            )}
            {f.ambil === 'diantar' && (
              <div className="g2">
                <Isian label="Ongkos kirim" inputMode="numeric" className="mono" placeholder="10000" value={f.ongkir} ubah={(v) => set({ ongkir: v })} maxLength={12} />
                <Isian label="Alamat kirim" placeholder="Alamat proyek" value={f.alamat} ubah={(alamat) => set({ alamat })} maxLength={250} />
              </div>
            )}
          </div>
          <div className="card o5 rin">
            <Kv k="Barang" v={rp(total)} />{ongkir > 0 && <Kv k="Ongkos kirim" v={rp(ongkir)} />}<Kv tot k="Total" v={semua} />
            {!baru && <Salah p={pesan} />}
            {tombol('lg pos-save')}
          </div>
        </aside>
      </div>
    </Layar>
  );
}
const angka = (n: number) => String(+n.toFixed(3)).replace('.', ',');
