<div align="center">
 
<img src="docs/sampul.png" alt="Logo TB Darma, halaman Beranda di HP, dan halaman Barang dan stok di laptop" width="100%">
 
# TB Darma
 
**Website toko bangunan: pembeli memesan dari HP, pemilik mengurus semuanya di satu tempat.**
 
![Next.js](https://img.shields.io/badge/Next.js-16-1C1917?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-1C1917?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-1C1917?logo=typescript&logoColor=3178C6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-1C1917?logo=tailwindcss&logoColor=06B6D4)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-1C1917?logo=supabase&logoColor=3FCF8E)
![Leaflet](https://img.shields.io/badge/Leaflet-OpenStreetMap-1C1917?logo=leaflet&logoColor=199900)
 
[Fitur](#fitur) · [Cara kerja](#cara-kerja) · [Menjalankan](#menjalankan-di-laptop) · [Deploy](#deploy-ke-vercel) · [Tim](#tim)
 
</div>
 
---
 
## Kenapa dibuat
 
Di TB Darma, nota masih ditulis tangan dan stok dipastikan dengan melihat langsung ke tumpukannya. Kadang barang disebut masih ada, tetapi ternyata habis setelah pembeli membayar. Titipan dan bon tetap rapi, selama pemilik toko sempat memeriksanya sendiri.
 
Website ini mencatat ketiganya di satu tempat. Setiap penjualan langsung mengurangi stok, setiap titipan punya sisa yang jelas, dan setiap bon punya tanggal jatuh tempo.
 
> [!NOTE]
> Website ini projek kuliah yang masih diuji dengan data contoh, dan belum dipakai untuk berjualan di toko.
 
## Tampilan
 
| Halaman pembeli | Kasir | Bon & piutang | Forecasting |
|:---:|:---:|:---:|:---:|
| <img src="docs/depan.png" alt="Halaman depan dengan daftar barang dan harga" width="200"> | <img src="docs/kasir.png" alt="Kasir berupa daftar barang dengan kotak jumlah" width="200"> | <img src="docs/bon.png" alt="Daftar bon pelanggan urut jatuh tempo" width="200"> | <img src="docs/forecasting.png" alt="Grafik penjualan semen dan saran pembelian" width="200"> |
 
<sub>Semua nama, harga, dan angka di gambar adalah data contoh.</sub>
 
## Fitur
 
### Untuk pembeli
- **Pesan tanpa daftar akun**, lalu konfirmasi lewat WhatsApp dengan pesan yang sudah terisi
- **Pilih lokasi di peta**, dan ongkos kirim langsung dihitung
- **Beli eceran atau partai**: kilo atau dus, meter atau gulung, sak atau palet
- **Tanda terima di HP**: penerima barang tanda tangan lewat link, tanpa login
 
### Untuk pemilik toko
- **Kasir cepat**: ketik jumlah, simpan, lanjut ke pembeli berikutnya
- **Stok per kiriman (FIFO)**: barang lama dijual dulu, semen yang kelamaan disimpan diberi peringatan
- **Titipan terpisah**: barang yang sudah dibayar tidak dihitung sebagai stok yang bisa dijual
- **Bon per proyek**: cicilan, sisa, dan jatuh tempo
- **Nota dan surat jalan**: cetak (nota 58 mm atau 80 mm) atau kirim lewat WhatsApp
- **Forecasting**: perkiraan penjualan bulan ini, tingkat kesalahannya (MAPE), dan saran beli
- **Pencarian dan filter barang**: menurut kategori, kondisi stok, dan urutan
 
## Cara kerja
 
```mermaid
flowchart LR
    A[Pembeli memilih barang] --> B[Konfirmasi lewat WhatsApp]
    B --> C{Pemilik memeriksa}
    C -->|Setuju| D[Stok dipotong, nota dibuat]
    C -->|Tolak| X[Pesanan ditutup]
    D --> E[Pembayaran dicatat]
    D --> F[Surat jalan]
    F --> G[Penerima tanda tangan]
```
 
Pesanan yang tidak dikonfirmasi dalam 24 jam batal otomatis.
 
**Ongkos kirim bawaan** (bisa diubah di Profil toko)
 
| Belanja | Ongkir |
|---|---|
| Rp300.000 ke atas | Gratis |
| Di bawah Rp300.000, jarak sampai 10 km | Rp10.000 |
| Di bawah Rp300.000, lebih dari 10 km | Rp10.000 + Rp2.000 per km berikutnya |
 
## Teknologi
 
```mermaid
flowchart LR
    P[HP pembeli] --> N[Next.js di Vercel]
    T[HP atau laptop pemilik] --> N
    N --> S[(Supabase<br/>PostgreSQL, Auth, Storage)]
    P -.-> O[OpenStreetMap<br/>dan Nominatim]
    P -.-> W[WhatsApp]
```
 
| Bagian | Yang dipakai |
|---|---|
| Tampilan dan server | Next.js, React, TypeScript, Tailwind CSS |
| Database, login, foto | Supabase |
| Peta dan alamat | Leaflet, OpenStreetMap, Nominatim |
| Hosting | Vercel |
 
### Keamanan data
- Row Level Security aktif di semua 12 tabel.
- Pembeli hanya bisa membaca profil toko, barang, dan satuannya.
- Harga, stok, dan bon dihitung di database, jadi tidak bisa diubah dari browser.
- Aplikasi menolak berjalan dengan secret key atau `service_role`.
 
## Menjalankan di laptop
 
**Butuh:** [Node.js](https://nodejs.org) 22 atau lebih baru, [Git](https://git-scm.com), dan akun [Supabase](https://supabase.com).
 
**1. Ambil kodenya**
 
```bash
git clone https://github.com/Winki372/tb-darma.git
cd tb-darma
npm install
```
 
**2. Siapkan database**
 
Buat project Supabase yang masih kosong, lalu jalankan file di folder [`supabase`](supabase) lewat **SQL Editor**, satu per satu:
 
| File | Kegunaan |
|---|---|
| `01` – `07` | Tabel, keamanan, dan fungsi |
| `08` | Menandai akun pemilik. Buat dulu akunnya di **Authentication › Users** |
| `09` | Data contoh |
| `10` | Pemeriksaan keamanan, hasilnya harus lima baris **AMAN** |
 
> [!WARNING]
> File `11` menghapus semua barang, transaksi, dan pelanggan. File `12` sampai `14` hanya untuk memperbarui database yang sudah terpasang. Semuanya tidak dipakai saat pemasangan baru.
 
**3. Isi `.env.local`**
 
Buat file `.env.local` di folder utama:
 
```env
SUPABASE_URL=https://xxxxxxxx.supabase.co
SUPABASE_KEY=sb_publishable_xxxxxxxx
```
 
**4. Jalankan**
 
```bash
npm run dev
```
 
| Alamat | Untuk |
|---|---|
| `http://localhost:3000` | Pembeli |
| `http://localhost:3000/kelola` | Pemilik toko |
 
## Deploy ke Vercel
 
1. Impor repositori ini di [Vercel](https://vercel.com/new).
2. Isi `SUPABASE_URL` dan `SUPABASE_KEY` di **Environment Variables**, lalu tekan **Deploy**.
3. Di Supabase, buka **Authentication › URL Configuration**. Isi alamat website di **Site URL**, dan tambahkan ke **Redirect URLs** dengan akhiran `/**`.
 
Region di `vercel.json` sebaiknya sama dengan region Supabase: `sin1` untuk Singapore, `bom1` untuk Mumbai.
 
## Isi folder
 
```text
app/         Halaman pembeli, dan halaman pemilik di app/kelola
komponen/    Bagian tampilan yang dipakai bersama
lib/         Koneksi database, format, dan rumus forecasting
public/      Logo, ikon, dan gambar barang
supabase/    File SQL database
docs/        Gambar untuk README ini
```
 
## Tim
 
| Nama | Bagian |
|---|---|
| **Thoriq Saiful Muhsinin** | Fondasi, keamanan, login, profil toko, pelanggan |
| **Daffa Al Jundi** | Halaman pembeli, kiriman, surat jalan, tanda terima |
| **Hanif Ariq Muzakki** | Beranda, pesanan, kasir, nota, laporan |
| **Mu'arief Adfandi Zidane Azif** | Barang dan stok, forecasting, bon |
 
<div align="center">
<br>
<img src="public/logo.svg" alt="Logo TB Darma" width="56">
<br><br>
<sub>Projek Aplikasi Transformasi Digital · 2026</sub>
 
</div>
 