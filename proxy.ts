import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const BEBAS = ['/kelola/masuk', '/kelola/lupa-sandi', '/kelola/kode'];

/** Penjaga pintu /kelola: memperbarui sesi login dan menolak yang bukan pemilik.
 *  Database tetap memeriksa ulang (Row Level Security), jadi ini bukan satu-satunya pengaman. */
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const s = createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_KEY!, {
    cookieOptions: { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production' },
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (baru, headers) => {
        baru.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        baru.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => res.headers.set(k, v));
      },
    },
  });
  const { data } = await s.auth.getClaims();
  const pemilik = data?.claims.app_metadata?.peran === 'pemilik';
  const jalur = req.nextUrl.pathname;

  let tujuan = '';
  if (!pemilik && !BEBAS.includes(jalur)) tujuan = '/kelola/masuk';
  if (pemilik && jalur === '/kelola/masuk') tujuan = '/kelola';
  if (!tujuan) return res;

  const alih = NextResponse.redirect(new URL(tujuan, req.url));
  res.cookies.getAll().forEach((c) => alih.cookies.set(c));
  return alih;
}

export const config = { matcher: ['/kelola', '/kelola/:path*'] };
