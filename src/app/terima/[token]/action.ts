"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

export async function simpanTandaTerima(
  token: string,
  namaPenerima: string,
  ttdDataUrl: string
) {
  if (!token || token.length < 16) return { error: "Tautan tanda terima tidak valid." };
  if (!namaPenerima.trim()) return { error: "Nama penerima wajib diisi." };
  if (!ttdDataUrl || !ttdDataUrl.startsWith("data:image/png;base64,")) {
    return { error: "Tanda tangan wajib diisi terlebih dulu." };
  }
  if (ttdDataUrl.length > 500000) {
    return { error: "Ukuran gambar tanda tangan terlalu besar. Silakan ulangi." };
  }

  const admin = createAdminClient();

  const { data: sj } = await admin
    .from("surat_jalan")
    .select("id_sj, id_pesanan, status")
    .eq("token", token)
    .maybeSingle();

  if (!sj) return { error: "Surat jalan tidak ditemukan." };
  if (sj.status === "batal") return { error: "Surat jalan ini sudah dibatalkan." };
  if (sj.status === "diterima") return { error: "Surat jalan ini sudah ditandatangani sebelumnya." };

  const waktuTerima = new Date().toISOString();

  const { error } = await admin
    .from("surat_jalan")
    .update({
      status: "diterima",
      nama_penerima: namaPenerima.trim(),
      ttd_penerima: ttdDataUrl,
      waktu_terima: waktuTerima,
    })
    .eq("id_sj", sj.id_sj)
    .eq("status", "dikirim");

  if (error) return { error: "Gagal menyimpan tanda terima. Coba lagi." };

  // Cek apakah seluruh pesanan sudah lunas DAN seluruh barang sudah diterima -> ubah ke 'selesai'
  const { data: pesanan } = await admin
    .from("pesanan")
    .select(
      "id_pesanan, total, ongkir, status, pembayaran(jumlah, dibatalkan), detail_pesanan(jumlah_dasar, pengiriman(jumlah_dikirim, surat_jalan(status))), surat_jalan(status)"
    )
    .eq("id_pesanan", sj.id_pesanan)
    .single();

  if (pesanan && pesanan.status === "disetujui") {
    const sudahBayar = (pesanan.pembayaran || [])
      .filter((b: { dibatalkan: boolean }) => !b.dibatalkan)
      .reduce((acc: number, b: { jumlah: number }) => acc + Number(b.jumlah), 0);
    const lunas = sudahBayar >= Number(pesanan.total) + Number(pesanan.ongkir);

    const adaSjAktif = (pesanan.surat_jalan || []).some(
      (s: { status: string }) => s.status === "dikirim"
    );
    const semuaTerkirim = (pesanan.detail_pesanan || []).every((d) => {
      const terkirim = (d.pengiriman || [])
        .filter((k: { surat_jalan?: { status?: string } | Array<{ status?: string }> }) => {
          const sjItem = Array.isArray(k.surat_jalan) ? k.surat_jalan[0] : k.surat_jalan;
          return sjItem?.status !== "batal";
        })
        .reduce((acc: number, k: { jumlah_dikirim: number }) => acc + Number(k.jumlah_dikirim), 0);
      return terkirim >= Number(d.jumlah_dasar);
    });

    if (lunas && !adaSjAktif && semuaTerkirim) {
      await admin
        .from("pesanan")
        .update({ status: "selesai" })
        .eq("id_pesanan", pesanan.id_pesanan);
    }
  }

  revalidatePath(`/terima/${token}`);
  revalidatePath(`/kelola/kiriman/${sj.id_sj}`);
  revalidatePath("/kelola/kiriman");
  return { sukses: true };
}