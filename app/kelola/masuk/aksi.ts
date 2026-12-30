'use server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import type { Hasil } from '@/lib/hasil';

const PUTUS = 'Tidak tersambung ke server. Coba lagi.';

export async function masuk(email: string, sandi: string): Promise<Hasil> {
  const s = await db();
  const { data, error } = await s.auth.signInWithPassword({ email: String(email).trim(), password: String(sandi) });
  if (error?.status === 429) return { ok: false, pesan: 'Terlalu banyak percobaan. Tunggu beberapa menit.' };
  if (error && error.status !== 400) return { ok: false, pesan: PUTUS };
  if (error || data.user?.app_metadata?.peran !== 'pemilik') {
    if (data.session) await s.auth.signOut({ scope: 'local' });
    return { ok: false, pesan: 'Email atau kata sandi salah.' };
  }
  redirect('/kelola', 'replace');
}

export async function keluar() {
  const s = await db();
  await s.auth.signOut({ scope: 'local' });
  redirect('/kelola/masuk', 'replace');
}

export async function kirimLinkSandi(email: string): Promise<Hasil> {
  const h = await headers();
  const asal = h.get('origin') ?? `https://${h.get('host')}`;
  const s = await db();
  const { error } = await s.auth.resetPasswordForEmail(String(email).trim(), { redirectTo: `${asal}/kelola/kode` });
  if (error?.status === 429) return { ok: false, pesan: 'Link baru saja dikirim. Tunggu sebentar sebelum meminta lagi.' };
  if (error && !error.status) return { ok: false, pesan: PUTUS };
  // Jawabannya selalu sama supaya orang lain tidak bisa menebak email mana yang terdaftar.
  return { ok: true, data: null };
}

export async function gantiSandi(baru: string): Promise<Hasil> {
  if (typeof baru !== 'string' || baru.length < 10) return { ok: false, pesan: 'Kata sandi minimal 10 huruf.' };
  const s = await db();
  const { error } = await s.auth.updateUser({ password: baru });
  if (error?.code === 'same_password') return { ok: false, pesan: 'Kata sandi baru harus berbeda dari yang lama.' };
  if (error?.code === 'weak_password') return { ok: false, pesan: 'Kata sandi terlalu mudah ditebak. Pakai campuran huruf dan angka.' };
  if (error) return { ok: false, pesan: 'Kata sandi belum tersimpan. Minta link baru lalu coba lagi.' };
  await s.auth.signOut({ scope: 'others' }); // perangkat lain harus masuk ulang
  redirect('/kelola', 'replace');
}
