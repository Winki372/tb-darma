import type { NextConfig } from 'next';

const dev = process.env.NODE_ENV === 'development';
const supabase = process.env.SUPABASE_URL ?? '';

// Daftar alamat yang boleh dihubungi halaman ini. Selain ini diblokir browser.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://tile.openstreetmap.org ${supabase}`,
  "font-src 'self'",
  `connect-src 'self' https://nominatim.openstreetmap.org${dev ? ' ws:' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const rahasia = [
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  { key: 'Referrer-Policy', value: 'same-origin' },
];

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          // Peta OpenStreetMap wajib tahu asal situs, jadi tidak boleh "no-referrer" di sini.
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'geolocation=(self), camera=(), microphone=(), payment=()' },
        ],
      },
      // Halaman pemilik, link tanda terima, dan bukti pesanan tidak boleh muncul di Google.
      { source: '/kelola/:path*', headers: rahasia },
      { source: '/terima/:path*', headers: rahasia },
      { source: '/pesanan/:path*', headers: rahasia },
      { source: '/gambar/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000' }] },
      { source: '/ikon.svg', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000' }] },
    ];
  },
};

export default config;
