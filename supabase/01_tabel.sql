-- ============================================================
-- TB DARMA · 01 · 12 tabel sesuai ERD laporan (Gambar 4.2)
-- Jalankan sekali di Supabase > SQL Editor.
-- ============================================================

-- Fungsi baru tidak otomatis bisa dipanggil siapa pun. Izinnya diberikan satu per satu.
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

-- Schema "app" berisi fungsi bantu dan tidak dibuka ke API.
create schema if not exists app;

create or replace function app.hari_ini() returns date
language sql stable set search_path = '' as
$$ select (now() at time zone 'Asia/Jakarta')::date $$;

create table public.profil_toko (
  id_profil    smallint primary key default 1 check (id_profil = 1),
  nama_toko    text not null check (length(nama_toko) between 1 and 60),
  alamat       text not null default '' check (length(alamat) <= 200),
  no_wa        text not null check (no_wa ~ '^08[1-9][0-9]{7,11}$'),
  deskripsi    text not null default '' check (length(deskripsi) <= 300),
  status_toko  text not null default 'jadwal' check (status_toko in ('jadwal','buka','libur')),
  pesan_libur  text not null default '' check (length(pesan_libur) <= 200),
  hari_buka    smallint[] not null default '{1,2,3,4,5,6}',
  jam_buka     time not null default '07:00',
  jam_tutup    time not null default '17:00',
  -- Jam yang berbeda di hari tertentu, misalnya {"0": ["07:00","12:00"]} untuk Minggu
  jam_khusus   jsonb not null default '{}' check (jsonb_typeof(jam_khusus) = 'object'),
  lat          double precision not null check (lat between -11.5 and 6.5),
  lng          double precision not null check (lng between 94 and 142),
  ukuran_nota  smallint not null default 58 check (ukuran_nota in (58, 80)),
  -- Ongkos kirim: tarif dasar sampai sekian km, tambahan per km sesudahnya, dan batas belanja gratis (0 = tidak ada)
  ongkir_dasar  bigint not null default 10000 check (ongkir_dasar between 0 and 1000000),
  ongkir_jarak  numeric(5,1) not null default 10 check (ongkir_jarak between 0 and 500),
  ongkir_per_km bigint not null default 2000 check (ongkir_per_km between 0 and 100000),
  ongkir_gratis bigint not null default 300000 check (ongkir_gratis between 0 and 1000000000) -- kira-kira harga 5 sak semen
);

create table public.produk (
  id_produk       uuid primary key default gen_random_uuid(),
  nama_produk     text not null check (length(nama_produk) between 1 and 80),
  kategori        text not null check (length(kategori) between 1 and 40),
  satuan_dasar    text not null check (length(satuan_dasar) between 1 and 20),
  stok_minimum    numeric(14,3) not null default 0 check (stok_minimum >= 0),
  batas_umur_hari integer not null default 0 check (batas_umur_hari >= 0),
  tampil_di_web   boolean not null default true,
  foto_url        text not null default ''
);

create table public.satuan_produk (
  id_satuan        uuid primary key default gen_random_uuid(),
  id_produk        uuid not null references public.produk,
  nama_satuan      text not null check (length(nama_satuan) between 1 and 20),
  isi_satuan_dasar numeric(14,3) not null check (isi_satuan_dasar > 0),
  harga_jual       bigint not null check (harga_jual > 0),
  aktif            boolean not null default true
);
create index on public.satuan_produk (id_produk);

create table public.batch_stok (
  id_batch      uuid primary key default gen_random_uuid(),
  id_produk     uuid not null references public.produk,
  pemasok       text not null check (length(pemasok) between 1 and 80),
  tanggal_masuk date not null default app.hari_ini(),
  jumlah_masuk  numeric(14,3) not null check (jumlah_masuk >= 0),
  sisa          numeric(14,3) not null check (sisa >= 0),
  harga_beli    bigint not null check (harga_beli >= 0),
  dibuat        timestamptz not null default now()
);
create index on public.batch_stok (id_produk, tanggal_masuk);

create table public.penyesuaian_stok (
  id_penyesuaian uuid primary key default gen_random_uuid(),
  id_batch       uuid not null references public.batch_stok,
  tanggal        timestamptz not null default now(),
  jumlah_sistem  numeric(14,3) not null,
  jumlah_fisik   numeric(14,3) not null check (jumlah_fisik >= 0),
  alasan         text not null check (alasan in ('cocok','salah catat','rusak','hilang')),
  catatan        text not null default '' check (length(catatan) <= 200)
);
create index on public.penyesuaian_stok (id_batch);

create table public.forecasting (
  id_forecasting  uuid primary key default gen_random_uuid(),
  id_produk       uuid not null references public.produk,
  periode         date not null,
  hasil_perkiraan numeric(14,3) not null,
  mape            numeric(8,2),
  saran_beli      numeric(14,3) not null,
  unique (id_produk, periode)
);

create table public.pelanggan (
  id_pelanggan uuid primary key default gen_random_uuid(),
  nama         text not null check (length(nama) between 1 and 60),
  no_wa        text not null default '' check (no_wa = '' or no_wa ~ '^08[1-9][0-9]{7,11}$'),
  tipe         text not null check (tipe in ('umum','mandor','tukang','perorangan'))
);
create unique index pelanggan_no_wa on public.pelanggan (no_wa) where no_wa <> '';
create unique index pelanggan_umum on public.pelanggan (tipe) where tipe = 'umum';

