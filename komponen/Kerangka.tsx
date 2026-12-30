import 'server-only';
import type { ReactNode } from 'react';
import { profil } from '@/lib/data';
import { hitunganMenu } from '@/lib/pemilik';
import { MenuBawah, MenuSamping } from './Menu';

/** Kerangka semua halaman pemilik. "menu" = tampilkan menu bawah (lima layar utama di HP). */
export default async function Kerangka({ menu, children }: { menu?: boolean; children: ReactNode }) {
  const [hitungan, p] = await Promise.all([hitunganMenu(), profil()]);
  return (
    <div className="app">
      <MenuSamping hitungan={hitungan} toko={p.nama_toko} />
      <main className="vp"><div className="scr">{children}{menu && <MenuBawah hitungan={hitungan} />}</div></main>
    </div>
  );
}
