"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validasiNomorWA } from "@/lib/format";

export async function tambahPelangganCepat(nama: string, noWa: string, tipe: string) {
  if (!nama.trim()) return { error: "Nama pelanggan wajib diisi." };
  let waNormal = "";
  if (noWa.trim()) {
    const cek = validasiNomorWA(noWa);
    if (!cek.valid) return { error: cek.pesan };
    waNormal = cek.normalisasi;
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pelanggan")
    .insert({ nama: nama.trim(), no_wa: waNormal, tipe })
    .select("id_pelanggan, nama, tipe")
    .single();
  if (error || !data) return { error: "Gagal menambah pelanggan." };
  revalidatePath("/kelola/kasir");
  return { pelanggan: data };
}

export interface PayloadKasir {
  idPelanggan: string;
  proyek: string;
  metodeBayar: "tunai" | "transfer" | "bon";
  noReferensi: string;
  jatuhTempo: string;
  caraAmbil: "ambil" | "diantar" | "titip";
  ongkir: number;
  alamatKirim: string;
  items: Array<{
    id_produk: string;
    id_satuan: string;
    nama_satuan: string;
    isi_satuan: number;
    harga_satuan: number;
    jumlah: number;
  }>;
}

export async function simpanPenjualanToko(payload: PayloadKasir) {
  if (!payload.items.length) return { error: "Daftar belanja masih kosong." };

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  const { data: pel } = await supabase
    .from("pelanggan")
    .select("id_pelanggan, tipe")
    .eq("id_pelanggan", payload.idPelanggan)
    .single();

  if (!pel) return { error: "Pembeli tidak valid." };
  if (pel.tipe === "umum" && (payload.metodeBayar === "bon" || payload.caraAmbil === "titip")) {
    return { error: "Pilih pelanggan terdaftar terlebih dulu untuk transaksi Bon atau Titip." };
  }
  if (payload.metodeBayar === "bon" && !payload.jatuhTempo) {
    return { error: "Tanggal jatuh tempo wajib diisi untuk transaksi Bon." };
  }

  // Cek stok tersedia sebelum simpan (kasir toko menolak jika melebihi stok)
  const kebutuhanPerProduk: Record<string, number> = {};
  for (const i of payload.items) {
    if (i.jumlah <= 0) return { error: "Jumlah barang harus lebih dari 0." };
    kebutuhanPerProduk[i.id_produk] =
      (kebutuhanPerProduk[i.id_produk] || 0) + i.jumlah * i.isi_satuan;
  }

  for (const [idProd, butuh] of Object.entries(kebutuhanPerProduk)) {
    const { data: batches } = await supabase
      .from("batch_stok")
      .select("sisa")
      .eq("id_produk", idProd)
      .gt("sisa", 0);
    const tersedia = (batches || []).reduce((acc, b) => acc + Number(b.sisa), 0);
    if (butuh > tersedia) {
      return { error: `Jumlah melebihi stok tersedia (sisa di gudang: ${tersedia}).` };
    }
  }

  const totalBarang = payload.items.reduce((acc, i) => acc + i.jumlah * i.harga_satuan, 0);
  const ongkirFinal = payload.caraAmbil === "diantar" ? Math.max(0, payload.ongkir || 0) : 0;

  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const prefix = `TOKO-${mm}${dd}-`;
  const { count } = await supabase
    .from("pesanan")
    .select("*", { count: "exact", head: true })
    .like("kode", `${prefix}%`);
  const kode = `${prefix}${String((count || 0) + 1).padStart(3, "0")}`;

  const { data: pesananBaru, error: errPes } = await supabase
    .from("pesanan")
    .insert({
      kode,
      id_pelanggan: payload.idPelanggan,
      proyek: payload.proyek.trim(),
      sumber: "toko",
      status: "disetujui",
      metode_bayar: payload.metodeBayar,
      cara_ambil: payload.caraAmbil,
      alamat_kirim: payload.caraAmbil === "diantar" ? payload.alamatKirim.trim() : "",
      ongkir: ongkirFinal,
      total: totalBarang,
      jatuh_tempo: payload.metodeBayar === "bon" ? payload.jatuhTempo : null,
      created_by: userData.user?.id || null,
    })
    .select("id_pesanan")
    .single();

  if (errPes || !pesananBaru) return { error: "Belum tersimpan, coba lagi." };

  for (const item of payload.items) {
    const jumlahDasar = item.jumlah * item.isi_satuan;
    const { data: fifoData, error: errFifo } = await supabase.rpc("ambil_stok_fifo", {
      p_id_produk: item.id_produk,
      p_jumlah_dasar: jumlahDasar,
      p_izinkan_kurang: false,
    });
    if (errFifo) return { error: errFifo.message };
    const hasil = Array.isArray(fifoData) ? fifoData[0] : fifoData;

    await supabase.from("detail_pesanan").insert({
      id_pesanan: pesananBaru.id_pesanan,
      id_produk: item.id_produk,
      id_satuan: item.id_satuan,
      nama_satuan: item.nama_satuan,
      isi_satuan: item.isi_satuan,
      jumlah: item.jumlah,
      jumlah_dasar: jumlahDasar,
      harga_satuan: item.harga_satuan,
      modal: Number(hasil?.total_modal || 0),
    });
  }

  // Untuk tunai/transfer di toko langsung lunas
  if (payload.metodeBayar !== "bon") {
    await supabase.from("pembayaran").insert({
      id_pesanan: pesananBaru.id_pesanan,
      jumlah: totalBarang + ongkirFinal,
      metode: payload.metodeBayar,
      no_referensi: payload.metodeBayar === "transfer" ? payload.noReferensi.trim() : "",
      created_by: userData.user?.id || null,
    });
  }

  revalidatePath("/kelola");
  revalidatePath("/kelola/pesanan");
  revalidatePath("/kelola/barang");
  redirect(`/kelola/pesanan/${pesananBaru.id_pesanan}/nota`);
}