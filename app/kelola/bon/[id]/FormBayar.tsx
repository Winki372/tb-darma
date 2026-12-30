'use client';
import { useRef, useState, type ReactNode } from 'react';
import { Kotak, Layar } from '@/komponen/Dasar';
import { Isian, Pilih, Ruas, Salah } from '@/komponen/Isian';
import { kabar } from '@/komponen/Kabar';
import { useKirim } from '@/komponen/useKirim';
import { rp, uang } from '@/lib/format';
import { bayarBon } from './aksi';

export default function FormBayar({ nama, idPelanggan, sisa, pilihan, nota, tagih, ringkasan, riwayat }: {
  nama: string; idPelanggan: string; sisa: number; pilihan: string; nota: { id: string; kode: string; proyek: string; sisa: number }[]; tagih: ReactNode; ringkasan: ReactNode; riwayat: ReactNode;
}) {
  const [untuk, setUntuk] = useState(pilihan);
  const [teks, setTeks] = useState('');
  const [metode, setMetode] = useState<'tunai' | 'transfer'>('transfer');
  const [ref, setRef] = useState('');
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  const id = useRef(''); // pembayaran yang sama tidak tercatat dua kali
  const satu = nota.find((o) => o.id === untuk);
  const batas = satu ? satu.sisa : sisa;
  const jumlah = uang(teks);

  function simpan() {
    if (!(jumlah > 0)) return setPesan('Isi jumlah pembayaran.');
    if (jumlah > batas) return setPesan(`Melebihi sisa ${satu ? 'nota ' + satu.kode : 'bon'} (${rp(batas)}).`);
    id.current ||= crypto.randomUUID();
    kirim(() => bayarBon({ id: id.current, id_pelanggan: idPelanggan, id_pesanan: satu?.id ?? '', jumlah, metode, ref }), {
      beres: (n) => { kabar(n ? `Pembayaran ${rp(jumlah)} tercatat` : 'Pembayaran tadi sudah tercatat, jadi tidak dicatat dua kali'); id.current = ''; setTeks(''); setRef(''); if (satu && jumlah === satu.sisa) setUntuk(''); },
    });
  }
  return (
    <Layar judul={nama} kembali="/kelola/bon" kaki={sisa > 0 && <>{tagih}<button className="btn" onClick={simpan} disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Catat Pembayaran'}</button></>}>
      {ringkasan}
      <div className="two">
        {riwayat}
        <div className="stk">
          {sisa > 0 ? (
            <div className="card">
              <div className="ct"><b>Catat cicilan / pembayaran</b><span className="mut">sisa <span className="num">{rp(sisa)}</span></span></div>
              <Pilih label="Bayar untuk" isi={satu ? untuk : ''} ubah={(v) => { setUntuk(v); setPesan(''); }} opsi={[['', 'Semua bon (nota paling lama dulu)'], ...nota.map((o): [string, string] => [o.id, `${o.kode} · ${o.proyek || 'tanpa proyek'} (sisa ${rp(o.sisa)})`])]} />
              <div className="inrow items-end">
                <div className="flex-1"><Isian label="Jumlah bayar" className="mono" inputMode="numeric" placeholder="Contoh: 2000000" value={teks} ubah={(v) => { setTeks(v); setPesan(''); }} maxLength={15} /></div>
                <button type="button" className="btn sec" onClick={() => { setTeks(String(batas)); setPesan(''); }}>Bayar Lunas</button>
              </div>
              <p className="mut num">{jumlah ? rp(jumlah) : '–'}</p>
              <Ruas nama="Metode" isi={metode} ubah={setMetode} opsi={[['tunai', 'Tunai'], ['transfer', 'Transfer']]} />
              {metode === 'transfer' && <Isian label="Nomor referensi" opsional className="mono" value={ref} ubah={setRef} maxLength={60} />}
              <p className="mut">{satu ? 'Pembayaran dicatat ke nota ini saja. Boleh kurang dari sisa untuk cicilan.' : 'Pembayaran melunasi nota paling lama dulu. Boleh kurang dari total untuk cicilan.'}</p>
              <Salah p={pesan} />
            </div>
          ) : <Kotak c="ok" b="Semua nota lunas" />}
        </div>
      </div>
    </Layar>
  );
}
