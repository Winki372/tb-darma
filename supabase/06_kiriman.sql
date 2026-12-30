-- ============================================================
-- TB DARMA · 06 · Titipan, surat jalan, tanda terima (D1, D2, D9, E1)
-- ============================================================

create or replace function public.buat_surat_jalan(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := (p ->> 'id')::uuid; o public.pesanan; v_tgl date := (p ->> 'tanggal')::date;
  v_sopir text := left(btrim(coalesce(p ->> 'sopir', '')), 80); v_alamat text := left(btrim(coalesce(p ->> 'alamat', '')), 250);
  v_md text; v_no int; d public.detail_pesanan; v_sisa numeric; v_q numeric;
begin
  perform app.wajib_pemilik();
  if v_id is null then raise exception 'Data surat jalan tidak lengkap.'; end if;
  select * into o from public.pesanan where id_pesanan = (p ->> 'id_pesanan')::uuid for update;
  if not found or o.status <> 'disetujui' or o.cara_ambil = 'dibawa' then raise exception 'Pesanan ini tidak perlu surat jalan.'; end if;
  if exists (select 1 from public.surat_jalan where id_sj = v_id) then return v_id; end if;
  if v_sopir = '' then raise exception 'Isi nama sopir dan kendaraan.'; end if;
  if v_tgl is null then raise exception 'Tanggal kirim wajib diisi.'; end if;
  if v_alamat = '' then v_alamat := o.alamat_kirim; end if;
  if v_alamat = '' then raise exception 'Alamat kirim wajib diisi.'; end if;
  if o.cara_ambil = 'diantar' and exists (select 1 from public.surat_jalan where id_pesanan = o.id_pesanan and status <> 'batal')
    then raise exception 'Surat jalan untuk pesanan ini sudah dibuat.'; end if;

  v_md := to_char(v_tgl, 'MMDD');
  perform pg_advisory_xact_lock(hashtext('sj-' || v_md));
  select coalesce(max(split_part(no_sj, '-', 3)::int), 0) + 1 into v_no from public.surat_jalan where tanggal_kirim = v_tgl;
  insert into public.surat_jalan (id_sj, no_sj, token, id_pesanan, tanggal_kirim, sopir, alamat)
  values (v_id, 'SJ-' || v_md || '-' || lpad(v_no::text, 3, '0'), replace(gen_random_uuid()::text, '-', ''), o.id_pesanan, v_tgl, v_sopir, v_alamat);
  if o.alamat_kirim = '' then update public.pesanan set alamat_kirim = v_alamat where id_pesanan = o.id_pesanan; end if;

  if o.cara_ambil = 'diantar' then
    insert into public.pengiriman (id_sj, id_detail, jumlah_dikirim)
    select v_id, id_detail, jumlah_dasar from public.detail_pesanan where id_pesanan = o.id_pesanan;
  else
    select * into d from public.detail_pesanan where id_detail = (p ->> 'id_detail')::uuid and id_pesanan = o.id_pesanan;
    if not found then raise exception 'Barang titipan tidak ditemukan.'; end if;
    select d.jumlah_dasar - coalesce(sum(k.jumlah_dikirim), 0) into v_sisa from public.pengiriman k join public.surat_jalan sj using (id_sj)
     where k.id_detail = d.id_detail and sj.status <> 'batal';
    v_q := round((p ->> 'jumlah')::numeric, 3);
    if coalesce(v_q, 0) <= 0 then raise exception 'Jumlah harus lebih dari 0.'; end if;
    if v_q > v_sisa then raise exception 'Melebihi sisa titipan (%).', trim_scale(v_sisa); end if;
    insert into public.pengiriman (id_sj, id_detail, jumlah_dikirim) values (v_id, d.id_detail, v_q);
  end if;
  return v_id;
end $$;

create or replace function public.terima_di_kertas(p_id uuid, p_nama text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.wajib_pemilik();
  if btrim(coalesce(p_nama, '')) = '' then raise exception 'Nama penerima wajib diisi.'; end if;
  update public.surat_jalan set status = 'diterima', nama_penerima = left(btrim(p_nama), 60), waktu_terima = now()
   where id_sj = p_id and status = 'dikirim';
  if not found then raise exception 'Surat jalan ini sudah diproses.'; end if;
end $$;

create or replace function public.batalkan_surat_jalan(p_id uuid, p_alasan text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.wajib_pemilik();
  if btrim(coalesce(p_alasan, '')) = '' then raise exception 'Catatan pembatalan wajib diisi.'; end if;
  update public.surat_jalan set status = 'batal', alasan_batal = left(btrim(p_alasan), 200) where id_sj = p_id and status = 'dikirim';
  if not found then raise exception 'Surat jalan yang sudah diterima tidak bisa dibatalkan.'; end if;
end $$;

-- Penerima (E1): tanpa login, hanya satu surat jalan yang cocok dengan kode di link.
create or replace function public.lihat_surat_jalan(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('no_sj', z.no_sj, 'tanggal_kirim', z.tanggal_kirim, 'sopir', z.sopir, 'alamat', z.alamat, 'status', z.status,
    'nama_penerima', z.nama_penerima, 'ttd_penerima', z.ttd_penerima, 'waktu_terima', z.waktu_terima, 'alasan_batal', z.alasan_batal,
    'kode', o.kode, 'pelanggan', c.nama, 'wa_penerima', o.wa_penerima, 'cara_ambil', o.cara_ambil,
    'barang', (select jsonb_agg(jsonb_build_object('nama', pr.nama_produk, 'satuan_dasar', pr.satuan_dasar, 'dikirim', k.jumlah_dikirim,
        'jumlah', d.jumlah, 'jumlah_dasar', d.jumlah_dasar, 'nama_satuan', d.nama_satuan, 'isi_satuan', d.isi_satuan,
        'sisa', d.jumlah_dasar - (select coalesce(sum(k2.jumlah_dikirim), 0) from public.pengiriman k2 join public.surat_jalan z2 using (id_sj)
                                   where k2.id_detail = d.id_detail and z2.status <> 'batal')) order by d.urutan)
      from public.pengiriman k join public.detail_pesanan d using (id_detail) join public.satuan_produk sp using (id_satuan)
      join public.produk pr using (id_produk) where k.id_sj = z.id_sj))
  from public.surat_jalan z join public.pesanan o using (id_pesanan) join public.pelanggan c using (id_pelanggan)
  where length(p_token) = 32 and z.token = p_token
$$;

create or replace function public.terima_surat_jalan(p_token text, p_nama text, p_ttd text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if btrim(coalesce(p_nama, '')) = '' then raise exception 'Nama penerima wajib diisi.'; end if;
  if coalesce(p_ttd, '') !~ '^data:image/png;base64,[A-Za-z0-9+/]+=*$' or length(p_ttd) > 80000 then
    raise exception 'Tanda tangan belum terbaca. Hapus lalu ulangi.'; end if;
  update public.surat_jalan set status = 'diterima', nama_penerima = left(btrim(p_nama), 60), ttd_penerima = p_ttd, waktu_terima = now()
   where length(p_token) = 32 and token = p_token and status = 'dikirim';
  if not found then raise exception 'Link ini sudah terkunci atau tidak dikenali.'; end if;
end $$;

grant execute on function public.buat_surat_jalan(jsonb), public.terima_di_kertas(uuid, text), public.batalkan_surat_jalan(uuid, text) to authenticated;
grant execute on function public.lihat_surat_jalan(text), public.terima_surat_jalan(text, text, text) to anon, authenticated;
