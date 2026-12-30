-- ============================================================
-- TB DARMA · 03 · Pesanan dari website (A4, A5)
-- Harga, jarak, dan ongkos kirim dihitung di sini, bukan di browser.
-- ============================================================

create or replace function app.wa_normal(v text) returns text
language plpgsql immutable set search_path = '' as $$
declare t text := regexp_replace(coalesce(v, ''), '[\s().\-]', '', 'g');
begin
  if t !~ '^(\+?62|0)8[1-9][0-9]{7,11}$' then return null; end if;
  t := regexp_replace(t, '^\+?62', '0');
  if t ~ '^08([0-9])\1+$' then return null; end if;
  return t;
end $$;

create or replace function app.jarak_km(a_lat float8, a_lng float8, b_lat float8, b_lng float8) returns numeric
language sql immutable set search_path = '' as $$
  select round((2 * 6371 * asin(least(1, sqrt(
    power(sin(radians(b_lat - a_lat) / 2), 2) +
    cos(radians(a_lat)) * cos(radians(b_lat)) * power(sin(radians(b_lng - a_lng) / 2), 2)))))::numeric, 1)
$$;

-- Tarifnya diatur pemilik di Profil toko. Belanja banyak selalu gratis; belanja sedikit membayar pengganti bensin.
create or replace function app.hitung_ongkir(km numeric, belanja bigint) returns bigint
language sql stable set search_path = '' as $$
  select (case when t.ongkir_gratis > 0 and belanja >= t.ongkir_gratis then 0
               else t.ongkir_dasar + ceil(greatest(km - t.ongkir_jarak, 0)) * t.ongkir_per_km end)::bigint
    from public.profil_toko t
$$;

-- Nomor urut harian: WEB-1210-001, TOKO-1210-001
create or replace function app.kode_baru(awalan text) returns text
language plpgsql set search_path = '' as $$
declare md text := to_char(app.hari_ini(), 'MMDD'); n int;
begin
  perform pg_advisory_xact_lock(hashtext('kode-' || awalan || md));
  select coalesce(max(split_part(kode, '-', 3)::int), 0) + 1 into n
    from public.pesanan
   where kode like awalan || '-' || md || '-%'
     and (tanggal at time zone 'Asia/Jakarta')::date = app.hari_ini();
  return awalan || '-' || md || '-' || lpad(n::text, 3, '0');
end $$;

