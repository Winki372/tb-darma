"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { catatBarangMasuk } from "../actions";

interface ProdukOpsi {
  id_produk: string;
  nama_produk: string;
  satuan_dasar: string;
  satuan_produk: Array<{ id_satuan: string; nama_satuan: string; isi_satuan_dasar: number }>;
}

export default function HalamanCatatBarangMasuk() {
  const sp = useSearchParams();
  const [produkList, setProdukList] = useState<ProdukOpsi[]>([]);
  const [pemasokSaran, setPemasokSaran] = useState<string[]>([]);

  const [idProduk, setIdProduk] = useState(sp.get("produk") || "");
  const [namaSatuan, setNamaSatuan] = useState("");
  const [isiPerSatuan, setIsiPerSatuan] = useState("1");
  const [jumlahBeli, setJumlahBeli] = useState("");
  const [hargaBeli, setHargaBeli] = useState("");
  const [tanggalMasuk, setTanggalMasuk] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState("");
  const [sedangSimpan, setSedangSimpan] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("produk")
      .select("id_produk, nama_produk, satuan_dasar, satuan_produk(id_satuan, nama_satuan, isi_satuan_dasar)")
      .eq("aktif", true)
      .order("nama_produk")
      .then(({ data }) => {
        const list = (data as ProdukOpsi[]) || [];
        setProdukList(list);
        const awal = list.find((p) => p.id_produk === sp.get("produk")) || list[0];
        if (awal) {
          setIdProduk(awal.id_produk);
          setNamaSatuan(awal.satuan_dasar);
          setIsiPerSatuan("1");
        }
      });

    supabase
      .from("batch_stok")
      .select("pemasok")
      .neq("pemasok", "")
      .then(({ data }) => {
        const unik = Array.from(new Set((data || []).map((x) => x.pemasok)));
        setPemasokSaran(unik);
      });
  }, [sp]);

  const produkAktif = produkList.find((p) => p.id_produk === idProduk);
  const pertambahanDasar = (parseFloat(jumlahBeli) || 0) * (parseFloat(isiPerSatuan) || 0);

  const gantiSatuan = (satuanNama: string) => {
    setNamaSatuan(satuanNama);
    const s = produkAktif?.satuan_produk.find((x) => x.nama_satuan === satuanNama);
    setIsiPerSatuan(String(s ? Number(s.isi_satuan_dasar) : 1));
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
        <h1 className="text-lg font-bold text-[#1C1917]">Catat Barang Masuk</h1>
      </div>

      <form
        action={async (fd) => {
          setSedangSimpan(true);
          setError("");
          const res = await catatBarangMasuk(fd);
          if (res?.error) {
            setError(res.error);
            setSedangSimpan(false);
          }
        }}
        className="bg-white border border-stone-200 rounded-2xl p-4 space-y-4"
      >
        <div>
          <label className="text-sm font-medium block mb-1">Barang *</label>
          <select
            name="id_produk"
            value={idProduk}
            onChange={(e) => {
              const p = produkList.find((x) => x.id_produk === e.target.value);
              setIdProduk(e.target.value);
              setNamaSatuan(p?.satuan_dasar || "");
              setIsiPerSatuan("1");
            }}
            className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm bg-white"
          >
            {produkList.map((p) => (
              <option key={p.id_produk} value={p.id_produk}>
                {p.nama_produk}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">Nama pemasok</label>
          <input
            name="pemasok"
            list="daftar-pemasok"
            placeholder="Misal: PT Semen Nusantara"
            className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm"
          />
          <datalist id="daftar-pemasok">
            {pemasokSaran.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium block mb-1">Satuan beli</label>
            <select
              value={namaSatuan}
              onChange={(e) => gantiSatuan(e.target.value)}
              className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm bg-white"
            >
              {(produkAktif?.satuan_produk || []).map((s) => (
                <option key={s.id_satuan} value={s.nama_satuan}>
                  {s.nama_satuan}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">
              Isi per {namaSatuan || "satuan"} ({produkAktif?.satuan_dasar})
            </label>
            <input
              name="isi_per_satuan"
              type="number"
              min="0.1"
              step="any"
              value={isiPerSatuan}
              onChange={(e) => setIsiPerSatuan(e.target.value)}
              className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm angka-uang"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium block mb-1">Jumlah beli *</label>
            <input
              name="jumlah_beli"
              type="number"
              min="0.1"
              step="any"
              required
              value={jumlahBeli}
              onChange={(e) => setJumlahBeli(e.target.value)}
              className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm angka-uang"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">
              Harga beli / {produkAktif?.satuan_dasar || "dasar"} *
            </label>
            <input
              name="harga_beli"
              type="number"
              min="0"
              required
              value={hargaBeli}
              onChange={(e) => setHargaBeli(e.target.value)}
              className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm angka-uang"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-1">Tanggal masuk *</label>
          <input
            name="tanggal_masuk"
            type="date"
            max={new Date().toISOString().slice(0, 10)}
            value={tanggalMasuk}
            onChange={(e) => setTanggalMasuk(e.target.value)}
            required
            className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm"
          />
        </div>

        <div className="p-3 rounded-xl bg-stone-50 text-sm flex justify-between">
          <span className="text-stone-600">Pertambahan stok dasar</span>
          <strong className="text-[#C2410C] angka-uang">
            +{pertambahanDasar} {produkAktif?.satuan_dasar}
          </strong>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={sedangSimpan}
          className="w-full h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white font-semibold cursor-pointer"
        >
          {sedangSimpan ? "Menyimpan..." : "Simpan Barang Masuk"}
        </button>
      </form>
    </main>
  );
}