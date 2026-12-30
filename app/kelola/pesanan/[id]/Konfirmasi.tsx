'use client';
import { useState } from 'react';
import { Gambar, Ikon, Kotak, Kv, Layar, Pil, TombolWa } from '@/komponen/Dasar';
import { Isian, Ruas, Salah } from '@/komponen/Isian';
import { useKirim } from '@/komponen/useKirim';
import { inisial, km, num, pnum, rp } from '@/lib/format';
import { AMBIL, BAYAR, labelSatuan, linkPeta, waLink } from '@/lib/toko';
import type { Nota } from '@/lib/tipe';
import { setujuiPesanan, tolakPesanan } from './aksi';

export default function Konfirmasi({ o, stok, toko, tempoAwal, umur }: { o: Nota; stok: Record<string, number>; toko: string; tempoAwal: string; umur: number }) {
  const [f, setF] = useState({ bayar: o.metode_bayar, ambil: o.cara_ambil, ongkir: String(o.ongkir), tempo: tempoAwal, proyek: '', lunas: 'belum' as 'belum' | 'sudah', ref: '' });
  const [jumlah, setJumlah] = useState<Record<string, string>>(Object.fromEntries(o.detail.map((d) => [d.id_detail, num(d.jumlah).replace(/\./g, '')])));
  const [sesuaikan, setSesuaikan] = useState(false);
  const [tolak, setTolak] = useState(false);
  const [alasan, setAlasan] = useState('');
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  const set = (x: Partial<typeof f>) => { setF((a) => ({ ...a, ...x })); setPesan(''); };

  const barang = o.detail.map((d) => { const q = pnum(jumlah[d.id_detail]) || 0; return { ...d, q, dasar: q * d.isi_satuan }; });
  const perlu: Record<string, number> = {};
  for (const x of barang) perlu[x.id_produk] = (perlu[x.id_produk] ?? 0) + x.dasar;
  const kurang = Object.keys(perlu).filter((id) => perlu[id] > (stok[id] ?? 0)).length;
  const total = barang.reduce((a, x) => a + Math.round(x.harga_satuan * x.q), 0);
  const ongkir = f.ambil === 'dibawa' ? 0 : pnum(f.ongkir);
  const berubah = f.bayar !== o.metode_bayar || f.ambil !== o.cara_ambil || ongkir !== o.ongkir || barang.some((x) => x.q !== x.jumlah);
  const nama = o.nama_pemesan;

  function setujui() {
    if (barang.some((x) => !(x.q > 0))) return setPesan('Jumlah barang harus lebih dari 0.');
    if (!(ongkir >= 0)) return setPesan('Ongkos kirim tidak valid.');
    if (f.bayar === 'bon' && !f.tempo) return setPesan('Isi tanggal jatuh tempo bon.');
    kirim(() => setujuiPesanan({
      id: o.id_pesanan, bayar: f.bayar, ambil: f.ambil, ongkir: Math.round(ongkir), tempo: f.bayar === 'bon' ? f.tempo : null, proyek: f.proyek,
      lunas: f.bayar !== 'bon' && f.lunas === 'sudah', ref: f.ref, barang: barang.map((x) => ({ id_detail: x.id_detail, jumlah: x.q })),
    }));
  }
  function kirimTolak() {
    if (!alasan.trim()) return setPesan('Alasan wajib diisi.');
    kirim(() => tolakPesanan(o.id_pesanan, alasan), { sukses: 'Pesanan ditolak' });
  }

  const waPenerima = o.wa_penerima && (
    <><Kv k="WA Penerima" v={o.wa_penerima} />
      {o.wa_penerima === o.no_wa ? <p className="mut">Sama dengan nomor WA pemesan.</p>
        : <TombolWa c="sm" href={waLink(o.wa_penerima, `Halo, ini ${toko} terkait pengiriman pesanan ${o.kode}.`)}>Chat WA Penerima</TombolWa>}</>
  );
  return (
    <Layar judul={o.kode} kembali="/kelola/pesanan" kaki={tolak
      ? <div className="pair"><button className="btn sec" onClick={() => { setTolak(false); setPesan(''); }}>Batal</button><button className="btn dgf" onClick={kirimTolak} disabled={sibuk}>Tolak Pesanan</button></div>
      : <><button className="btn dg" onClick={() => setTolak(true)} disabled={sibuk}>Tolak dengan Alasan</button><button className="btn" onClick={setujui} disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Setujui Pesanan'}</button></>}>
      <div className="two">
        <div className="stk">
          <div className="card">
            <div className="ct">
              <div className="ct"><span className="av">{inisial(nama)}</span><div><b>{nama}</b><p className="mut num">{o.no_wa}</p></div></div>
              <Pil c="p-warn">{umur < 1 ? 'baru saja' : `${Math.floor(umur)} jam lalu`}</Pil>
            </div>
            <TombolWa c="sm" href={waLink(o.no_wa, `Halo ${nama}, ini ${toko} soal pesanan ${o.kode}.`)}>Chat WA Pembeli</TombolWa>
          </div>
          <div className="card">
            <div className="ct"><b>Pilihan pembeli</b><span className="mut">dari website</span></div>
            <Kv teks k="Cara pengiriman" v={AMBIL[o.cara_ambil]} /><Kv teks k="Metode pembayaran" v={BAYAR[o.metode_bayar]} />
            {o.cara_ambil !== 'dibawa' && (
              <div className="pinrow"><Ikon n="pin" /><span><b>{o.alamat_kirim}</b>
                {o.patokan && <><br /><span className="mut">Patokan: {o.patokan}</span></>}
                {o.jarak_km != null && <><br /><span className="mut num">±{km(o.jarak_km)} km dari {toko}</span></>}
              </span></div>
            )}
            {waPenerima}
            {o.cara_ambil !== 'dibawa' && o.lat != null && o.lng != null && <a className="btn sec sm" href={linkPeta(o.lat, o.lng)} target="_blank" rel="noopener noreferrer"><Ikon n="pin" />Buka peta</a>}
            {o.catatan && <div className="box mut"><span>Catatan pembeli</span><b className="tx">{o.catatan}</b></div>}
          </div>
          <div className="card">
            <div className="ct"><b>Barang dipesan</b><span className="mut">{barang.length} barang</span></div>
            {barang.map((x) => {
              const ada = stok[x.id_produk] ?? 0;
              const butuh = perlu[x.id_produk];
              const cukup = butuh <= ada;
              return (
                <div className="li" key={x.id_detail}>
                  <div className="top"><Gambar p={x} />
                    <div className="n">{x.nama_produk}<p className="mut num">{num(x.q)} {labelSatuan(x.nama_satuan, x.isi_satuan, x.satuan_dasar)}{x.isi_satuan > 1 && ` = ${num(x.dasar)} ${x.satuan_dasar}`}</p></div>
                    <Pil c={cukup ? 'p-ok' : 'p-bad'}>{cukup ? 'Stok cukup' : 'Stok kurang'}</Pil>
                  </div>
                  {x.catatan && <div className="cn">Catatan: {x.catatan}</div>}
                  <div className="cmp"><span>Dipesan <b className="num">{num(butuh)} {x.satuan_dasar}</b></span><span>Stok gudang <b className={`num${cukup ? '' : ' t-bad'}`}>{num(ada)} {x.satuan_dasar}</b></span></div>
                  {!cukup && <Kotak c="warn" b={`Stok gudang: ${num(ada)} ${x.satuan_dasar} · kurang ${num(butuh - ada)} ${x.satuan_dasar}`}>Ambil dari rekanan/pemasok. Pesanan tetap bisa disetujui.</Kotak>}
                  <div className="bot"><span className="mut num">{rp(x.harga_satuan)} × {num(x.q)}</span><b>{rp(x.harga_satuan * x.q)}</b></div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="stk">
          {kurang > 0 && <Kotak c="warn" b={`${kurang} barang stoknya kurang`}>Tetap bisa disetujui. Ambil dari rekanan/pemasok, lalu catat di Barang Masuk.</Kotak>}
          <div className="card">
            <Kv k="Total barang" v={rp(total)} />
            <Kv k={`Ongkos kirim${f.ambil === 'dibawa' ? ' (ambil di toko)' : o.jarak_km != null ? ` · ±${km(o.jarak_km)} km` : ''}`} v={rp(ongkir || 0)} />
            <Kv tot k="TOTAL YANG HARUS DIBAYAR" v={rp(total + (ongkir || 0))} />
            <p className="mut">{berubah ? 'Sudah disesuaikan pemilik toko.' : 'Ongkos kirim dihitung sistem dari jumlah belanja dan jarak.'}{f.bayar !== o.metode_bayar && ` Pembayaran: ${BAYAR[f.bayar]}.`}</p>
          </div>
          {f.bayar === 'bon' ? (
            <div className="card"><div className="ct"><b>Pembayaran: Bon</b></div><p className="mut">Masuk ke bon pelanggan, dibayar sesuai jatuh tempo.</p></div>
          ) : (
            <div className="card">
              <div className="ct"><b>Status pembayaran saat ini</b><span className="mut">{BAYAR[f.bayar]}</span></div>
              <Ruas nama="Status pembayaran" isi={f.lunas} ubah={(lunas) => set({ lunas })} opsi={[['belum', 'Belum dibayar'], ['sudah', 'Sudah dibayar']]} />
              {f.lunas === 'sudah' && f.bayar === 'transfer' && <Isian label="Nomor referensi transfer" opsional className="mono" value={f.ref} ubah={(ref) => set({ ref })} maxLength={60} />}
              <p className="mut">{f.lunas === 'sudah' ? 'Uang langsung tercatat masuk kas hari ini.' : 'Stok tetap dipotong saat disetujui. Uang baru masuk kas setelah pembayaran dikonfirmasi di nota.'}</p>
            </div>
          )}
          <div className="card">
            <button className="adjh" onClick={() => setSesuaikan(!sesuaikan)} aria-expanded={sesuaikan}>
              <span className="l"><b>Sesuaikan rincian / ongkir</b><span>Opsional · ubah jumlah, ongkir, atau ganti ke Bon setelah konfirmasi WA</span></span><span className="pm">{sesuaikan ? '−' : '+'}</span>
            </button>
            {sesuaikan && (
              <div className="stk">
                {barang.map((x) => <Isian key={x.id_detail} label={`${x.nama_produk} (${x.nama_satuan})`} inputMode="decimal" value={jumlah[x.id_detail]} ubah={(v) => { setJumlah({ ...jumlah, [x.id_detail]: v }); setPesan(''); }} />)}
                <Isian label="Ongkos kirim (Rp)" inputMode="numeric" className="mono" value={f.ongkir} ubah={(v) => set({ ongkir: v })} />
                <span className="lab">Pembayaran</span>
                <Ruas nama="Pembayaran" isi={f.bayar} ubah={(bayar) => set({ bayar })} opsi={[['tunai', 'Tunai'], ['transfer', 'Transfer'], ['bon', 'Bon']]} />
                {f.bayar === 'bon' && <>
                  <Isian label="Nama proyek" opsional value={f.proyek} ubah={(proyek) => set({ proyek })} maxLength={80} placeholder="Misalnya: Rumah Pak Budi" />
                  <Isian label="Jatuh tempo bon" type="date" value={f.tempo} ubah={(tempo) => set({ tempo })} />
                </>}
                <span className="lab">Pengiriman</span>
                <Ruas nama="Pengiriman" isi={f.ambil} ubah={(ambil) => set({ ambil })} opsi={[['diantar', 'Diantar'], ['titip', 'Titip'], ['dibawa', 'Ambil']]} />
              </div>
            )}
          </div>
          {tolak && <div className="card"><Isian label="Alasan menolak" value={alasan} ubah={(v) => { setAlasan(v); setPesan(''); }} maxLength={200} placeholder="Misalnya: pembeli membatalkan" autoFocus /></div>}
          <Salah p={pesan} />
        </div>
      </div>
    </Layar>
  );
}
