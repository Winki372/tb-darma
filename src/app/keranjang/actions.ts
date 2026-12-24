"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { formatRupiah, keFormatWaMe, validasiNomorWA } from "@/lib/format";
import { hitungJarakKm, hitungOngkir } from "@/lib/haversine";

export interface PayloadPesananWeb {
  nama: string;
  noWa: string;
  waPenerima: string;
  caraAmbil: "ambil" | "diantar" | "titip";
  metodeBayar: "tunai" | "transfer";
  alamatKirim: string;
  patokan: string;
  lat: number | null;
  lng: number | null;
  catatanPesanan: string;
  konfirmasiHargaBaru?: boolean;
  items: Array<{
    id_produk: string;
    id_satuan: string;
    jumlah: number;
    harga_client: number;
    catatan: string;
  }>;
}

export async function buatPesananWeb(payload: PayloadPesananWeb) {
  if (!payload.items || payload.items.length === 0) {
    return { error: "Keranjang masih kosong." };
  }
  if (!payload.nama.trim()) {
    return { error: "Nama pembeli wajib diisi." };
  }
  const cekWa = validasiNomorWA(payload.noWa);
  if (!cekWa.valid) return { error: cekWa.pesan };

  let waPenerimaNormal = "";
  if (payload.waPenerima.trim()) {
    const cekPenerima = validasiNomorWA(payload.waPenerima);
    if (!cekPenerima.valid) return { error: "WA Penerima: " + cekPenerima.pesan };
    waPenerimaNormal = cekPenerima.normalisasi;
  }

  if (payload.caraAmbil !== "ambil") {
    if (payload.lat === null || payload.lng === null || !payload.alamatKirim.trim()) {
      return { error: "Pilih titik kirim di peta dan isi alamat detail." };
    }
  }

  const admin = createAdminClient();
  const { data: profil } = await admin.from("profil_toko").select("*").single();
  const tokoLat = profil?.lat ?? -7.5666;
  const tokoLng = profil?.lng ?? 110.8167;

  // Periksa ulang harga resmi di server
  const idsSatuan = payload.items.map((i) => i.id_satuan);
  const { data: satuanDb } = await admin
    .from("satuan_produk")
    .select("id_satuan, id_produk, nama_satuan, isi_satuan_dasar, harga_jual, produk(nama_produk, tampil_di_web, aktif)")
    .in("id_satuan", idsSatuan);

  if (!satuanDb || satuanDb.length === 0) {
    return { error: "Barang tidak tersedia lagi di katalog." };
  }

  let adaPerubahanHarga = false;
  const hargaTerbaruMap: Record<string, number> = {};
  const detailSiap: Array<{
    id_produk: string;
    nama_produk: string;
    id_satuan: string;
    nama_satuan: string;
    isi_satuan: number;
    jumlah: number;
    jumlah_dasar: number;
    harga_satuan: number;
    catatan: string;
  }> = [];

  for (const item of payload.items) {
    if (item.jumlah <= 0) return { error: "Jumlah barang harus lebih dari 0." };
    const s = satuanDb.find((x) => x.id_satuan === item.id_satuan);
    const prod = Array.isArray(s?.produk) ? s.produk[0] : s?.produk;
    if (!s || !prod || !prod.tampil_di_web || !prod.aktif) {
      return { error: "Ada barang yang sudah tidak tampil di katalog." };
    }
    const hargaServer = Number(s.harga_jual);
    hargaTerbaruMap[item.id_satuan] = hargaServer;
    if (Math.round(hargaServer) !== Math.round(item.harga_client)) {
      adaPerubahanHarga = true;
    }
    detailSiap.push({
      id_produk: s.id_produk,
      nama_produk: prod.nama_produk,
      id_satuan: s.id_satuan,
      nama_satuan: s.nama_satuan,
      isi_satuan: Number(s.isi_satuan_dasar),
      jumlah: item.jumlah,
      jumlah_dasar: item.jumlah * Number(s.isi_satuan_dasar),
      harga_satuan: hargaServer,
      catatan: item.catatan.trim(),
    });
  }

  if (adaPerubahanHarga && !payload.konfirmasiHargaBaru) {
    return {
      hargaBerubah: true,
      hargaTerbaruMap,
      error: "Sebagian harga barang baru saja diperbarui toko. Silakan periksa total terbaru lalu tekan Pesan lagi.",
    };
  }

  const totalBarang = detailSiap.reduce((acc, d) => acc + d.harga_satuan * d.jumlah, 0);
  const jarakKm =
    payload.caraAmbil === "ambil" || payload.lat === null || payload.lng === null
      ? 0
      : hitungJarakKm(tokoLat, tokoLng, payload.lat, payload.lng);
  const ongkir = hitungOngkir(jarakKm, payload.caraAmbil);
  const totalBayar = totalBarang + ongkir;

  // Cari atau simpan pelanggan berdasarkan nomor WA
  let idPelanggan: string;
  const { data: pelAda } = await admin
    .from("pelanggan")
    .select("id_pelanggan")
    .eq("no_wa", cekWa.normalisasi)
    .maybeSingle();

  if (pelAda) {
    idPelanggan = pelAda.id_pelanggan;
  } else {
    const { data: pelBaru, error: errPel } = await admin
      .from("pelanggan")
      .insert({ nama: payload.nama.trim(), no_wa: cekWa.normalisasi, tipe: "perorangan" })
      .select("id_pelanggan")
      .single();
    if (errPel || !pelBaru) return { error: "Gagal menyimpan data pelanggan." };
    idPelanggan = pelBaru.id_pelanggan;
  }

  // Buat kode WEB-MMDD-NNN
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const prefix = `WEB-${mm}${dd}-`;
  const { count } = await admin
    .from("pesanan")
    .select("*", { count: "exact", head: true })
    .like("kode", `${prefix}%`);
  const kode = `${prefix}${String((count || 0) + 1).padStart(3, "0")}`;

  const { data: pesananBaru, error: errPes } = await admin
    .from("pesanan")
    .insert({
      kode,
      id_pelanggan: idPelanggan,
      sumber: "web",
      status: "menunggu",
      metode_bayar: payload.metodeBayar,
      cara_ambil: payload.caraAmbil,
      alamat_kirim: payload.caraAmbil === "ambil" ? "" : payload.alamatKirim.trim(),
      patokan: payload.caraAmbil === "ambil" ? "" : payload.patokan.trim(),
      lat: payload.caraAmbil === "ambil" ? null : payload.lat,
      lng: payload.caraAmbil === "ambil" ? null : payload.lng,
      jarak_km: jarakKm,
      ongkir,
      wa_penerima: waPenerimaNormal,
      catatan: payload.catatanPesanan.trim(),
      total: totalBarang,
    })
    .select("id_pesanan")
    .single();

  if (errPes || !pesananBaru) return { error: "Gagal menyimpan pesanan. Coba lagi." };

  const { error: errDet } = await admin.from("detail_pesanan").insert(
    detailSiap.map((d) => ({
      id_pesanan: pesananBaru.id_pesanan,
      id_produk: d.id_produk,
      id_satuan: d.id_satuan,
      nama_satuan: d.nama_satuan,
      isi_satuan: d.isi_satuan,
      jumlah: d.jumlah,
      jumlah_dasar: d.jumlah_dasar,
      harga_satuan: d.harga_satuan,
      catatan: d.catatan,
    }))
  );
  if (errDet) return { error: "Gagal menyimpan rincian barang." };

  // Susun teks WhatsApp sesuai Bagian 3.4 laporan
  const namaToko = profil?.nama_toko || "TB Darma";
  const labelKirim =
    payload.caraAmbil === "ambil"
      ? "Ambil di toko"
      : payload.caraAmbil === "diantar"
        ? "Diantar"
        : "Titip di toko (kirim bertahap)";

  const baris: string[] = [`Halo ${namaToko}, saya mau pesan (kode ${kode}):`];
  detailSiap.forEach((d, idx) => {
    baris.push(
      `${idx + 1}. ${d.nama_produk}, ${d.jumlah} ${d.nama_satuan} = ${formatRupiah(
        d.harga_satuan * d.jumlah
      )}`
    );
    if (d.catatan) baris.push(`   Catatan: ${d.catatan}`);
  });
  baris.push(`Total barang: ${formatRupiah(totalBarang)}`);
  baris.push(`Pengiriman: ${labelKirim}`);
  if (payload.caraAmbil !== "ambil") {
    baris.push(`Alamat: ${payload.alamatKirim.trim()}`);
    if (payload.patokan.trim()) baris.push(`Patokan: ${payload.patokan.trim()}`);
    baris.push(`Jarak: ±${String(jarakKm).replace(".", ",")} km dari ${namaToko}`);
    baris.push(
      `Lokasi peta: https://www.openstreetmap.org/?mlat=${payload.lat}&mlon=${payload.lng}`
    );
  }
  baris.push(`Ongkos kirim: ${formatRupiah(ongkir)}`);
  baris.push(`Pembayaran: ${payload.metodeBayar === "tunai" ? "Tunai" : "Transfer"}`);
  if (waPenerimaNormal) baris.push(`WA Penerima: ${waPenerimaNormal}`);
  if (payload.catatanPesanan.trim()) baris.push(`Catatan pesanan: ${payload.catatanPesanan.trim()}`);
  baris.push(`TOTAL BAYAR: ${formatRupiah(totalBayar)}`);
  baris.push(`Nama: ${payload.nama.trim()}`);
  baris.push("Mohon dikonfirmasi. Terima kasih.");

  const waUrl = `https://wa.me/${keFormatWaMe(profil?.no_wa || "081200001111")}?text=${encodeURIComponent(
    baris.join("\n")
  )}`;

  return {
    sukses: true,
    kode,
    totalBarang,
    ongkir,
    totalBayar,
    waUrl,
  };
}