create or replace function public.buat_pesanan_web(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := (p ->> 'id')::uuid;
  v_nama text := btrim(coalesce(p ->> 'nama', ''));
  v_wa text := app.wa_normal(p ->> 'wa');
  v_wap text := '';
  v_ambil text := p ->> 'ambil';
  v_bayar text := p ->> 'bayar';
  v_alamat text := btrim(coalesce(p ->> 'alamat', ''));
  v_lat float8; v_lng float8; v_km numeric; v_ongkir bigint := 0;
  v_pel uuid; v_total bigint := 0; v_n int := 0;
  x jsonb; s record; v_q numeric;
begin
  if v_id is null then raise exception 'Data pesanan tidak lengkap.'; end if;
  -- Tombol tertekan dua kali atau sinyal putus: pesanan yang sama tidak dibuat ulang.
  perform pg_advisory_xact_lock(hashtext('pesan-' || v_id::text));
  if exists (select 1 from public.pesanan where id_pesanan = v_id) then return v_id; end if;

  if v_nama = '' or length(v_nama) > 60 then raise exception 'Nama wajib diisi (maksimal 60 huruf).'; end if;
  if v_wa is null then raise exception 'Masukkan nomor WA Indonesia yang valid, contoh 081234567890.'; end if;
  if btrim(coalesce(p ->> 'wa_penerima', '')) <> '' then
    v_wap := app.wa_normal(p ->> 'wa_penerima');
    if v_wap is null then raise exception 'Nomor WA penerima tidak valid.'; end if;
  end if;
  if v_ambil is null or v_ambil not in ('dibawa','diantar','titip') then raise exception 'Pilih cara pengiriman.'; end if;
  if v_bayar is null or v_bayar not in ('tunai','transfer') then raise exception 'Pilih metode pembayaran.'; end if;
  if jsonb_typeof(p -> 'barang') is distinct from 'array' or jsonb_array_length(p -> 'barang') = 0
    then raise exception 'Keranjang masih kosong.'; end if;
  if jsonb_array_length(p -> 'barang') > 40 then raise exception 'Maksimal 40 barang dalam satu pesanan.'; end if;

  if v_ambil <> 'dibawa' then
    v_lat := (p ->> 'lat')::float8; v_lng := (p ->> 'lng')::float8;
    if v_lat is null or v_lng is null or v_lat not between -11.5 and 6.5 or v_lng not between 94 and 142
      then raise exception 'Pilih titik lokasi kirim di peta.'; end if;
    if v_alamat = '' then raise exception 'Alamat detail wajib diisi untuk barang diantar atau dititip.'; end if;
    select app.jarak_km(t.lat, t.lng, v_lat, v_lng) into v_km from public.profil_toko t;
  end if;

  -- Pembatas pesanan iseng
  if (select count(*) from public.pesanan o join public.pelanggan c using (id_pelanggan)
       where c.no_wa = v_wa and o.status = 'menunggu' and o.tanggal > now() - interval '24 hours') >= 5
    then raise exception 'Masih ada 5 pesanan yang menunggu konfirmasi dari nomor ini. Tunggu balasan toko dulu.'; end if;
  if (select count(*) from public.pesanan
       where status = 'menunggu' and tanggal > now() - interval '24 hours') >= 200
    then raise exception 'Pesanan sedang penuh. Silakan hubungi toko lewat WhatsApp.'; end if;

  insert into public.pelanggan (nama, no_wa, tipe) values (v_nama, v_wa, 'perorangan')
    on conflict (no_wa) where no_wa <> '' do nothing;
  select id_pelanggan into v_pel from public.pelanggan where no_wa = v_wa;

  insert into public.pesanan (id_pesanan, kode, id_pelanggan, nama_pemesan, sumber, status, metode_bayar, cara_ambil,
      alamat_kirim, patokan, lat, lng, jarak_km, ongkir, wa_penerima, catatan)
  values (v_id, app.kode_baru('WEB'), v_pel, v_nama, 'web', 'menunggu', v_bayar, v_ambil,
      case when v_ambil = 'dibawa' then '' else left(v_alamat, 250) end,
      case when v_ambil = 'dibawa' then '' else left(btrim(coalesce(p ->> 'patokan', '')), 150) end,
      v_lat, v_lng, v_km, v_ongkir, v_wap, left(btrim(coalesce(p ->> 'catatan', '')), 300));

  for x in select * from jsonb_array_elements(p -> 'barang') loop
    v_n := v_n + 1;
    select sp.*, pr.nama_produk into s from public.satuan_produk sp join public.produk pr using (id_produk)
     where sp.id_satuan = (x ->> 'id_satuan')::uuid and sp.aktif and pr.tampil_di_web;
    if not found then raise exception 'Ada barang yang sudah tidak dijual. Hapus dari keranjang lalu coba lagi.'; end if;
    v_q := round((x ->> 'jumlah')::numeric, 3);
    if v_q is null or v_q <= 0 or v_q > 100000 then raise exception 'Jumlah % tidak valid.', s.nama_produk; end if;
    if s.harga_jual is distinct from (x ->> 'harga')::bigint then
      raise exception 'Harga % berubah. Periksa harga baru di keranjang.', s.nama_produk using errcode = 'PH001'; end if;
    insert into public.detail_pesanan (id_pesanan, id_satuan, urutan, nama_satuan, isi_satuan, jumlah, jumlah_dasar, harga_satuan, catatan)
    values (v_id, s.id_satuan, v_n, s.nama_satuan, s.isi_satuan_dasar, v_q, v_q * s.isi_satuan_dasar, s.harga_jual,
            left(btrim(coalesce(x ->> 'catatan', '')), 200));
    v_total := v_total + round(v_q * s.harga_jual);
  end loop;
  if v_ambil <> 'dibawa' then v_ongkir := app.hitung_ongkir(v_km, v_total); end if;
  update public.pesanan set total = v_total, ongkir = v_ongkir where id_pesanan = v_id;
  return v_id;
end $$;

-- Halaman "Pesanan dibuat" (A5). ID pesanan acak 122 bit, jadi tidak bisa ditebak.
create or replace function public.lihat_pesanan(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'kode', o.kode,
    'status', case when o.status = 'menunggu' and o.tanggal < now() - interval '24 hours' then 'batal' else o.status end,
    'nama', o.nama_pemesan, 'tanggal', o.tanggal, 'metode_bayar', o.metode_bayar, 'cara_ambil', o.cara_ambil,
    'alamat_kirim', o.alamat_kirim, 'patokan', o.patokan, 'lat', o.lat, 'lng', o.lng, 'jarak_km', o.jarak_km,
    'ongkir', o.ongkir, 'wa_penerima', o.wa_penerima, 'catatan', o.catatan, 'total', o.total,
    'barang', (select jsonb_agg(jsonb_build_object('nama', pr.nama_produk, 'satuan_dasar', pr.satuan_dasar,
        'nama_satuan', d.nama_satuan, 'isi_satuan', d.isi_satuan, 'jumlah', d.jumlah,
        'harga_satuan', d.harga_satuan, 'catatan', d.catatan) order by d.urutan)
      from public.detail_pesanan d join public.satuan_produk sp using (id_satuan) join public.produk pr using (id_produk)
      where d.id_pesanan = o.id_pesanan))
  from public.pesanan o where o.id_pesanan = p_id and o.sumber = 'web'
$$;

grant execute on function public.buat_pesanan_web(jsonb), public.lihat_pesanan(uuid) to anon, authenticated;
