"use client";

import { useMemo, useState } from "react";
import { Search, Plus, Minus, Trash2, UserPlus } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { simpanPenjualanToko, tambahPelangganCepat } from "./actions";

interface ProdukKasir {
  id_produk: string;
  nama_produk: string;
  kategori: string;
  satuan_dasar: string;
  stok_tersedia: number;
  satuan_produk: Array<{
    id_satuan: string;
    nama_satuan: string;
    isi_satuan_dasar: number;
    harga_jual: number;
  }>;
}

interface PelangganKasir {
  id_pelanggan: string;
  nama: string;
  tipe: string;
}

interface BarisKeranjang {
  id_produk: string;
  nama_produk: string;
  stok_tersedia: number;
  satuan_dasar: string;
  id_satuan: string;
  nama_satuan: string;
  isi_satuan: number;
  harga_satuan: number;
  jumlah: number;
  opsi_satuan: ProdukKasir["satuan_produk"];
}

export default function KasirClient({
  produkList,
  pelangganAwal,
}: {
  produkList: ProdukKasir[];
  pelangganAwal: PelangganKasir[];
}) {
  const [pelangganList, setPelangganList] = useState(pelangganAwal);
  const umum = pelangganList.find((p) => p.tipe === "umum") || pelangganList[0];

  const [cari, setCari] = useState("");
  const [idPelanggan, setIdPelanggan] = useState(umum?.id_pelanggan || "");
  const [proyek, setProyek] = useState("");
  const [keranjang, setKeranjang] = useState<BarisKeranjang[]>([]);
  const [metodeBayar, setMetodeBayar] = useState<"tunai" | "transfer" | "bon">("tunai");
  const [noRef, setNoRef] = useState("");
  const [jatuhTempo, setJatuhTempo] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [caraAmbil, setCaraAmbil] = useState<"ambil" | "diantar" | "titip">("ambil");
  const [ongkir, setOngkir] = useState("0");
  const [alamatKirim, setAlamatKirim] = useState("");

  // Form tambah pelanggan cepat (+ Baru)
  const [bukaPelBaru, setBukaPelBaru] = useState(false);
  const [namaBaru, setNamaBaru] = useState("");
  const [waBaru, setWaBaru] = useState("");
  const [tipeBaru, setTipeBaru] = useState("mandor");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const produkTersaring = useMemo(
    () =>
      produkList.filter(
        (p) =>
          !cari.trim() ||
          p.nama_produk.toLowerCase().includes(cari.trim().toLowerCase()) ||
          p.kategori.toLowerCase().includes(cari.trim().toLowerCase())
      ),
    [produkList, cari]
  );

  const pelDipilih = pelangganList.find((p) => p.id_pelanggan === idPelanggan);
  const peringatanUmum =
    pelDipilih?.tipe === "umum" && (metodeBayar === "bon" || caraAmbil === "titip");

  const tambahProduk = (p: ProdukKasir) => {
    const satuanUtama =
      p.satuan_produk.find((s) => Number(s.isi_satuan_dasar) === 1) || p.satuan_produk[0];
    if (!satuanUtama) return;

    setKeranjang((prev) => {
      const idx = prev.findIndex((x) => x.id_produk === p.id_produk);
      if (idx >= 0) {
        const salinan = [...prev];
        salinan[idx] = { ...salinan[idx], jumlah: salinan[idx].jumlah + 1 };
        return salinan;
      }
      return [
        ...prev,
        {
          id_produk: p.id_produk,
          nama_produk: p.nama_produk,
          stok_tersedia: p.stok_tersedia,
          satuan_dasar: p.satuan_dasar,
          id_satuan: satuanUtama.id_satuan,
          nama_satuan: satuanUtama.nama_satuan,
          isi_satuan: Number(satuanUtama.isi_satuan_dasar),
          harga_satuan: Number(satuanUtama.harga_jual),
          jumlah: 1,
          opsi_satuan: p.satuan_produk,
        },
      ];
    });
  };

  const totalBarang = keranjang.reduce((acc, i) => acc + i.jumlah * i.harga_satuan, 0);
  const ongkirAngka = caraAmbil === "diantar" ? Math.max(0, Number(ongkir) || 0) : 0;
  const totalAkhir = totalBarang + ongkirAngka;

  const simpanPelanggan = async () => {
    setError("");
    const res = await tambahPelangganCepat(namaBaru, waBaru, tipeBaru);
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.pelanggan) {
      setPelangganList((prev) => [...prev, res.pelanggan!]);
      setIdPelanggan(res.pelanggan.id_pelanggan);
      setBukaPelBaru(false);
      setNamaBaru("");
      setWaBaru("");
    }
  };

  const handleSimpan = async () => {
    setError("");
    if (peringatanUmum) {
      setError("Pilih pelanggan terdaftar dulu untuk transaksi Bon atau Titip.");
      return;
    }
    setLoading(true);
    try {
      const res = await simpanPenjualanToko({
        idPelanggan,
        proyek,
        metodeBayar,
        noReferensi: noRef,
        jatuhTempo,
        caraAmbil,
        ongkir: ongkirAngka,
        alamatKirim,
        items: keranjang.map((i) => ({
          id_produk: i.id_produk,
          id_satuan: i.id_satuan,
          nama_satuan: i.nama_satuan,
          isi_satuan: i.isi_satuan,
          harga_satuan: i.harga_satuan,
          jumlah: i.jumlah,
        })),
      });
      if (res?.error) {
        setError(res.error);
        setLoading(false);
      }
    } catch {
      setError("Belum tersimpan, coba lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Kolom kiri: Katalog kasir cepat */}
      <div className="lg:col-span-7 space-y-3">
        <div className="flex items-center gap-2 bg-white border border-stone-300 rounded-xl px-3 h-12">
          <Search className="w-4 h-4 text-stone-400" />
          <input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari barang untuk ditambahkan..."
            className="w-full text-sm focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {produkTersaring.map((p) => {
            const sUtama =
              p.satuan_produk.find((s) => Number(s.isi_satuan_dasar) === 1) || p.satuan_produk[0];
            return (
              <button
                key={p.id_produk}
                type="button"
                disabled={p.stok_tersedia <= 0}
                onClick={() => tambahProduk(p)}
                className="p-3 rounded-2xl bg-white border border-stone-200 hover:border-[#C2410C] disabled:opacity-50 text-left space-y-1 transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-[#1C1917] line-clamp-2">{p.nama_produk}</p>
                {sUtama && (
                  <p className="text-sm font-bold text-[#C2410C] angka-uang">
                    {formatRupiah(Number(sUtama.harga_jual))}
                  </p>
                )}
                <p className="text-[11px] text-stone-500">
                  Stok: {p.stok_tersedia} {p.satuan_dasar}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Kolom kanan: Struk & Pembayaran */}
      <div className="lg:col-span-5 space-y-3">
        {/* Pembeli & Proyek */}
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-stone-700">Pembeli</label>
            <button
              type="button"
              onClick={() => setBukaPelBaru((v) => !v)}
              className="text-xs font-semibold text-[#C2410C] inline-flex items-center gap-1 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" /> + Baru
            </button>
          </div>
          <select
            value={idPelanggan}
            onChange={(e) => setIdPelanggan(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white"
          >
            {pelangganList.map((p) => (
              <option key={p.id_pelanggan} value={p.id_pelanggan}>
                {p.nama} {p.tipe !== "umum" ? `(${p.tipe})` : ""}
              </option>
            ))}
          </select>

          {bukaPelBaru && (
            <div className="p-3 rounded-xl bg-stone-50 space-y-2 text-xs">
              <input
                value={namaBaru}
                onChange={(e) => setNamaBaru(e.target.value)}
                placeholder="Nama pelanggan baru *"
                className="w-full h-10 px-2.5 rounded-lg border border-stone-300 bg-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={waBaru}
                  onChange={(e) => setWaBaru(e.target.value)}
                  placeholder="No. WA (08...)"
                  className="h-10 px-2.5 rounded-lg border border-stone-300 bg-white"
                />
                <select
                  value={tipeBaru}
                  onChange={(e) => setTipeBaru(e.target.value)}
                  className="h-10 px-2 rounded-lg border border-stone-300 bg-white"
                >
                  <option value="mandor">Mandor</option>
                  <option value="tukang">Tukang</option>
                  <option value="perorangan">Perorangan</option>
                </select>
              </div>
              <button
                type="button"
                onClick={simpanPelanggan}
                className="w-full h-9 rounded-lg bg-stone-900 text-white font-semibold cursor-pointer"
              >
                Simpan Pelanggan
              </button>
            </div>
          )}

          <input
            value={proyek}
            onChange={(e) => setProyek(e.target.value)}
            placeholder="Nama proyek (opsional, mis. Rumah Pak RT)"
            className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm"
          />
        </div>

        {/* Daftar belanja */}
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
          <h2 className="text-sm font-bold text-[#1C1917]">Daftar Belanja ({keranjang.length})</h2>
          {keranjang.length === 0 ? (
            <p className="text-xs text-stone-500">Ketuk kartu barang di sebelah kiri untuk menambahkan.</p>
          ) : (
            <div className="divide-y divide-stone-100">
              {keranjang.map((item, idx) => (
                <div key={item.id_produk} className="py-2.5 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[#1C1917]">{item.nama_produk}</p>
                    <p className="font-bold text-[#C2410C] angka-uang">
                      {formatRupiah(item.jumlah * item.harga_satuan)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={item.id_satuan}
                      onChange={(e) => {
                        const s = item.opsi_satuan.find((x) => x.id_satuan === e.target.value);
                        if (!s) return;
                        setKeranjang((prev) =>
                          prev.map((x, i) =>
                            i === idx
                              ? {
                                  ...x,
                                  id_satuan: s.id_satuan,
                                  nama_satuan: s.nama_satuan,
                                  isi_satuan: Number(s.isi_satuan_dasar),
                                  harga_satuan: Number(s.harga_jual),
                                }
                              : x
                          )
                        );
                      }}
                      className="h-8 px-2 rounded-lg border border-stone-300 bg-white"
                    >
                      {item.opsi_satuan.map((s) => (
                        <option key={s.id_satuan} value={s.id_satuan}>
                          {s.nama_satuan}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setKeranjang((prev) =>
                            item.jumlah <= 1
                              ? prev.filter((_, i) => i !== idx)
                              : prev.map((x, i) => (i === idx ? { ...x, jumlah: x.jumlah - 1 } : x))
                          )
                        }
                        className="w-8 h-8 rounded-lg border border-stone-300 flex items-center justify-center cursor-pointer"
                      >
                        {item.jumlah <= 1 ? (
                          <Trash2 className="w-3.5 h-3.5 text-red-600" />
                        ) : (
                          <Minus className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <input
                        type="number"
                        min="0.1"
                        step="any"
                        value={item.jumlah}
                        onChange={(e) =>
                          setKeranjang((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, jumlah: parseFloat(e.target.value) || 0 } : x
                            )
                          )
                        }
                        className="w-14 h-8 text-center font-bold border border-stone-300 rounded-lg angka-uang"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setKeranjang((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, jumlah: x.jumlah + 1 } : x))
                          )
                        }
                        className="w-8 h-8 rounded-lg border border-stone-300 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pembayaran & Pengiriman */}
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 text-xs">
          <p className="font-bold text-stone-700">Pembayaran</p>
          <div className="grid grid-cols-3 gap-2">
            {(["tunai", "transfer", "bon"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetodeBayar(m)}
                className={`py-2.5 rounded-xl border font-semibold capitalize cursor-pointer ${
                  metodeBayar === m
                    ? "border-[#C2410C] bg-orange-50 text-[#C2410C]"
                    : "border-stone-200 text-stone-700"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {metodeBayar === "transfer" && (
            <input
              value={noRef}
              onChange={(e) => setNoRef(e.target.value)}
              placeholder="No. referensi transfer (opsional)"
              className="w-full h-10 px-3 rounded-xl border border-stone-300"
            />
          )}

          {metodeBayar === "bon" && (
            <div>
              <label className="block font-medium mb-1">Tanggal jatuh tempo *</label>
              <input
                type="date"
                value={jatuhTempo}
                onChange={(e) => setJatuhTempo(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-300"
              />
            </div>
          )}

          <p className="font-bold text-stone-700 pt-1">Cara Barang Keluar</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "ambil", label: "Dibawa" },
              { id: "diantar", label: "Diantar" },
              { id: "titip", label: "Dititip" },
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCaraAmbil(c.id as "ambil" | "diantar" | "titip")}
                className={`py-2.5 rounded-xl border font-semibold cursor-pointer ${
                  caraAmbil === c.id
                    ? "border-[#C2410C] bg-orange-50 text-[#C2410C]"
                    : "border-stone-200 text-stone-700"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {caraAmbil === "diantar" && (
            <div className="space-y-2">
              <input
                type="number"
                min="0"
                value={ongkir}
                onChange={(e) => setOngkir(e.target.value)}
                placeholder="Ongkos kirim (Rp)"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 angka-uang"
              />
              <input
                value={alamatKirim}
                onChange={(e) => setAlamatKirim(e.target.value)}
                placeholder="Alamat antar"
                className="w-full h-10 px-3 rounded-xl border border-stone-300"
              />
            </div>
          )}

          {peringatanUmum && (
            <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-300 text-orange-900 font-medium">
              Bon atau Titip wajib memilih pelanggan terdaftar (bukan Pembeli umum).
            </div>
          )}

          {error && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700">
              {error}
            </div>
          )}

          <div className="pt-2 border-t border-stone-200 flex items-center justify-between text-base font-bold">
            <span>Total</span>
            <span className="text-[#C2410C] angka-uang">{formatRupiah(totalAkhir)}</span>
          </div>

          <button
            type="button"
            disabled={loading || keranjang.length === 0 || peringatanUmum}
            onClick={handleSimpan}
            className="w-full h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            {loading ? "Menyimpan..." : "Simpan Penjualan"}
          </button>
        </div>
      </div>
    </div>
  );
}