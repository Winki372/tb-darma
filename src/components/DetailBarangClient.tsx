"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Package } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { tambahKeKeranjang } from "@/lib/keranjang";
import { ProdukPublik } from "./KatalogClient";

export default function DetailBarangClient({ produk }: { produk: ProdukPublik }) {
  const router = useRouter();
  const satuanTerurut = [...produk.satuan_produk].sort(
    (a, b) => Number(a.isi_satuan_dasar) - Number(b.isi_satuan_dasar)
  );
  const satuanDasar = satuanTerurut[0];

  const [idSatuan, setIdSatuan] = useState(satuanDasar?.id_satuan || "");
  const [jumlah, setJumlah] = useState("1");
  const [catatan, setCatatan] = useState("");
  const [error, setError] = useState("");

  const satuanDipilih =
    satuanTerurut.find((s) => s.id_satuan === idSatuan) || satuanDasar;
  const angkaJumlah = parseFloat(jumlah) || 0;
  const subtotal = satuanDipilih ? Number(satuanDipilih.harga_jual) * angkaJumlah : 0;

  const submit = () => {
    if (!satuanDipilih) return;
    if (angkaJumlah <= 0) {
      setError("Jumlah harus lebih dari 0.");
      return;
    }
    setError("");
    tambahKeKeranjang({
      id_produk: produk.id_produk,
      nama_produk: produk.nama_produk,
      id_satuan: satuanDipilih.id_satuan,
      nama_satuan: satuanDipilih.nama_satuan,
      isi_satuan_dasar: Number(satuanDipilih.isi_satuan_dasar),
      harga_jual: Number(satuanDipilih.harga_jual),
      jumlah: angkaJumlah,
      catatan: catatan.trim(),
      foto_url: produk.foto_url,
    });
    router.push("/keranjang");
  };

  return (
    <div className="space-y-4">
      <div className="aspect-4/3 max-h-64 w-full bg-stone-100 rounded-2xl overflow-hidden flex items-center justify-center border border-stone-200">
        {produk.foto_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={produk.foto_url}
            alt={produk.nama_produk}
            className="w-full h-full object-cover"
          />
        ) : (
          <Package className="w-16 h-16 text-stone-400" />
        )}
      </div>

      <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-4">
        <div>
          <p className="text-xs text-stone-500">{produk.kategori}</p>
          <h1 className="text-xl font-bold text-[#1C1917]">{produk.nama_produk}</h1>
        </div>

        {/* Pilihan satuan + info hemat */}
        <div className="space-y-2">
          <p className="text-sm font-semibold text-stone-800">Pilih satuan</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {satuanTerurut.map((s) => {
              const isi = Number(s.isi_satuan_dasar);
              const harga = Number(s.harga_jual);
              const hargaPerDasar = harga / isi;
              const hemat =
                isi > 1 && satuanDasar
                  ? Number(satuanDasar.harga_jual) * isi - harga
                  : 0;
              const aktif = s.id_satuan === satuanDipilih?.id_satuan;

              return (
                <button
                  key={s.id_satuan}
                  type="button"
                  onClick={() => setIdSatuan(s.id_satuan)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    aktif
                      ? "border-[#C2410C] bg-orange-50"
                      : "border-stone-200 bg-white hover:bg-stone-50"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#1C1917]">
                    {s.nama_satuan}
                    {isi > 1 && ` (${isi} ${produk.satuan_dasar})`}
                  </p>
                  <p className="text-sm font-bold text-[#C2410C] angka-uang">
                    {formatRupiah(harga)}
                  </p>
                  {isi > 1 && (
                    <p className="text-[11px] text-stone-600 mt-0.5 angka-uang">
                      ≈ {formatRupiah(hargaPerDasar)}/{produk.satuan_dasar}
                      {hemat > 0 && (
                        <span className="text-green-700 font-semibold">
                          {" "}
                          · Hemat {formatRupiah(hemat)}
                        </span>
                      )}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Jumlah */}
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-stone-800 block">Jumlah</label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setJumlah(String(Math.max(1, angkaJumlah - 1)))}
              className="w-12 h-12 rounded-xl border border-stone-300 flex items-center justify-center bg-white cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="number"
              min="0.1"
              step="any"
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              className="flex-1 h-12 text-center font-bold border border-stone-300 rounded-xl bg-white angka-uang"
            />
            <button
              type="button"
              onClick={() => setJumlah(String(angkaJumlah + 1))}
              className="w-12 h-12 rounded-xl border border-stone-300 flex items-center justify-center bg-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Catatan per barang */}
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-stone-800 block">
            Catatan barang (opsional)
          </label>
          <input
            type="text"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Misal: potong jadi 2 panjang 6 m, atau warna cat putih"
            className="w-full h-12 px-3 rounded-xl border border-stone-300 bg-white text-sm"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="pt-2 border-t border-stone-200 flex items-center justify-between">
          <span className="text-sm text-stone-600">Subtotal</span>
          <span className="text-lg font-bold text-[#1C1917] angka-uang">
            {formatRupiah(subtotal)}
          </span>
        </div>

        <button
          type="button"
          onClick={submit}
          className="w-full h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold cursor-pointer"
        >
          Masukkan Keranjang
        </button>
      </div>
    </div>
  );
}