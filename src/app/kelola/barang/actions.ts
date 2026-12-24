"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function simpanProdukBaru(formData: FormData) {
  const nama = String(formData.get("nama_produk") || "").trim();
  const kategori = String(formData.get("kategori") || "Umum").trim();
  const satuanDasar = String(formData.get("satuan_dasar") || "").trim();
  const hargaJual = Number(formData.get("harga_jual") || 0);
  const stokMin = Number(formData.get("stok_minimum") || 0);
  const batasUmurRaw = String(formData.get("batas_umur_hari") || "").trim();
  const batasUmur = batasUmurRaw ? Number(batasUmurRaw) : null;
  const tampilWeb = formData.get("tampil_di_web") === "on";
  const fotoUrl = String(formData.get("foto_url") || "").trim() || null;

  if (!nama || !satuanDasar) return { error: "Nama barang dan satuan dasar wajib diisi." };
  if (hargaJual < 0 || Number.isNaN(hargaJual)) return { error: "Harga jual tidak valid." };
  if (stokMin < 0) return { error: "Stok minimum tidak boleh negatif." };

  const supabase = await createClient();
  const { data: prod, error } = await supabase
    .from("produk")
    .insert({
      nama_produk: nama,
      kategori,
      satuan_dasar: satuanDasar,
      stok_minimum: stokMin,
      batas_umur_hari: batasUmur && batasUmur > 0 ? batasUmur : null,
      tampil_di_web: tampilWeb,
      foto_url: fotoUrl,
    })
    .select("id_produk")
    .single();

  if (error || !prod) return { error: "Gagal menyimpan barang baru." };

  await supabase.from("satuan_produk").insert({
    id_produk: prod.id_produk,
    nama_satuan: satuanDasar,
    isi_satuan_dasar: 1,
    harga_jual: hargaJual,
  });

  revalidatePath("/kelola/barang");
  revalidatePath("/");
  redirect(`/kelola/barang/${prod.id_produk}`);
}

export async function ubahTampilWeb(idProduk: string, tampil: boolean) {
  const supabase = await createClient();
  await supabase.from("produk").update({ tampil_di_web: tampil }).eq("id_produk", idProduk);
  revalidatePath(`/kelola/barang/${idProduk}`);
  revalidatePath("/kelola/barang");
  revalidatePath("/");
}

export async function ubahInfoProduk(formData: FormData) {
  const idProduk = String(formData.get("id_produk") || "");
  const nama = String(formData.get("nama_produk") || "").trim();
  const kategori = String(formData.get("kategori") || "Umum").trim();
  const stokMin = Number(formData.get("stok_minimum") || 0);
  const batasUmurRaw = String(formData.get("batas_umur_hari") || "").trim();
  const batasUmur = batasUmurRaw ? Number(batasUmurRaw) : null;

  if (!nama) return { error: "Nama barang wajib diisi." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("produk")
    .update({
      nama_produk: nama,
      kategori,
      stok_minimum: Math.max(0, stokMin),
      batas_umur_hari: batasUmur && batasUmur > 0 ? batasUmur : null,
    })
    .eq("id_produk", idProduk);

  if (error) return { error: "Gagal mengubah data barang." };
  revalidatePath(`/kelola/barang/${idProduk}`);
  revalidatePath("/kelola/barang");
  revalidatePath("/");
  return { sukses: true };
}

export async function tambahSatuanBesar(formData: FormData) {
  const idProduk = String(formData.get("id_produk") || "");
  const namaSatuan = String(formData.get("nama_satuan") || "").trim();
  const isi = Number(formData.get("isi_satuan_dasar") || 0);
  const harga = Number(formData.get("harga_jual") || -1);

  if (!namaSatuan || isi <= 0 || harga < 0) {
    return { error: "Nama satuan wajib diisi, isi harus > 0, dan harga wajib diisi." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("satuan_produk").insert({
    id_produk: idProduk,
    nama_satuan: namaSatuan,
    isi_satuan_dasar: isi,
    harga_jual: harga,
  });

  if (error) return { error: "Gagal menambah satuan jual." };
  revalidatePath(`/kelola/barang/${idProduk}`);
  revalidatePath("/");
  return { sukses: true };
}

export async function ubahHargaSatuan(idSatuan: string, idProduk: string, hargaBaru: number) {
  if (hargaBaru < 0 || Number.isNaN(hargaBaru)) return { error: "Harga tidak valid." };
  const supabase = await createClient();
  await supabase.from("satuan_produk").update({ harga_jual: hargaBaru }).eq("id_satuan", idSatuan);
  revalidatePath(`/kelola/barang/${idProduk}`);
  revalidatePath("/");
  return { sukses: true };
}

export async function catatBarangMasuk(formData: FormData) {
  const idProduk = String(formData.get("id_produk") || "");
  const pemasok = String(formData.get("pemasok") || "").trim();
  const jumlahBeli = Number(formData.get("jumlah_beli") || 0);
  const isiPerSatuan = Number(formData.get("isi_per_satuan") || 0);
  const hargaBeliDasar = Number(formData.get("harga_beli") || -1);
  const tanggalMasuk = String(formData.get("tanggal_masuk") || "");

  if (!idProduk) return { error: "Barang wajib dipilih." };
  if (jumlahBeli <= 0 || isiPerSatuan <= 0) return { error: "Jumlah dan isi per satuan harus lebih dari 0." };
  if (hargaBeliDasar < 0 || Number.isNaN(hargaBeliDasar)) return { error: "Harga beli wajib diisi." };

  const hariIni = new Date().toISOString().slice(0, 10);
  if (!tanggalMasuk || tanggalMasuk > hariIni) {
    return { error: "Tanggal masuk tidak boleh di masa depan." };
  }

  const jumlahDasar = jumlahBeli * isiPerSatuan;
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  const { error } = await supabase.from("batch_stok").insert({
    id_produk: idProduk,
    pemasok,
    tanggal_masuk: tanggalMasuk,
    jumlah_masuk: jumlahDasar,
    sisa: jumlahDasar,
    harga_beli: hargaBeliDasar,
    created_by: userData.user?.id || null,
  });

  if (error) return { error: "Gagal menyimpan barang masuk." };

  revalidatePath("/kelola/barang");
  revalidatePath(`/kelola/barang/${idProduk}`);
  redirect(`/kelola/barang/${idProduk}`);
}