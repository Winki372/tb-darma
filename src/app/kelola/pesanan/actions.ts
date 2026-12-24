"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Lazy-cancel: otomatis membatalkan pesanan web 'menunggu' yang umurnya > 24 jam
 * tanpa perlu cron job berbayar. Dipanggil saat halaman B2 dibuka.
 */
export async function batalkanPesananLewat24Jam() {
  const supabase = await createClient();
  const batas = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  await supabase
    .from("pesanan")
    .update({
      status: "batal",
      alasan_batal: "Batal otomatis (tidak dikonfirmasi dalam 24 jam)",
    })
    .eq("sumber", "web")
    .eq("status", "menunggu")
    .lt("tanggal", batas);
}

export interface PayloadSetujuiPesanan {
  idPesanan: string;
  caraAmbil: "ambil" | "diantar" | "titip";
  metodeBayar: "tunai" | "transfer" | "bon";
  ongkir: number;
  proyek: string;
  jatuhTempo: string;
  sudahDibayar: boolean;
  noReferensi: string;
  items: Array<{
    id_detail: string;
    id_produk: string;
    isi_satuan: number;
    harga_satuan: number;
    jumlah: number;
  }>;
}

export async function setujuiPesananWeb(payload: PayloadSetujuiPesanan) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  const { data: pesanan } = await supabase
    .from("pesanan")
    .select("id_pesanan, status")
    .eq("id_pesanan", payload.idPesanan)
    .single();

  if (!pesanan || pesanan.status !== "menunggu") {
    return { error: "Pesanan sudah diproses atau tidak ditemukan." };
  }

  if (payload.metodeBayar === "bon" && !payload.jatuhTempo) {
    return { error: "Tanggal jatuh tempo wajib diisi bila metode bayar diubah ke Bon." };
  }

  if (payload.ongkir < 0 || Number.isNaN(payload.ongkir)) {
    return { error: "Ongkos kirim tidak boleh negatif." };
  }

  let totalBarang = 0;

  // Proses tiap baris item dan ambil stok FIFO (izinkan kurang pada pesanan web)
  for (const item of payload.items) {
    if (item.jumlah <= 0) {
      return { error: "Jumlah tiap barang harus lebih dari 0." };
    }
    const jumlahDasar = item.jumlah * item.isi_satuan;
    totalBarang += item.jumlah * item.harga_satuan;

    const { data: fifoData, error: errFifo } = await supabase.rpc("ambil_stok_fifo", {
      p_id_produk: item.id_produk,
      p_jumlah_dasar: jumlahDasar,
      p_izinkan_kurang: true,
    });

    if (errFifo) {
      return { error: `Gagal memproses stok FIFO: ${errFifo.message}` };
    }

    const hasilFifo = Array.isArray(fifoData) ? fifoData[0] : fifoData;
    const totalModal = Number(hasilFifo?.total_modal || 0);
    const kekurangan = Number(hasilFifo?.kekurangan || 0);

    await supabase
      .from("detail_pesanan")
      .update({
        jumlah: item.jumlah,
        jumlah_dasar: jumlahDasar,
        modal: totalModal,
        kekurangan_stok: kekurangan,
      })
      .eq("id_detail", item.id_detail);
  }

  const ongkirFinal = payload.caraAmbil === "ambil" ? 0 : payload.ongkir;

  const { error: errUpd } = await supabase
    .from("pesanan")
    .update({
      status: "disetujui",
      cara_ambil: payload.caraAmbil,
      metode_bayar: payload.metodeBayar,
      ongkir: ongkirFinal,
      total: totalBarang,
      proyek: payload.proyek.trim(),
      jatuh_tempo: payload.metodeBayar === "bon" ? payload.jatuhTempo : null,
    })
    .eq("id_pesanan", payload.idPesanan);

  if (errUpd) {
    return { error: "Gagal memperbarui status pesanan." };
  }

  // Catat pembayaran HANYA bila metode tunai/transfer dan dipilih sudah dibayar
  if (payload.metodeBayar !== "bon" && payload.sudahDibayar) {
    await supabase.from("pembayaran").insert({
      id_pesanan: payload.idPesanan,
      jumlah: totalBarang + ongkirFinal,
      metode: payload.metodeBayar,
      no_referensi: payload.metodeBayar === "transfer" ? payload.noReferensi.trim() : "",
      created_by: userData.user?.id || null,
    });
  }

  revalidatePath("/kelola");
  revalidatePath("/kelola/pesanan");
  revalidatePath("/kelola/barang");
  redirect(`/kelola/pesanan/${payload.idPesanan}/nota`);
}

