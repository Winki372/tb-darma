import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

function wajib(nama: 'SUPABASE_URL' | 'SUPABASE_KEY') {
  const isi = process.env[nama];
  if (!isi) throw new Error(`${nama} belum diisi. Salin .env.example menjadi .env.local lalu isi.`);
  // Pengaman: kunci rahasia tidak boleh dipakai di aplikasi ini.
  if (nama === 'SUPABASE_KEY' && (isi.startsWith('sb_secret_') || Buffer.from(isi.split('.')[1] ?? '', 'base64url').includes('"service_role"'))) throw new Error('Pakai publishable key, bukan secret key.');
  return isi;
}

export const opsiKuki = {
  httpOnly: true, // tidak bisa dibaca JavaScript di browser
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

/** Koneksi dengan sesi login pemilik (dari cookie). Dipakai halaman /kelola. */
export async function db() {
  const kuki = await cookies();
  return createServerClient(wajib('SUPABASE_URL'), wajib('SUPABASE_KEY'), {
    cookieOptions: opsiKuki,
    cookies: {
      getAll: () => kuki.getAll(),
      setAll: (baru) => {
        try {
          baru.forEach(({ name, value, options }) => kuki.set(name, value, options));
        } catch {
          // Halaman biasa tidak boleh menulis cookie. Sesi sudah diperbarui oleh proxy.ts.
        }
      },
    },
  });
}

/** Koneksi tanpa login. Hanya bisa melakukan hal yang boleh dilakukan pembeli. */
export function dbPembeli() {
  return createClient(wajib('SUPABASE_URL'), wajib('SUPABASE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
