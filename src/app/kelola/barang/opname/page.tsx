"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { simpanPenyesuaianStok } from "./actions";

interface ProdukOpname {
  id_produk: string;
  nama_produk: string;
  satuan_dasar: string;
  batch_stok: Array<{ id_batch: string; tanggal_masuk: string; pemasok: string; sisa: number }>;
}

export default function HalamanOpname() {
  const sp = useSearchParams();
  const [produkList, setProdukList] = useState<ProdukOpname[]>([]);
  const [idProduk, setIdProduk] = useState(sp.get("produk") || "");
  const [hasilFisik, setHasilFisik] = useState("");
  const [alasan, setAlasan] = useState("salah_catat");
  const [idBatch, setIdBatch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("produk")
      .select("id_produk, nama_produk, satuan_dasar, batch_stok(id_batch, tanggal_masuk, pemasok, sisa)")
      .eq("aktif", true)
      .order("nama_produk")
      .then(({ data }) => {
        const list = (data as ProdukOpname[]) || [];
        setProdukList(list);
        const awal = list.find((p) => p.id_produk === sp.get("produk")) || list[0];
        if (awal) setIdProduk(awal.id_produk);
      });
  }, [sp]);

  const produk = produkList.find((p) => p.id_produk === idProduk);
  const batchesAktif = (produk?.batch_stok || []).filter((b) => Number(b.sisa) > 0);
  const jumlahSistem = batchesAktif.reduce((acc, b) => acc + Number(b.sisa), 0);
  const selisih = hasilFisik === "" ? 0 : (parseFloat(hasilFisik) || 0) - jumlahSistem;

  return (
    <main className="p-4 max-w-xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href="/kelola/barang"
          className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-lg font-bold text-[#1C1917]">Hitung Ulang Stok & Barang Rusak</h1>
      </div>

      <form
        action={async (fd) => {
          setLoading(true);
          setError("");
          const res = await simpanPenyesuaianStok(fd);
          if (res?.error) {
            setError(res.error);
            setLoading(false);
          }
        }}
        className="bg-white border border-stone-200 rounded-2xl p-4 space-y-4"
      >
        <div>
          <label className="text-sm font-medium block mb-1">Barang *</label>
          <select
            name="id_produk"
            value={idProduk}
            onChange={(e) => setIdProduk(e.target.value)}
            className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm bg-white"
          >
            {produkList.map((p) => (
              <option key={p.id_produk} value={p.id_produk}>
                {p.nama_produk}
              </option>
            ))}
          </select>
        </div>

        <div className="p-3 rounded-xl bg-stone-50 flex justify-between text-sm">
          <span className="text-stone-600">Stok bisa dijual menurut aplikasi</span>
          <strong className="angka-uang">
            {jumlahSistem} {produk?.satuan_dasar}
          </strong>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">
            Hasil hitung di toko ({produk?.satuan_dasar}) *
          </label>
          <input
            name="jumlah_fisik"
            type="number"
            min="0"
            step="any"
            required
            value={hasilFisik}
            onChange={(e) => setHasilFisik(e.target.value)}
            className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm angka-uang"
          />
        </div>

        {hasilFisik !== "" && (
          <div className="p-3 rounded-xl bg-orange-50 text-sm flex justify-between">
            <span>Selisih</span>
            <strong className="angka-uang text-[#C2410C]">
              {selisih > 0 ? `+${selisih}` : selisih} {produk?.satuan_dasar}
            </strong>
          </div>
        )}

        {selisih !== 0 && (
          <>
            <div>
              <label className="text-sm font-medium block mb-1">Alasan selisih *</label>
              <select
                name="alasan"
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
                className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm bg-white"
              >
                <option value="salah_catat">Salah catat</option>
                <option value="rusak">Rusak (misal semen mengeras)</option>
                <option value="hilang">Hilang</option>
              </select>
            </div>

            {alasan === "rusak" && batchesAktif.length > 0 && (
              <div>
                <label className="text-sm font-medium block mb-1">Pilih kiriman yang rusak</label>
                <select
                  name="id_batch"
                  value={idBatch}
                  onChange={(e) => setIdBatch(e.target.value)}
                  className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm bg-white"
                >
                  <option value="">Kiriman paling lama (FIFO)</option>
                  {batchesAktif.map((b) => (
                    <option key={b.id_batch} value={b.id_batch}>
                      Masuk {b.tanggal_masuk} · sisa {b.sisa} {produk?.satuan_dasar}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </>
        )}

        <div>
          <label className="text-sm font-medium block mb-1">Catatan</label>
          <textarea
            name="catatan"
            rows={2}
            placeholder="Misal: 2 sak semen bagian bawah mengeras kena lembap"
            className="w-full p-3 rounded-xl border border-stone-300 text-sm"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 rounded-xl bg-[#C2410C] text-white font-semibold cursor-pointer"
        >
          {loading ? "Menyimpan..." : "Simpan Penyesuaian Stok"}
        </button>
      </form>
    </main>
  );
}