import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: { default: 'Kelola toko', template: '%s · Kelola toko' }, robots: { index: false, follow: false } };

export default function LayoutKelola({ children }: { children: ReactNode }) {
  return children;
}
