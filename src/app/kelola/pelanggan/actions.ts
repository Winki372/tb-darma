"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validasiNomorWA } from "@/lib/format";

export async function tambahPelanggan(formData: FormData) {
  const nama = String(formData.get("nama") || "").trim();
  const noWaRaw = String(formData.get("no_wa") || "").trim();
  const tipe = String(formData.get("tipe") || "perorangan");

  if (!nama) return { error: "Nama pelanggan wajib diisi." };

  let noWaSimpan = "";
  if (noWaRaw) {
    const cek = validasiNomorWA(noWaRaw);
    if (!cek.valid) return { error: cek.pesan };
    noWaSimpan = cek.normalisasi; // selalu disimpan awalan 08
  }

  const supabase = await createClient();
  const { error } = await supabase.from("pelanggan").insert({
    nama,
    no_wa: noWaSimpan,
    tipe: ["mandor", "tukang", "perorangan"].includes(tipe) ? tipe : "perorangan",
  });

  if (error) return { error: "Gagal menambah pelanggan." };
  revalidatePath("/kelola/pelanggan");
  return { sukses: true };
}