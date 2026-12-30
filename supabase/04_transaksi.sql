-- ============================================================
-- TB DARMA · 04 · Pesanan, kasir, nota (B1–B5)
-- Satu fungsi = satu transaksi: berhasil semua atau batal semua.
-- ============================================================

-- Ambil stok dari kiriman paling lama dulu (FIFO), catat modal dan kiriman yang dipakai.
create or replace function app.ambil_stok(v_detail uuid) returns void
language plpgsql set search_path = '' as $$
declare d record; b record; v_perlu numeric; v_ambil numeric; v_modal numeric := 0;
  v_pakai jsonb := '[]'; v_beli bigint;
begin
  select dp.*, sp.id_produk into d from public.detail_pesanan dp
    join public.satuan_produk sp using (id_satuan) where dp.id_detail = v_detail;
  v_perlu := d.jumlah_dasar;
  for b in select * from public.batch_stok where id_produk = d.id_produk and sisa > 0
           order by tanggal_masuk, dibuat, id_batch for update loop
    exit when v_perlu <= 0;
    v_ambil := least(b.sisa, v_perlu);
    update public.batch_stok set sisa = sisa - v_ambil where id_batch = b.id_batch;
    v_perlu := v_perlu - v_ambil;
    v_modal := v_modal + v_ambil * b.harga_beli;
    v_pakai := v_pakai || jsonb_build_object('id_batch', b.id_batch, 'jumlah', v_ambil, 'tanggal', b.tanggal_masuk);
  end loop;
  if v_perlu > 0 then -- kekurangan dinilai dengan harga beli terakhir
    select harga_beli into v_beli from public.batch_stok where id_produk = d.id_produk and harga_beli > 0
      order by tanggal_masuk desc, dibuat desc limit 1;
    v_modal := v_modal + v_perlu * coalesce(v_beli, d.harga_satuan / d.isi_satuan);
  end if;
  update public.detail_pesanan set modal = round(v_modal), batch_terpakai = v_pakai, jumlah_kurang = v_perlu
   where id_detail = v_detail;
end $$;

-- Kunci barang yang dipakai agar dua transaksi bersamaan tidak mengambil stok yang sama.
create or replace function app.kunci_barang(v_pesanan uuid) returns void
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.produk where id_produk in (
    select sp.id_produk from public.detail_pesanan d join public.satuan_produk sp using (id_satuan)
     where d.id_pesanan = v_pesanan) order by id_produk for update;
end $$;

