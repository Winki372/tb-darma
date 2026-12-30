import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import './globals.css';
import Kabar from '@/komponen/Kabar';
import { Keranjang } from '@/komponen/Keranjang';

export const metadata: Metadata = {
  title: { default: 'TB Darma · Toko Bangunan', template: '%s · TB Darma' },
  description: 'Semen, paku, cat, keramik, dan bahan bangunan lain. Pesan dari website, dikonfirmasi lewat WhatsApp.',
  icons: { icon: '/logo.svg' },
};
export const viewport: Viewport = { themeColor: '#C2410C', width: 'device-width', initialScale: 1 };

export default function Akar({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body><Keranjang>{children}</Keranjang><Kabar /></body>
    </html>
  );
}
