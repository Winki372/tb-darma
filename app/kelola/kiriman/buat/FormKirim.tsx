'use client';
import { useRef, useState, type ReactNode } from 'react';
import { Layar } from '@/komponen/Dasar';
import { Isian, Salah } from '@/komponen/Isian';
import { useKirim } from '@/komponen/useKirim';
import { num, pnum } from '@/lib/format';
import { buatSuratJalan } from './aksi';

export default function FormKirim({ judul, idPesanan, idDetail, alamat: awal, sisa, satuan, hariIni, children }: {
  judul: string; idPesanan: string; idDetail?: string; alamat: string; sisa?: number; satuan?: string; hariIni: string; children: ReactNode;
}) {
  const titipan = sisa !== undefined;
  const [jumlah, setJumlah] = useState(titipan ? String(Math.min(10, sisa)).replace('.', ',') : '');
  const [tanggal, setTanggal] = useState(hariIni);
  const [sopir, setSopir] = useState('');
  const [alamat, setAlamat] = useState(awal);
  const { sibuk, pesan, setPesan, kirim } = useKirim();
  const id = useRef('');

  function simpan() {
    const q = pnum(jumlah);
    if (titipan && !(q > 0)) return setPesan('Jumlah harus lebih dari 0.');
    if (titipan && q > sisa) return setPesan(`Melebihi sisa titipan (${num(sisa)}).`);
    if (!alamat.trim()) return setPesan('Alamat kirim wajib diisi.');
    if (!tanggal) return setPesan('Tanggal kirim wajib diisi.');
    if (!sopir.trim()) return setPesan('Isi nama sopir dan kendaraan.');
    id.current ||= crypto.randomUUID();
    kirim(() => buatSuratJalan({ id: id.current, id_pesanan: idPesanan, id_detail: idDetail ?? null, jumlah: titipan ? q : null, tanggal, sopir, alamat }), { sukses: 'Surat jalan dibuat' });
  }
  const ubah = (f: (v: string) => void) => (v: string) => { f(v); setPesan(''); };
  return (
    <Layar judul={judul} kembali="/kelola/kiriman" kaki={<button className="btn" onClick={simpan} disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan dan Buat Surat Jalan'}</button>}>
      <div className="two">
        {children}
        <div className="card">
          {titipan && <><Isian label={`Jumlah dikirim sekarang (${satuan})`} inputMode="decimal" value={jumlah} ubah={ubah(setJumlah)} maxLength={12} /><p className="mut">Tidak bisa melebihi sisa titipan ({num(sisa)} {satuan}).</p></>}
          <Isian label="Alamat kirim" value={alamat} ubah={ubah(setAlamat)} maxLength={250} placeholder="Alamat proyek atau rumah" />
          <div className="g2">
            <Isian label="Tanggal kirim" type="date" value={tanggal} ubah={ubah(setTanggal)} />
            <Isian label="Sopir & kendaraan" value={sopir} ubah={ubah(setSopir)} maxLength={80} placeholder="Mas Andi · mobil bak" />
          </div>
          <Salah p={pesan} />
        </div>
      </div>
    </Layar>
  );
}
