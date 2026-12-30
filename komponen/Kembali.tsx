'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

/** Kembali ke layar sebelumnya. Kalau halaman dibuka langsung dari link, pergi ke alamat "ke". */
export default function Kembali({ ke }: { ke: string }) {
  const router = useRouter();
  return (
    <Link className="icb" href={ke} prefetch={false} aria-label="Kembali"
      onClick={(e) => { if (window.__pindah) { e.preventDefault(); router.back(); } }}>
      <svg className="ik" aria-hidden="true"><use href="/ikon.svg#back" /></svg>
    </Link>
  );
}