-- Pesanan website yang tidak dikonfirmasi 24 jam menjadi batal. Dipanggil saat B1 dan B2 dibuka.
create or replace function public.batalkan_kedaluwarsa() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform app.wajib_pemilik();
  update public.pesanan set status = 'batal', alasan_batal = 'Tidak dikonfirmasi dalam 24 jam'
   where status = 'menunggu' and tanggal < now() - interval '24 hours';
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.setujui_pesanan(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  o public.pesanan; v_bayar text := p ->> 'bayar'; v_ambil text := p ->> 'ambil';
  v_ongkir bigint := coalesce((p ->> 'ongkir')::bigint, 0); v_total bigint := 0;
  x jsonb; d record; v_q numeric;
begin
  perform app.wajib_pemilik();
  select * into o from public.pesanan where id_pesanan = (p ->> 'id')::uuid for update;
  if not found then raise exception 'Pesanan tidak ditemukan.'; end if;
  if o.status = 'disetujui' then return o.id_pesanan; end if;
  if o.status <> 'menunggu' then raise exception 'Pesanan sudah diproses (%).', o.status; end if;
  if o.tanggal < now() - interval '24 hours' then
    raise exception 'Pesanan sudah lewat 24 jam dan batal otomatis.'; end if;
  if v_bayar is null or v_bayar not in ('tunai','transfer','bon') then raise exception 'Pilih metode pembayaran.'; end if;
  if v_ambil is null or v_ambil not in ('dibawa','diantar','titip') then raise exception 'Pilih cara pengiriman.'; end if;
  if v_ongkir < 0 or v_ongkir > 1000000000 then raise exception 'Ongkos kirim tidak valid.'; end if;
  if v_ambil = 'dibawa' then v_ongkir := 0; end if;
  if v_bayar = 'bon' and (p ->> 'tempo') is null then raise exception 'Isi tanggal jatuh tempo bon.'; end if;

  perform app.kunci_barang(o.id_pesanan);
  for d in select * from public.detail_pesanan where id_pesanan = o.id_pesanan order by urutan loop
    v_q := d.jumlah;
    select value into x from jsonb_array_elements(coalesce(p -> 'barang', '[]')) where value ->> 'id_detail' = d.id_detail::text;
    if found then v_q := round((x ->> 'jumlah')::numeric, 3); end if;
    if v_q is null or v_q <= 0 or v_q > 100000 then raise exception 'Jumlah barang harus lebih dari 0.'; end if;
    update public.detail_pesanan set jumlah = v_q, jumlah_dasar = v_q * isi_satuan where id_detail = d.id_detail;
    perform app.ambil_stok(d.id_detail);
    v_total := v_total + round(v_q * d.harga_satuan);
  end loop;

  update public.pesanan set status = 'disetujui', metode_bayar = v_bayar, cara_ambil = v_ambil, ongkir = v_ongkir, total = v_total,
    proyek = case when v_bayar = 'bon' then left(btrim(coalesce(p ->> 'proyek', '')), 80) else proyek end,
    jatuh_tempo = case when v_bayar = 'bon' then (p ->> 'tempo')::date end
   where id_pesanan = o.id_pesanan;
  if v_bayar <> 'bon' and coalesce((p ->> 'lunas')::boolean, false) then
    insert into public.pembayaran (id_pesanan, jumlah, metode, no_referensi)
    values (o.id_pesanan, v_total + v_ongkir, v_bayar,
            case when v_bayar = 'transfer' then left(btrim(coalesce(p ->> 'ref', '')), 60) else '' end);
  end if;
  return o.id_pesanan;
end $$;

create or replace function public.tolak_pesanan(p_id uuid, p_alasan text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.wajib_pemilik();
  if btrim(coalesce(p_alasan, '')) = '' then raise exception 'Alasan wajib diisi.'; end if;
  update public.pesanan set status = 'ditolak', alasan_batal = left(btrim(p_alasan), 200)
   where id_pesanan = p_id and status = 'menunggu';
  if not found then raise exception 'Pesanan sudah diproses.'; end if;
end $$;

-- Kasir (B4)
create or replace function public.simpan_penjualan(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := (p ->> 'id')::uuid; v_pel uuid := nullif(p ->> 'id_pelanggan', '')::uuid; v_umum boolean;
  v_bayar text := p ->> 'bayar'; v_ambil text := p ->> 'ambil';
  v_alamat text := left(btrim(coalesce(p ->> 'alamat', '')), 250);
  v_ongkir bigint := 0; v_total bigint := 0; v_n int := 0; v_kurang text;
  x jsonb; s record; v_q numeric; d record;
begin
  perform app.wajib_pemilik();
  if v_id is null then raise exception 'Data penjualan tidak lengkap.'; end if;
  perform pg_advisory_xact_lock(hashtext('jual-' || v_id::text));
  if exists (select 1 from public.pesanan where id_pesanan = v_id) then return v_id; end if;
  if jsonb_typeof(p -> 'barang') is distinct from 'array' or jsonb_array_length(p -> 'barang') = 0
    then raise exception 'Tambahkan minimal satu barang.'; end if;
  if v_pel is null then select id_pelanggan into v_pel from public.pelanggan where tipe = 'umum'; end if;
  select tipe = 'umum' into v_umum from public.pelanggan where id_pelanggan = v_pel;
  if v_umum is null then raise exception 'Pelanggan tidak ditemukan.'; end if;
  if v_bayar is null or v_bayar not in ('tunai','transfer','bon') then raise exception 'Pilih metode pembayaran.'; end if;
  if v_ambil is null or v_ambil not in ('dibawa','diantar','titip') then raise exception 'Pilih cara ambil.'; end if;
  if v_bayar = 'bon' and v_umum then raise exception 'Bon wajib memilih pelanggan, bukan Pembeli umum.'; end if;
  if v_bayar = 'bon' and (p ->> 'tempo') is null then raise exception 'Jatuh tempo bon wajib diisi.'; end if;
  if v_ambil = 'titip' and v_umum then raise exception 'Titipan wajib memilih pelanggan.'; end if;
  if v_ambil = 'diantar' then
    if v_alamat = '' then raise exception 'Alamat kirim wajib diisi untuk barang diantar.'; end if;
    v_ongkir := coalesce((p ->> 'ongkir')::bigint, 0);
    if v_ongkir < 0 or v_ongkir > 1000000000 then raise exception 'Ongkos kirim tidak valid.'; end if;
  end if;

  insert into public.pesanan (id_pesanan, kode, id_pelanggan, proyek, sumber, status, metode_bayar, cara_ambil, alamat_kirim, ongkir, jatuh_tempo)
  values (v_id, app.kode_baru('TOKO'), v_pel, case when v_umum then '' else left(btrim(coalesce(p ->> 'proyek', '')), 80) end,
    'toko', 'disetujui', v_bayar, v_ambil, case when v_ambil = 'dibawa' then '' else v_alamat end, v_ongkir,
    case when v_bayar = 'bon' then (p ->> 'tempo')::date end);

  for x in select * from jsonb_array_elements(p -> 'barang') loop
    v_n := v_n + 1;
    select * into s from public.satuan_produk where id_satuan = (x ->> 'id_satuan')::uuid and aktif;
    if not found then raise exception 'Satuan barang tidak ditemukan. Buka ulang halaman kasir.'; end if;
    v_q := round((x ->> 'jumlah')::numeric, 3);
    if v_q is null or v_q <= 0 or v_q > 100000 then raise exception 'Jumlah barang harus lebih dari 0.'; end if;
    insert into public.detail_pesanan (id_pesanan, id_satuan, urutan, nama_satuan, isi_satuan, jumlah, jumlah_dasar, harga_satuan)
    values (v_id, s.id_satuan, v_n, s.nama_satuan, s.isi_satuan_dasar, v_q, v_q * s.isi_satuan_dasar, s.harga_jual);
    v_total := v_total + round(v_q * s.harga_jual);
  end loop;

  perform app.kunci_barang(v_id);
  select string_agg(q.nama_produk || ' (sisa ' || trim_scale(q.stok) || ' ' || q.satuan_dasar || ')', ', ') into v_kurang
    from (select pr.nama_produk, pr.satuan_dasar, sum(dp.jumlah_dasar) as perlu,
            coalesce((select sum(b.sisa) from public.batch_stok b where b.id_produk = pr.id_produk), 0) as stok
            from public.detail_pesanan dp join public.satuan_produk sp using (id_satuan) join public.produk pr using (id_produk)
           where dp.id_pesanan = v_id group by pr.id_produk) q
   where q.perlu > q.stok;
  if v_kurang is not null then raise exception 'Stok tidak cukup: %.', v_kurang; end if;

  for d in select id_detail from public.detail_pesanan where id_pesanan = v_id order by urutan loop
    perform app.ambil_stok(d.id_detail);
  end loop;
  update public.pesanan set total = v_total where id_pesanan = v_id;
  if v_bayar <> 'bon' then
    insert into public.pembayaran (id_pesanan, jumlah, metode) values (v_id, v_total + v_ongkir, v_bayar);
  end if;
  return v_id;
end $$;

-- "Konfirmasi Sudah Dibayar" di nota (B5)
create or replace function public.konfirmasi_bayar(p_id uuid, p_metode text, p_ref text) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.pesanan; v_sisa bigint;
begin
  perform app.wajib_pemilik();
  if p_metode is null or p_metode not in ('tunai','transfer') then raise exception 'Pilih metode pembayaran.'; end if;
  select * into o from public.pesanan where id_pesanan = p_id for update;
  if not found or o.status <> 'disetujui' or o.metode_bayar = 'bon' then
    raise exception 'Nota ini tidak bisa dikonfirmasi pembayarannya.'; end if;
  select o.total + o.ongkir - coalesce(sum(jumlah), 0) into v_sisa from public.pembayaran where id_pesanan = p_id;
  if v_sisa <= 0 then return; end if;
  insert into public.pembayaran (id_pesanan, jumlah, metode, no_referensi)
  values (p_id, v_sisa, p_metode, case when p_metode = 'transfer' then left(btrim(coalesce(p_ref, '')), 60) else '' end);
  update public.pesanan set metode_bayar = p_metode where id_pesanan = p_id;
end $$;

-- Batalkan transaksi: stok kembali ke kiriman asal. Tidak ada baris yang dihapus;
-- pembayaran nota yang batal otomatis tidak ikut dihitung.
create or replace function public.batalkan_transaksi(p_id uuid, p_alasan text) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.pesanan; d record; x jsonb;
begin
  perform app.wajib_pemilik();
  if btrim(coalesce(p_alasan, '')) = '' then raise exception 'Alasan pembatalan wajib diisi.'; end if;
  select * into o from public.pesanan where id_pesanan = p_id for update;
  if not found or o.status <> 'disetujui' then raise exception 'Transaksi ini tidak bisa dibatalkan.'; end if;
  if exists (select 1 from public.surat_jalan where id_pesanan = p_id and status = 'diterima') then
    raise exception 'Barang sudah dikirim dan diterima, transaksi tidak bisa dibatalkan.'; end if;
  if exists (select 1 from public.surat_jalan where id_pesanan = p_id and status = 'dikirim') then
    raise exception 'Batalkan dulu surat jalan yang belum diterima.'; end if;
  perform app.kunci_barang(p_id);
  for d in select * from public.detail_pesanan where id_pesanan = p_id loop
    for x in select * from jsonb_array_elements(d.batch_terpakai) loop
      update public.batch_stok set sisa = sisa + (x ->> 'jumlah')::numeric where id_batch = (x ->> 'id_batch')::uuid;
    end loop;
  end loop;
  update public.pesanan set status = 'batal', alasan_batal = left(btrim(p_alasan), 200) where id_pesanan = p_id;
end $$;

grant execute on function public.batalkan_kedaluwarsa(), public.setujui_pesanan(jsonb), public.tolak_pesanan(uuid, text),
  public.simpan_penjualan(jsonb), public.konfirmasi_bayar(uuid, text, text), public.batalkan_transaksi(uuid, text) to authenticated;
