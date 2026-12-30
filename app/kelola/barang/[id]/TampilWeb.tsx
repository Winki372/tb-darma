'use client';
import { useKirim } from '@/komponen/useKirim';
import { Salah } from '@/komponen/Isian';
import { aturTampilWeb } from '../aksi';

export default function TampilWeb({ id, nama, tampil }: { id: string; nama: string; tampil: boolean }) {
  const { sibuk, pesan, kirim } = useKirim();
  return (
    <>
      <button className={`tg${tampil ? ' on' : ''}`} role="switch" aria-checked={tampil} disabled={sibuk}
        onClick={() => kirim(() => aturTampilWeb(id, !tampil), { sukses: tampil ? `${nama} disembunyikan dari pembeli` : `${nama} tampil di katalog website` })}>
        <span className="l"><b>Tampilkan di katalog website</b><span>{tampil ? 'Pembeli bisa melihat dan memesan barang ini.' : 'Disembunyikan dari pembeli. Kasir tetap bisa menjual.'}</span></span><span className="sw" />
      </button>
      <Salah p={pesan} />
    </>
  );
}
