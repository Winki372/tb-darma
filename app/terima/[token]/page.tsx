import type { Metadata } from 'next';
import { Kotak, Layar, Luar } from '@/komponen/Dasar';
import KertasSuratJalan from '@/komponen/KertasSuratJalan';
import { profil } from '@/lib/data';
import { dbPembeli } from '@/lib/db';
import { ambil } from '@/lib/pemilik';
import type { SuratJalan } from '@/lib/tipe';
import FormTerima from './FormTerima';

export const metadata: Metadata = { title: 'Tanda terima barang' };

function Langkah({ status }: { status: string }) {
  const isi = [['Surat jalan dibuat', 'done'], ['Sedang dikirim', status === 'dikirim' ? 'now' : 'done'], ['Diterima', status === 'diterima' ? 'done' : '']];
  return <div className="prog" role="list" aria-label="Status pengiriman">{isi.map(([t, c]) => <div key={t} className={c} role="listitem"><i />{t}</div>)}</div>;
}

// E1 · Tanda terima lewat link (tanpa login)
export default async function Terima({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [z, toko] = await Promise.all([/^[0-9a-f]{32}$/.test(token) ? ambil<SuratJalan | null>(dbPembeli().rpc('lihat_surat_jalan', { p_token: token })) : null, profil()]);
  if (!z) return <Luar><Layar judul={toko.nama_toko}><Kotak c="bad" b="Link tidak dikenali">Minta link baru ke toko.</Kotak></Layar></Luar>;
  if (z.status === 'batal') {
    return <Luar><Layar judul={toko.nama_toko}><h2 className="h2">Tanda terima barang</h2><Kotak c="bad" b="Surat jalan ini dibatalkan toko">Link tidak bisa dipakai untuk tanda tangan.</Kotak><KertasSuratJalan z={z} toko={toko} /></Layar></Luar>;
  }
  const isi = (
    <div className="stk">
      <div><h2 className="h2">Tanda terima barang</h2><p className="mut">Dari {toko.nama_toko} · tanpa login · hanya berisi surat jalan ini.</p></div>
      <Langkah status={z.status} />
      {z.status === 'diterima' && <Kotak c="ok" b="Terkunci · tanda terima tersimpan">Terima kasih. Halaman ini sekarang hanya bisa dilihat.</Kotak>}
      <KertasSuratJalan z={z} toko={toko} />
    </div>
  );
  return <Luar>{z.status === 'diterima' ? <Layar judul={toko.nama_toko} sempit>{isi}</Layar> : <FormTerima token={token} judul={toko.nama_toko}>{isi}</FormTerima>}</Luar>;
}
