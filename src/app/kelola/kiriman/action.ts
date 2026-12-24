"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface PayloadSuratJalan {
  idPesanan: string;
  tanggalKirim: string;
  sopir: string;
  alamat: string;
  items: Array<{
    id_detail: string;
    jumlah_dikirim: number; // dalam satuan_dasar
  }>;
}

export async function buatSuratJalan(payload: PayloadSuratJalan) {
  if (!payload.idPesanan) return { error: "Pesanan tidak ditemukan." };
  if (!payload.tanggalKirim) return { error: "Tanggal kirim wajib diisi." };

  const itemAktif = payload.items.filter((i) => Number(i.jumlah_dikirim) > 0);
  if (itemAktif.length === 0) {
    return { error: "Isi jumlah dikirim minimal pada satu barang (lebih dari 0)." };
  }

  const supabase = await createClient();

  const { data: pesanan } = await supabase
    .from("pesanan")
    .select(
      "id_pesanan, status, cara_ambil, alamat_kirim, detail_pesanan(id_detail, jumlah_dasar, produk(nama_produk, satuan_dasar), pengiriman(jumlah_dikirim, surat_jalan(status)))"
    )
    .eq("id_pesanan", payload.idPesanan)
    .single();

  if (!pesanan || !["disetujui", "selesai"].includes(pesanan.status)) {
    return { error: "Pesanan tidak valid atau sudah dibatalkan." };
  }
  if (pesanan.cara_ambil === "ambil") {
    return { error: "Pesanan ambil di toko tidak memerlukan surat jalan." };
  }

  // Validasi ulang sisa per barang di server agar tidak pernah melebihi pesanan
  const detailMap = new Map<
    string,
    { nama: string; satuan: string; sisa: number }
  >();

  for (const d of pesanan.detail_pesanan || []) {
    const prod = Array.isArray(d.produk) ? d.produk[0] : d.produk;
    const sudahKirim = (d.pengiriman || [])
      .filter((k: { surat_jalan?: { status?: string } | Array<{ status?: string }> }) => {
        const sj = Array.isArray(k.surat_jalan) ? k.surat_jalan[0] : k.surat_jalan;
        return sj?.status !== "batal";
      })
      .reduce((acc: number, k: { jumlah_dikirim: number }) => acc + Number(k.jumlah_dikirim), 0);

    const sisa = Math.max(0, Number(d.jumlah_dasar) - sudahKirim);
    detailMap.set(d.id_detail, {
      nama: prod?.nama_produk || "Barang",
      satuan: prod?.satuan_dasar || "",
      sisa,
    });
  }

  for (const item of itemAktif) {
    const info = detailMap.get(item.id_detail);
    if (!info) return { error: "Ada barang yang tidak sesuai dengan pesanan ini." };
    if (Number(item.jumlah_dikirim) > info.sisa) {
      return {
        error: `Jumlah kirim ${info.nama} (${item.jumlah_dikirim} ${info.satuan}) melebihi sisa (${info.sisa} ${info.satuan}).`,
      };
    }
  }

  // Buat nomor surat jalan SJ-MMDD-NNN dan token acak 32 karakter hex
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const prefix = `SJ-${mm}${dd}-`;
  const { count } = await supabase
    .from("surat_jalan")
    .select("*", { count: "exact", head: true })
    .like("no_sj", `${prefix}%`);

  let sjBaru: { id_sj: string } | null = null;
  let errorSimpan = "";

  for (let coba = 0; coba < 5; coba++) {
    const urut = String((count || 0) + 1 + coba).padStart(3, "0");
    const noSj = `${prefix}${urut}`;
    const token = crypto.randomBytes(16).toString("hex");

    const { data, error } = await supabase
      .from("surat_jalan")
      .insert({
        no_sj: noSj,
        token,
        id_pesanan: payload.idPesanan,
        tanggal_kirim: payload.tanggalKirim,
        sopir: payload.sopir.trim(),
        alamat: payload.alamat.trim() || pesanan.alamat_kirim || "",
        status: "dikirim",
      })
      .select("id_sj")
      .single();

    if (!error && data) {
      sjBaru = data;
      break;
    }
    if (error?.code !== "23505") {
      errorSimpan = error?.message || "Gagal membuat surat jalan.";
      break;
    }
  }

  if (!sjBaru) {
    return { error: errorSimpan || "Gagal membuat nomor surat jalan unik. Coba lagi." };
  }

  const { error: errKirim } = await supabase.from("pengiriman").insert(
    itemAktif.map((i) => ({
      id_sj: sjBaru!.id_sj,
      id_detail: i.id_detail,
      jumlah_dikirim: Number(i.jumlah_dikirim),
    }))
  );

  if (errKirim) {
    // Bersihkan surat jalan jika gagal menyimpan detail pengiriman
    await supabase.from("surat_jalan").update({ status: "batal", alasan_batal: "Gagal simpan rincian barang" }).eq("id_sj", sjBaru.id_sj);
    return { error: "Gagal menyimpan rincian barang kiriman." };
  }

  revalidatePath("/kelola/kiriman");
  revalidatePath(`/kelola/kiriman/titipan/${payload.idPesanan}`);
  revalidatePath("/kelola/barang");
  revalidatePath("/kelola");
  redirect(`/kelola/kiriman/${sjBaru.id_sj}`);
}

export async function batalkanSuratJalan(idSj: string, alasan: string) {
  if (!alasan.trim()) {
    return { error: "Alasan pembatalan surat jalan wajib diisi." };
  }

  const supabase = await createClient();
  const { data: sj } = await supabase
    .from("surat_jalan")
    .select("id_sj, id_pesanan, status")
    .eq("id_sj", idSj)
    .single();

  if (!sj) return { error: "Surat jalan tidak ditemukan." };
  if (sj.status === "diterima") {
    return { error: "Surat jalan yang sudah diterima tidak dapat dibatalkan." };
  }
  if (sj.status === "batal") {
    return { error: "Surat jalan ini sudah dibatalkan." };
  }

  const { error } = await supabase
    .from("surat_jalan")
    .update({ status: "batal", alasan_batal: alasan.trim() })
    .eq("id_sj", idSj);

  if (error) return { error: "Gagal membatalkan surat jalan." };

  revalidatePath(`/kelola/kiriman/${idSj}`);
  revalidatePath(`/kelola/kiriman/titipan/${sj.id_pesanan}`);
  revalidatePath("/kelola/kiriman");
  revalidatePath("/kelola/barang");
  revalidatePath("/kelola");
  return { sukses: true };
}