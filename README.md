# TB Darma

Website toko bangunan: pembeli memesan lewat website lalu WhatsApp, pemilik mengelola pesanan, stok, kiriman, dan bon di `/kelola`.

Next.js · Tailwind CSS · Supabase (PostgreSQL, Auth, Storage) · Leaflet + OpenStreetMap

## Menjalankan

```bash
npm install
cp .env.example .env.local   # lalu isi SUPABASE_URL dan SUPABASE_KEY
npm run dev
```

Buka http://localhost:3000 untuk pembeli dan http://localhost:3000/kelola untuk pemilik.
Database disiapkan dengan menjalankan file `supabase/01` sampai `10` secara berurutan di Supabase > SQL Editor.

## Pembagian kerja

| Orang | Bagian |
|---|---|
| Thoriq | Fondasi, keamanan, login (B0), menu (D6), profil (D7), pelanggan (D8) |
| Daffa | Halaman pembeli (A1–A5), kiriman dan surat jalan (D1, D2, D9), tanda terima (E1) |
| Zakki | Beranda (B1), pesanan (B2, B3), kasir (B4), nota (B5), laporan (D5) |
| Zidan | Barang dan stok (C1–C4), forecasting (C5), bon (D3, D4) |

Jangan pernah menaruh `.env.local`, secret key, atau hasil backup di GitHub.
