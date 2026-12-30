import type { Metadata } from 'next';
import { Baris, Ikon, Layar, Pil } from '@/komponen/Dasar';
import Kerangka from '@/komponen/Kerangka';
import { inisial, kapital, rp } from '@/lib/format';
import { ambil, pemilik } from '@/lib/pemilik';
import type { Pelanggan } from '@/lib/tipe';
import Link from 'next/link';
import FormPelanggan from './FormPelanggan';

export const metadata: Metadata = { title: 'Pelanggan' };

// D8 · Pelanggan
export default async function HalamanPelanggan({ searchParams }: { searchParams: Promise<{ ubah?: string }> }) {
  const { ubah } = await searchParams;
  const s = await pemilik();
  const [daftar, bon] = await Promise.all([
    ambil<(Pelanggan & { pesanan: { count: number }[] })[]>(s.from('pelanggan').select('*,pesanan(count)').neq('tipe', 'umum').order('nama')),
    ambil<{ id_pelanggan: string; sisa: number }[]>(s.from('nota').select('id_pelanggan,sisa').eq('metode_bayar', 'bon').gt('sisa', 0)),
  ]);
  const sisa = (id: string) => bon.filter((b) => b.id_pelanggan === id).reduce((a, b) => a + b.sisa, 0);
  const dipilih = daftar.find((c) => c.id_pelanggan === ubah);
  return (
    <Kerangka><Layar judul="Pelanggan" kembali="/kelola/lainnya">
      <div className="two">
        {daftar.length ? (
          <div className="lst">
            {daftar.map((c) => {
              const b = sisa(c.id_pelanggan);
              return (
                <div className="flex items-center border-b border-stone-100 last:border-b-0" key={c.id_pelanggan}>
                  <Baris ke={`/kelola/bon/${c.id_pelanggan}`} depan={<span className="av">{inisial(c.nama)}</span>} t={c.nama}
                    s={`${kapital(c.tipe)}${c.no_wa ? ' · ' + c.no_wa : ''} · ${c.pesanan[0].count} transaksi`} v={b ? rp(b) : ''} vs={b ? <Pil c="p-warn">Sisa bon</Pil> : null} />
                  <Link className="icb" href={`/kelola/pelanggan?ubah=${c.id_pelanggan}`} prefetch={false} aria-label={`Ubah ${c.nama}`}><Ikon n="pen" /></Link>
                </div>
              );
            })}
          </div>
        ) : <div className="empty">Belum ada pelanggan.</div>}
        <FormPelanggan key={dipilih?.id_pelanggan ?? 'baru'} awal={dipilih} />
      </div>
    </Layar></Kerangka>
  );
}
