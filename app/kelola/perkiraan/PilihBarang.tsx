'use client';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import CariPilih from '@/komponen/CariPilih';

export default function PilihBarang({ isi, opsi }: { isi: string; opsi: { id: string; nama: string; ket: string }[] }) {
  const router = useRouter();
  const [memuat, mulai] = useTransition();
  return <CariPilih label={memuat ? 'Menghitung…' : 'Barang'} isi={isi} opsi={opsi} ubah={(v) => mulai(() => router.replace(`/kelola/perkiraan?barang=${v}`))} />;
}
