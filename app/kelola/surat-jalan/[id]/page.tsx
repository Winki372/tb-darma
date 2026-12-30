import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { Ikon, Kotak, Layar, Pil, TombolWa } from '@/komponen/Dasar';
import KertasSuratJalan from '@/komponen/KertasSuratJalan';
import Kerangka from '@/komponen/Kerangka';
import { profil } from '@/lib/data';
import { ambil, pemilik } from '@/lib/pemilik';
import { teksSuratJalan, waLink } from '@/lib/toko';
import type { SuratJalan } from '@/lib/tipe';
import { CetakSuratJalan, SalinLink, UbahStatus } from './Tombol';

export const metadata: Metadata = { title: 'Surat jalan' };

// D9 · Surat jalan
export default async function HalamanSuratJalan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const s = await pemilik();
  const kunci = await ambil<{ token: string; pesanan: { pelanggan: { no_wa: string } } } | null>(s.from('surat_jalan').select('token,pesanan(pelanggan(no_wa))').eq('id_sj', id).maybeSingle());
  if (!kunci) notFound();
  const [z, toko, h] = await Promise.all([ambil<SuratJalan>(s.rpc('lihat_surat_jalan', { p_token: kunci.token })), profil(), headers()]);
  const wa = kunci.pesanan.pelanggan.no_wa;
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? '';
  const link = `${/^(localhost|127\.|192\.168\.)/.test(host) ? 'http' : 'https'}://${host}/terima/${kunci.token}`;
  const pesan = `Halo, ini surat jalan ${z.no_sj} dari ${toko.nama_toko} untuk ${z.pelanggan}. Saat barang tiba, mohon penerima membuka link ini lalu tanda tangan:\n${link}`;
  const jalan = z.status === 'dikirim';

  return (
    <Kerangka><Layar judul="Surat jalan" kembali="/kelola/kiriman"
      kaki={<><CetakSuratJalan />{z.status === 'diterima' && (wa || z.wa_penerima) && <TombolWa href={waLink(wa || z.wa_penerima, teksSuratJalan(z, toko))}>Kirim ke WhatsApp</TombolWa>}</>}>
      <div className="two">
        <div className="stk"><KertasSuratJalan z={z} toko={toko} /></div>
        <div className="stk">
          {jalan && (
            <div className="card tint tok">
              <div className="ct"><b>Link tanda terima</b><Pil c="p-info">Tanpa login</Pil></div>
              <div className="url"><Ikon n="link" /><span>{link}</span></div>
              <TombolWa href={waLink(z.wa_penerima || wa || toko.no_wa, pesan)}>{z.wa_penerima ? 'Kirim link ke WA Penerima' : 'Kirim link lewat WhatsApp'}</TombolWa>
              {z.wa_penerima && wa && z.wa_penerima !== wa && <TombolWa polos c="sm" href={waLink(wa, pesan)}>Kirim link ke WA Pemesan</TombolWa>}
              <div className="pair"><SalinLink link={link} /><a className="btn sec sm" href={`/terima/${kunci.token}`} target="_blank" rel="noopener"><Ikon n="link" />Buka link</a></div>
              <p className="mut">Link hanya membuka surat jalan ini dan terkunci setelah ditandatangani.</p>
            </div>
          )}
          {z.status === 'diterima' && <Kotak c="ok" b="Terkunci · sudah diterima">Tanda terima tersimpan dan tidak bisa diubah.</Kotak>}
          {jalan && <UbahStatus id={id} titipan={z.cara_ambil === 'titip'} />}
        </div>
      </div>
    </Layar></Kerangka>
  );
}