create table public.pesanan (
  id_pesanan   uuid primary key default gen_random_uuid(),
  kode         text not null,
  id_pelanggan uuid not null references public.pelanggan,
  nama_pemesan text not null default '' check (length(nama_pemesan) <= 60),
  proyek       text not null default '' check (length(proyek) <= 80),
  tanggal      timestamptz not null default now(),
  sumber       text not null check (sumber in ('web','toko')),
  status       text not null check (status in ('menunggu','disetujui','ditolak','batal','selesai')),
  metode_bayar text not null check (metode_bayar in ('tunai','transfer','bon')),
  cara_ambil   text not null check (cara_ambil in ('dibawa','diantar','titip')),
  alamat_kirim text not null default '' check (length(alamat_kirim) <= 250),
  patokan      text not null default '' check (length(patokan) <= 150),
  lat          double precision,
  lng          double precision,
  jarak_km     numeric(8,1),
  ongkir       bigint not null default 0 check (ongkir >= 0),
  wa_penerima  text not null default '' check (wa_penerima = '' or wa_penerima ~ '^08[1-9][0-9]{7,11}$'),
  catatan      text not null default '' check (length(catatan) <= 300),
  total        bigint not null default 0 check (total >= 0),
  jatuh_tempo  date,
  alasan_batal text not null default '' check (length(alasan_batal) <= 200),
  check (metode_bayar <> 'bon' or status = 'menunggu' or jatuh_tempo is not null)
);
create index on public.pesanan (id_pelanggan);
create index on public.pesanan (status, tanggal);
create unique index pesanan_kode on public.pesanan (kode, ((tanggal at time zone 'Asia/Jakarta')::date));

create table public.detail_pesanan (
  id_detail      uuid primary key default gen_random_uuid(),
  id_pesanan     uuid not null references public.pesanan,
  id_satuan      uuid not null references public.satuan_produk,
  urutan         smallint not null default 1,
  nama_satuan    text not null,
  isi_satuan     numeric(14,3) not null check (isi_satuan > 0),
  jumlah         numeric(14,3) not null check (jumlah > 0),
  jumlah_dasar   numeric(14,3) not null check (jumlah_dasar > 0),
  harga_satuan   bigint not null check (harga_satuan > 0),
  modal          bigint not null default 0,
  catatan        text not null default '' check (length(catatan) <= 200),
  batch_terpakai jsonb not null default '[]',
  jumlah_kurang  numeric(14,3) not null default 0 check (jumlah_kurang >= 0)
);
create index on public.detail_pesanan (id_pesanan);
create index on public.detail_pesanan (id_satuan);

create table public.pembayaran (
  id_bayar     uuid primary key default gen_random_uuid(),
  id_pesanan   uuid not null references public.pesanan,
  tanggal      date not null default app.hari_ini(),
  jumlah       bigint not null check (jumlah > 0),
  metode       text not null check (metode in ('tunai','transfer')),
  no_referensi text not null default '' check (length(no_referensi) <= 60),
  dibuat       timestamptz not null default now()
);
create index on public.pembayaran (id_pesanan);
create index on public.pembayaran (tanggal);

create table public.surat_jalan (
  id_sj         uuid primary key default gen_random_uuid(),
  no_sj         text not null,
  token         text not null unique check (length(token) >= 20),
  id_pesanan    uuid not null references public.pesanan,
  tanggal_kirim date not null default app.hari_ini(),
  sopir         text not null check (length(sopir) between 1 and 80),
  alamat        text not null check (length(alamat) between 1 and 250),
  status        text not null default 'dikirim' check (status in ('dikirim','diterima','batal')),
  nama_penerima text not null default '' check (length(nama_penerima) <= 60),
  ttd_penerima  text not null default '' check (length(ttd_penerima) <= 80000),
  waktu_terima  timestamptz,
  alasan_batal  text not null default '' check (length(alasan_batal) <= 200),
  dibuat        timestamptz not null default now(),
  unique (no_sj, tanggal_kirim)
);
create index on public.surat_jalan (id_pesanan);
create index on public.surat_jalan (status);

create table public.pengiriman (
  id_kirim       uuid primary key default gen_random_uuid(),
  id_sj          uuid not null references public.surat_jalan,
  id_detail      uuid not null references public.detail_pesanan,
  jumlah_dikirim numeric(14,3) not null check (jumlah_dikirim > 0)
);
create index on public.pengiriman (id_sj);
create index on public.pengiriman (id_detail);

-- Baris yang harus selalu ada
insert into public.pelanggan (nama, tipe) values ('Pembeli umum', 'umum');
insert into public.profil_toko (nama_toko, alamat, no_wa, deskripsi, lat, lng)
values ('TB Darma', 'Dusun I, Karang Tengah, Kec. Sragen, Kabupaten Sragen, Jawa Tengah 57216', '081200001111',
        'Melayani eceran dan partai. Bisa diantar ke proyek.', -7.4146875, 111.0146875); -- titik patokan untuk menghitung jarak dan ongkos kirim
