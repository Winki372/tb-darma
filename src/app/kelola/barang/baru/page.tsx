"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { simpanProdukBaru } from "../actions";

async function kompresFoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const maks = 800;
  const skala = Math.min(1, maks / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * skala);
  canvas.height = Math.round(bitmap.height * skala);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) =>
    canvas.toBlob((blob) => resolve(blob || file), "image/jpeg", 0.78)
  );
}

export default function HalamanBarangBaru() {
  const [fotoUrl, setFotoUrl] = useState("");
  const [sedangUnggah, setSedangUnggah] = useState(false);
  const [error, setError] = useState("");
  const [sedangSimpan, setSedangSimpan] = useState(false);

  const unggahFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSedangUnggah(true);
    setError("");
    try {
      const blob = await kompresFoto(file);
      const supabase = createClient();
      const namaFile = `produk-${Date.now()}.jpg`;
      const { error: errUp } = await supabase.storage
        .from("foto-produk")
        .upload(namaFile, blob, { contentType: "image/jpeg" });
      if (errUp) throw errUp;
      const { data } = supabase.storage.from("foto-produk").getPublicUrl(namaFile);
      setFotoUrl(data.publicUrl);
    } catch {
      setError("Gagal mengunggah foto. Pastikan policy Storage sudah dipasang.");
    } finally {
      setSedangUnggah(false);
    }
  };

  const handleSubmit = async (formData: FormData) => {
    setSedangSimpan(true);
    setError("");
    formData.set("foto_url", fotoUrl);
    const res = await simpanProdukBaru(formData);
    if (res?.error) {
      setError(res.error);
      setSedangSimpan(false);
    }
  };

  return (
    <main className="p-4 max-w-xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href="/kelola/barang"
          className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-lg font-bold text-[#1C1917]">Tambah Barang Baru</h1>
      </div>

      <form
        action={handleSubmit}
        className="bg-white border border-stone-200 rounded-2xl p-4 space-y-4"
      >
        <div>
          <label className="text-sm font-medium block mb-1">Nama barang *</label>
          <input
            name="nama_produk"
            required
            placeholder="Misal: Cat Tembok 5 kg"
            className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium block mb-1">Kategori</label>
            <input
              name="kategori"
              defaultValue="Semen & Pasir"
              className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Satuan dasar *</label>
            <input
              name="satuan_dasar"
              required
              placeholder="sak / kg / dus / batang"
              className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">Harga jual per satuan dasar (Rp) *</label>
          <input
            name="harga_jual"
            type="number"
            min="0"
            required
            placeholder="62000"
            className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm angka-uang"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium block mb-1">Stok minimum</label>
            <input
              name="stok_minimum"
              type="number"
              min="0"
              defaultValue="10"
              className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm angka-uang"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Batas umur (hari, opsional)</label>
            <input
              name="batas_umur_hari"
              type="number"
              min="1"
              placeholder="Mis. 45 untuk semen"
              className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm angka-uang"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">Foto barang (otomatis dikecilkan)</label>
          <label className="flex items-center justify-center gap-2 h-12 rounded-xl border border-dashed border-stone-300 text-sm text-stone-600 cursor-pointer hover:bg-stone-50">
            <Upload className="w-4 h-4" />
            {sedangUnggah ? "Mengompres & mengunggah..." : fotoUrl ? "Ganti foto" : "Pilih foto"}
            <input type="file" accept="image/*" onChange={unggahFoto} className="hidden" />
          </label>
          {fotoUrl && (
            <img src={fotoUrl} alt="Pratinjau" className="w-24 h-24 object-cover rounded-xl mt-2 border" />
          )}
        </div>

        <label className="flex items-center gap-2.5 text-sm text-stone-800">
          <input type="checkbox" name="tampil_di_web" defaultChecked className="w-4 h-4 accent-[#C2410C]" />
          Tampilkan di katalog website pembeli
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={sedangSimpan || sedangUnggah}
          className="w-full h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white font-semibold cursor-pointer"
        >
          {sedangSimpan ? "Menyimpan..." : "Simpan Barang"}
        </button>
      </form>
    </main>
  );
}