export async function tolakPesananWeb(idPesanan: string, alasan: string) {
  if (!alasan.trim()) {
    return { error: "Alasan penolakan wajib diisi." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("pesanan")
    .update({ status: "ditolak", alasan_batal: alasan.trim() })
    .eq("id_pesanan", idPesanan)
    .eq("status", "menunggu");

  if (error) return { error: "Gagal menolak pesanan." };

  revalidatePath("/kelola");
  revalidatePath("/kelola/pesanan");
  redirect("/kelola/pesanan?sumber=web&tab=batal");
}

export async function konfirmasiSudahDibayar(
  idPesanan: string,
  metode: "tunai" | "transfer",
  noReferensi: string
) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  const { data: pesanan } = await supabase
    .from("pesanan")
    .select("total, ongkir, pembayaran(jumlah, dibatalkan)")
    .eq("id_pesanan", idPesanan)
    .single();

  if (!pesanan) return { error: "Transaksi tidak ditemukan." };

  const sudahBayar = (pesanan.pembayaran || [])
    .filter((b: { dibatalkan: boolean }) => !b.dibatalkan)
    .reduce((acc: number, b: { jumlah: number }) => acc + Number(b.jumlah), 0);

  const sisa = Math.max(0, Number(pesanan.total) + Number(pesanan.ongkir) - sudahBayar);
  if (sisa <= 0) return { error: "Transaksi ini sudah lunas." };

  const { error } = await supabase.from("pembayaran").insert({
    id_pesanan: idPesanan,
    jumlah: sisa,
    metode,
    no_referensi: metode === "transfer" ? noReferensi.trim() : "",
    created_by: userData.user?.id || null,
  });

  if (error) return { error: "Gagal mencatat pembayaran." };

  revalidatePath(`/kelola/pesanan/${idPesanan}/nota`);
  revalidatePath("/kelola/pesanan");
  revalidatePath("/kelola");
  return { sukses: true };
}

export async function batalkanTransaksi(idPesanan: string, alasan: string) {
  if (!alasan.trim()) {
    return { error: "Alasan pembatalan wajib diisi." };
  }

  const supabase = await createClient();
  const { data: pesanan } = await supabase
    .from("pesanan")
    .select("id_pesanan, status, detail_pesanan(id_produk, jumlah_dasar, kekurangan_stok)")
    .eq("id_pesanan", idPesanan)
    .single();

  if (!pesanan || !["disetujui", "selesai"].includes(pesanan.status)) {
    return { error: "Transaksi tidak dapat dibatalkan." };
  }

  // Kembalikan stok yang benar-benar diambil dari gudang ke batch tertua
  for (const det of pesanan.detail_pesanan || []) {
    const diambil = Math.max(0, Number(det.jumlah_dasar) - Number(det.kekurangan_stok || 0));
    if (diambil <= 0) continue;

    const { data: batch } = await supabase
      .from("batch_stok")
      .select("id_batch, sisa")
      .eq("id_produk", det.id_produk)
      .order("tanggal_masuk", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (batch) {
      await supabase
        .from("batch_stok")
        .update({ sisa: Number(batch.sisa) + diambil })
        .eq("id_batch", batch.id_batch);
    }
  }

  // Tandai pembayaran nota ini sebagai dibatalkan (tanpa hapus data)
  await supabase
    .from("pembayaran")
    .update({ dibatalkan: true })
    .eq("id_pesanan", idPesanan);

  // Ubah status pesanan menjadi batal
  await supabase
    .from("pesanan")
    .update({ status: "batal", alasan_batal: alasan.trim() })
    .eq("id_pesanan", idPesanan);

  revalidatePath(`/kelola/pesanan/${idPesanan}/nota`);
  revalidatePath("/kelola/pesanan");
  revalidatePath("/kelola/barang");
  revalidatePath("/kelola");
  return { sukses: true };
}