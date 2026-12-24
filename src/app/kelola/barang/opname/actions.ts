"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function simpanPenyesuaianStok(formData: FormData) {
  const idProduk = String(formData.get("id_produk") || "");
  const idBatchDipilih = String(formData.get("id_batch") || "") || null;
  const hasilFisik = Number(formData.get("jumlah_fisik"));
  const alasanInput = String(formData.get("alasan") || "");
  const catatan = String(formData.get("catatan") || "").trim();

  if (!idProduk) return { error: "Barang wajib dipilih." };
  if (Number.isNaN(hasilFisik) || hasilFisik < 0) {
    return { error: "Hasil hitung tidak boleh kosong atau negatif." };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  const { data: batches } = await supabase
    .from("batch_stok")
    .select("id_batch, sisa, harga_beli, tanggal_masuk")
    .eq("id_produk", idProduk)
    .order("tanggal_masuk", { ascending: true });

  const jumlahSistem = (batches || []).reduce((acc, b) => acc + Number(b.sisa), 0);
  const selisih = hasilFisik - jumlahSistem;

  if (selisih !== 0 && !["salah_catat", "rusak", "hilang"].includes(alasanInput)) {
    return { error: "Selisih bukan 0 wajib memilih alasan." };
  }

  const alasanFinal = selisih === 0 ? "cocok" : alasanInput;

  // Sesuaikan sisa kiriman (batch)
  if (selisih < 0) {
    let perluKurang = Math.abs(selisih);
    const urutan = [...(batches || [])];
    if (idBatchDipilih) {
      urutan.sort((a, b) => (a.id_batch === idBatchDipilih ? -1 : b.id_batch === idBatchDipilih ? 1 : 0));
    }
    for (const b of urutan) {
      if (perluKurang <= 0) break;
      const potong = Math.min(Number(b.sisa), perluKurang);
      if (potong > 0) {
        await supabase
          .from("batch_stok")
          .update({ sisa: Number(b.sisa) - potong })
          .eq("id_batch", b.id_batch);
        perluKurang -= potong;
      }
    }
  } else if (selisih > 0) {
    const batchTerbaru = batches && batches.length > 0 ? batches[batches.length - 1] : null;
    if (batchTerbaru) {
      await supabase
        .from("batch_stok")
        .update({ sisa: Number(batchTerbaru.sisa) + selisih })
        .eq("id_batch", batchTerbaru.id_batch);
    } else {
      await supabase.from("batch_stok").insert({
        id_produk: idProduk,
        pemasok: "Penyesuaian Stok",
        jumlah_masuk: selisih,
        sisa: selisih,
        harga_beli: 0,
        created_by: userData.user?.id || null,
      });
    }
  }

  await supabase.from("penyesuaian_stok").insert({
    id_produk: idProduk,
    id_batch: idBatchDipilih,
    jumlah_sistem: jumlahSistem,
    jumlah_fisik: hasilFisik,
    alasan: alasanFinal,
    catatan,
    created_by: userData.user?.id || null,
  });

  revalidatePath("/kelola/barang");
  revalidatePath(`/kelola/barang/${idProduk}`);
  redirect("/kelola/barang");
}