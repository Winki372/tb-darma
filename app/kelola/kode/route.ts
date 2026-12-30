import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/lib/db';

/** Tujuan link di email "lupa kata sandi": menukar kode sekali pakai menjadi sesi. */
export async function GET(req: NextRequest) {
  const kode = req.nextUrl.searchParams.get('code');
  if (kode) {
    const s = await db();
    const { error } = await s.auth.exchangeCodeForSession(kode);
    if (!error) return NextResponse.redirect(new URL('/kelola/sandi-baru', req.url));
  }
  return NextResponse.redirect(new URL('/kelola/masuk?link=habis', req.url));
}
