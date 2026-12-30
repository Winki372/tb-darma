-- ============================================================
-- TB DARMA · 09 · DATA CONTOH untuk latihan dan demo (bukan data toko asli)
-- Tanggal mengikuti hari ini, jadi demo selalu tampak "baru".
-- Jalankan HANYA saat database masih kosong.
-- ============================================================
do $$
declare
  h date := app.hari_ini();
  semen uuid; paku uuid; kabel uuid; cat uuid; keramik uuid; besi uuid;
  joko uuid; arif uuid; slamet uuid; rina uuid; darto uuid; budi uuid; hendra uuid; umum uuid;
  o uuid; z uuid; d uuid; r record; i int; target int[]; bln date; ada numeric; q numeric; sat record; tgl timestamptz;
begin
  if exists (select 1 from public.produk) then raise exception 'Database sudah berisi barang. Data contoh tidak ditambahkan.'; end if;
  select id_pelanggan into umum from public.pelanggan where tipe = 'umum';

  insert into public.produk (nama_produk, kategori, satuan_dasar, stok_minimum, batas_umur_hari) values ('Semen 40 kg','Semen','sak',25,45) returning id_produk into semen;
  insert into public.produk (nama_produk, kategori, satuan_dasar, stok_minimum) values ('Paku 5 cm','Paku','kg',10) returning id_produk into paku;
  insert into public.produk (nama_produk, kategori, satuan_dasar, stok_minimum) values ('Kabel NYM 2×1,5','Listrik','meter',100) returning id_produk into kabel;
  insert into public.produk (nama_produk, kategori, satuan_dasar, stok_minimum) values ('Cat tembok 5 kg','Cat','galon',10) returning id_produk into cat;
  insert into public.produk (nama_produk, kategori, satuan_dasar, stok_minimum) values ('Keramik 40×40','Keramik','dus',20) returning id_produk into keramik;
  insert into public.produk (nama_produk, kategori, satuan_dasar, stok_minimum) values ('Besi beton 10 mm','Besi','batang',20) returning id_produk into besi;
  insert into public.satuan_produk (id_produk, nama_satuan, isi_satuan_dasar, harga_jual) values
    (semen,'sak',1,62000),(semen,'palet',40,2400000),(paku,'kg',1,18000),(paku,'dus',25,425000),(kabel,'meter',1,12000),
    (kabel,'gulung',50,550000),(cat,'galon',1,135000),(keramik,'dus',1,65000),(besi,'batang',1,85000);
  insert into public.batch_stok (id_produk, pemasok, tanggal_masuk, jumlah_masuk, sisa, harga_beli) values
    (semen,'CV Sumber Jaya',h-57,100,20,55000),(semen,'CV Sumber Jaya',h-20,80,5,56000),(semen,'UD Bangun',h-5,40,40,56500),
    (paku,'CV Logam Prima',h-38,75,6,15500),(kabel,'Toko Listrik Terang',h-15,300,150,9800),
    (cat,'UD Warna',h-12,40,24,112000),(keramik,'CV Granit Jaya',h-25,150,80,52000);

  insert into public.pelanggan (nama,no_wa,tipe) values ('Mandor Joko','081234500001','mandor') returning id_pelanggan into joko;
  insert into public.pelanggan (nama,no_wa,tipe) values ('Mandor Arif','081234500002','mandor') returning id_pelanggan into arif;
  insert into public.pelanggan (nama,no_wa,tipe) values ('Pak Slamet','081234500003','perorangan') returning id_pelanggan into slamet;
  insert into public.pelanggan (nama,no_wa,tipe) values ('Bu Rina','081234500004','perorangan') returning id_pelanggan into rina;
  insert into public.pelanggan (nama,no_wa,tipe) values ('Pak Darto','081234500005','tukang') returning id_pelanggan into darto;
  insert into public.pelanggan (nama,no_wa,tipe) values ('Pak Hendra','081234500006','perorangan') returning id_pelanggan into hendra;
  insert into public.pelanggan (nama,no_wa,tipe) values ('Budi','081234500007','perorangan') returning id_pelanggan into budi;

  -- Transaksi: nomor, hari lalu, pelanggan, proyek, bayar, ambil, ongkir, tempo, alamat, barang "nama satuan|jumlah", dibayar, ref
  create temp table contoh (no text, lalu int, pel uuid, proyek text, bayar text, ambil text, ongkir bigint, tempo int, alamat text, barang text[], dibayar bigint, ref text) on commit drop;
  insert into contoh values
    ('007',12,joko,'Ruko A','bon','diantar',200000,10,'Ruko A, Jl. Pemuda 21',array['semen|sak|30','kabel|meter|20'],750000,'88213'),
    ('011',7,joko,'Ruko A','bon','diantar',80000,10,'Ruko A, Jl. Pemuda 21',array['semen|sak|25','paku|kg|15'],0,''),
    ('004',2,joko,'Ruko A','bon','diantar',70000,10,'Ruko A, Jl. Pemuda 21',array['kabel|gulung|1','paku|kg|10'],0,''),
    ('003',9,arif,'Rumah Bu Sari','bon','diantar',80000,18,'Rumah Bu Sari, Jl. Kenanga 3',array['semen|sak|15','paku|kg|5'],0,''),
    ('010',10,darto,'Renovasi musala','bon','diantar',50000,-3,'Musala Al-Ikhlas, Jl. Mawar 2',array['cat|galon|4','kabel|meter|5'],0,''),
    ('002',15,slamet,'','tunai','titip',0,null,'Perum Griya Asri B7',array['semen|sak|50'],3100000,''),
    ('006',5,arif,'','transfer','titip',0,null,'Rumah Bu Sari, Jl. Kenanga 3',array['semen|sak|15'],930000,'77120'),
    ('001',3,rina,'','transfer','titip',0,null,'Jl. Dahlia 12',array['keramik|dus|25'],1625000,'55031'),
    ('001',0,umum,'','tunai','dibawa',0,null,'',array['paku|kg|3','semen|sak|5'],364000,''),
    ('002',0,hendra,'','transfer','dibawa',0,null,'',array['cat|galon|2'],270000,'90114');
  for r in select * from contoh loop
    tgl := ((h - r.lalu) + time '08:30' + (r.no::int || ' minutes')::interval) at time zone 'Asia/Jakarta';
    if tgl > now() then tgl := now() - interval '1 minute'; end if;
    insert into public.pesanan (kode,id_pelanggan,proyek,tanggal,sumber,status,metode_bayar,cara_ambil,alamat_kirim,ongkir,jatuh_tempo)
    values ('TOKO-'||to_char(h-r.lalu,'MMDD')||'-'||r.no, r.pel, r.proyek, tgl, 'toko','disetujui',r.bayar,r.ambil,r.alamat,r.ongkir, h + r.tempo)
    returning id_pesanan into o;
    for i in 1..array_length(r.barang,1) loop
      select sp.*, b.id_batch, b.harga_beli, b.tanggal_masuk into sat from public.satuan_produk sp
        join lateral (select * from public.batch_stok b where b.id_produk = sp.id_produk order by tanggal_masuk limit 1) b on true
       where sp.id_produk = case split_part(r.barang[i],'|',1) when 'semen' then semen when 'paku' then paku when 'kabel' then kabel when 'cat' then cat else keramik end
         and sp.nama_satuan = split_part(r.barang[i],'|',2);
      q := split_part(r.barang[i],'|',3)::numeric;
      insert into public.detail_pesanan (id_pesanan,id_satuan,urutan,nama_satuan,isi_satuan,jumlah,jumlah_dasar,harga_satuan,modal,batch_terpakai)
      values (o,sat.id_satuan,i,sat.nama_satuan,sat.isi_satuan_dasar,q,q*sat.isi_satuan_dasar,sat.harga_jual,q*sat.isi_satuan_dasar*sat.harga_beli,
        jsonb_build_array(jsonb_build_object('id_batch',sat.id_batch,'jumlah',q*sat.isi_satuan_dasar,'tanggal',sat.tanggal_masuk)));
    end loop;
    update public.pesanan set total = (select sum(jumlah*harga_satuan) from public.detail_pesanan where id_pesanan = o) where id_pesanan = o;
    if r.dibayar > 0 then
      insert into public.pembayaran (id_pesanan,tanggal,jumlah,metode,no_referensi)
      values (o, case when r.bayar='bon' then h-5 else h-r.lalu end, r.dibayar, case when r.bayar='tunai' then 'tunai' else 'transfer' end, r.ref);
    end if;
    if r.ambil = 'diantar' then
      insert into public.surat_jalan (no_sj,token,id_pesanan,tanggal_kirim,sopir,alamat,status,nama_penerima,waktu_terima)
      values ('SJ-'||to_char(h-r.lalu,'MMDD')||'-001', replace(gen_random_uuid()::text,'-',''), o, h-r.lalu, 'Mas Andi · mobil bak', r.alamat,
        case when r.lalu = 2 then 'dikirim' else 'diterima' end, case when r.lalu = 2 then '' else (select nama from public.pelanggan where id_pelanggan = r.pel) end,
        case when r.lalu = 2 then null else tgl + interval '5 hours' end) returning id_sj into z;
      insert into public.pengiriman (id_sj,id_detail,jumlah_dikirim) select z,id_detail,jumlah_dasar from public.detail_pesanan where id_pesanan = o;
    elsif r.pel = slamet then
      select id_detail into d from public.detail_pesanan where id_pesanan = o;
      foreach i in array array[8,4] loop
        insert into public.surat_jalan (no_sj,token,id_pesanan,tanggal_kirim,sopir,alamat,status,nama_penerima,waktu_terima)
        values ('SJ-'||to_char(h-i,'MMDD')||'-001', replace(gen_random_uuid()::text,'-',''), o, h-i, 'Mas Andi · mobil bak', r.alamat, 'diterima','Pak Slamet',
          ((h-i) + time '09:40') at time zone 'Asia/Jakarta') returning id_sj into z;
        insert into public.pengiriman (id_sj,id_detail,jumlah_dikirim) values (z,d,10);
      end loop;
    end if;
  end loop;

  -- Pesanan website yang menunggu: satu baru, satu hampir batal
  insert into public.pesanan (kode,id_pelanggan,nama_pemesan,tanggal,sumber,status,metode_bayar,cara_ambil,alamat_kirim,patokan,lat,lng,jarak_km,ongkir,catatan,total)
  values ('WEB-'||to_char((now()-interval '12 minutes') at time zone 'Asia/Jakarta','MMDD')||'-001',budi,'Budi',now()-interval '12 minutes','web','menunggu','tunai','diantar',
    'Jl. Melati 5','Pagar hijau, depan musala',-7.39570,111.04765,4.2,0,'Kirim sebelum jam 14.00',1506000) returning id_pesanan into o;
  insert into public.detail_pesanan (id_pesanan,id_satuan,urutan,nama_satuan,isi_satuan,jumlah,jumlah_dasar,harga_satuan,catatan)
  select o, id_satuan, v.n, nama_satuan, 1, v.q, v.q, harga_jual, v.c from public.satuan_produk sp
    join (values (semen,1,10,''),(paku,2,2,''),(besi,3,10,'Potong jadi 2, panjang 6 m')) v(p,n,q,c) on v.p = sp.id_produk where sp.isi_satuan_dasar = 1;
  insert into public.pesanan (kode,id_pelanggan,nama_pemesan,tanggal,sumber,status,metode_bayar,cara_ambil,alamat_kirim,lat,lng,jarak_km,ongkir,total)
  values ('WEB-'||to_char((now()-interval '1110 minutes') at time zone 'Asia/Jakarta','MMDD')||'-002',hendra,'Pak Hendra',now()-interval '1110 minutes','web','menunggu','transfer','diantar',
    'Jl. Anggrek 7',-7.43254,111.00818,2.1,10000,279000) returning id_pesanan into o;
  insert into public.detail_pesanan (id_pesanan,id_satuan,urutan,nama_satuan,isi_satuan,jumlah,jumlah_dasar,harga_satuan,catatan)
  select o, id_satuan, v.n, nama_satuan, 1, v.q, v.q, harga_jual, v.c from public.satuan_produk sp
    join (values (cat,1,1,'Warna putih'),(paku,2,8,'')) v(p,n,q,c) on v.p = sp.id_produk where sp.isi_satuan_dasar = 1;

  -- Riwayat 6 bulan untuk forecasting (angka contoh yang sama dengan Tabel 2.3 di laporan)
  for r in select * from (values (semen,array[180,200,230,250,240,210]),(paku,array[70,82,90,88,95,96]),(kabel,array[520,560,600,580,630,640]),
      (cat,array[30,28,35,40,38,42]),(keramik,array[60,75,70,90,85,88])) v(p,t) loop
    target := r.t;
    select sp.*, (select harga_beli from public.batch_stok b where b.id_produk = r.p order by tanggal_masuk limit 1) as beli into sat
      from public.satuan_produk sp where sp.id_produk = r.p and sp.isi_satuan_dasar = 1;
    for i in 1..6 loop
      bln := (date_trunc('month', h) - make_interval(months => 7 - i))::date;
      select coalesce(sum(dp.jumlah_dasar),0) into ada from public.detail_pesanan dp join public.satuan_produk sp using (id_satuan) join public.pesanan ps using (id_pesanan)
       where sp.id_produk = r.p and ps.status = 'disetujui' and date_trunc('month', ps.tanggal at time zone 'Asia/Jakarta')::date = bln;
      q := target[i] - ada; continue when q <= 0;
      insert into public.pesanan (kode,id_pelanggan,tanggal,sumber,status,metode_bayar,cara_ambil,total,catatan)
      values ('TOKO-'||to_char(bln,'MMDD')||'-'||lpad((select count(*)+1 from public.pesanan where kode like 'TOKO-'||to_char(bln,'MMDD')||'-%')::text,3,'0'),
        umum, (bln + time '09:00') at time zone 'Asia/Jakarta','toko','disetujui','tunai','dibawa',q*sat.harga_jual,'Rekap penjualan sebulan (data contoh)') returning id_pesanan into o;
      insert into public.detail_pesanan (id_pesanan,id_satuan,nama_satuan,isi_satuan,jumlah,jumlah_dasar,harga_satuan,modal)
      values (o,sat.id_satuan,sat.nama_satuan,1,q,q,sat.harga_jual,q*sat.beli);
      insert into public.pembayaran (id_pesanan,tanggal,jumlah,metode) values (o,bln,q*sat.harga_jual,'tunai');
    end loop;
  end loop;
end $$;
select (select count(*) from public.produk) as barang, (select count(*) from public.pesanan) as transaksi, (select count(*) from public.pelanggan) as pelanggan;
