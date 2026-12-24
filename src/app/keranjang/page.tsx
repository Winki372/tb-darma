"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Minus, Plus, Trash2, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/format";
import { hitungJarakKm, hitungOngkir } from "@/lib/haversine";
import {
  bacaKeranjang,
  ItemKeranjang,
  kosongkanKeranjang,
  simpanKeranjang,
} from "@/lib/keranjang";
import PetaKirim, { type LokasiPeta } from "@/components/PetaKirim";
import { buatPesananWeb } from "./actions";

export default function HalamanKeranjang() {
  const router = useRouter();
  const [items, setItems] = useState<ItemKeranjang[]>(() =>
    typeof window === "undefined" ? [] : bacaKeranjang()
  );
  const [tokoCoord, setTokoCoord] = useState({ lat: -7.5666, lng: 110.8167 });

  const [nama, setNama] = useState("");
  const [noWa, setNoWa] = useState("");
  const [waPenerima, setWaPenerima] = useState("");
  const [caraAmbil, setCaraAmbil] = useState<"ambil" | "diantar" | "titip">("diantar");
  const [metodeBayar, setMetodeBayar] = useState<"tunai" | "transfer">("tunai");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [alamatKirim, setAlamatKirim] = useState("");
  const [patokan, setPatokan] = useState("");
  const [catatanPesanan, setCatatanPesanan] = useState("");

  const [error, setError] = useState("");
  const [perluKonfirmasiHarga, setPerluKonfirmasiHarga] = useState(false);
  const [sedangKirim, setSedangKirim] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("profil_toko")
      .select("lat, lng")
      .single()
      .then(({ data }) => {
        if (data) setTokoCoord({ lat: data.lat, lng: data.lng });
      });
  }, []);

  const ubahJumlah = (idx: number, baru: number) => {
    const salinan = [...items];
    if (baru <= 0) salinan.splice(idx, 1);
    else salinan[idx].jumlah = baru;
    setItems(salinan);
    simpanKeranjang(salinan);
  };

  const totalBarang = items.reduce((acc, i) => acc + i.harga_jual * i.jumlah, 0);
  const jarakKm =
    caraAmbil === "ambil" || lat === null || lng === null
      ? 0
      : hitungJarakKm(tokoCoord.lat, tokoCoord.lng, lat, lng);
  const ongkir =
    caraAmbil === "ambil"
      ? 0
      : lat !== null && lng !== null
        ? hitungOngkir(jarakKm, caraAmbil)
        : 0;
  const totalBayar = totalBarang + ongkir;

  const kirimPesanan = async () => {
    setError("");
    setSedangKirim(true);
    const res = await buatPesananWeb({
      nama,
      noWa,
      waPenerima,
      caraAmbil,
      metodeBayar,
      alamatKirim,
      patokan,
      lat,
      lng,
      catatanPesanan,
      konfirmasiHargaBaru: perluKonfirmasiHarga,
      items: items.map((i) => ({
        id_produk: i.id_produk,
        id_satuan: i.id_satuan,
        jumlah: i.jumlah,
        harga_client: i.harga_jual,
        catatan: i.catatan,
      })),
    });
    setSedangKirim(false);

    if (res.hargaBerubah && res.hargaTerbaruMap) {
      const diperbarui = items.map((i) => ({
        ...i,
        harga_jual: res.hargaTerbaruMap![i.id_satuan] ?? i.harga_jual,
      }));
      setItems(diperbarui);
      simpanKeranjang(diperbarui);
      setPerluKonfirmasiHarga(true);
      setError(res.error || "Harga diperbarui.");
      return;
    }

    if (res.error) {
      setError(res.error);
      return;
    }

    if (res.sukses) {
      kosongkanKeranjang();
      window.sessionStorage.setItem(
        "tb_darma_pesanan_terakhir",
        JSON.stringify({
          kode: res.kode,
          totalBarang: res.totalBarang,
          ongkir: res.ongkir,
          totalBayar: res.totalBayar,
          waUrl: res.waUrl,
        })
      );
      window.open(res.waUrl, "_blank");
      router.push(`/keranjang/selesai?kode=${encodeURIComponent(res.kode!)}`);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAFAF9] pb-12">
      <div className="max-w-xl mx-auto px-4 py-4 space-y-4">
        <div className="flex items-center gap-2">
          <Link
            href="/barang"
            className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold text-[#1C1917]">Keranjang</h1>
        </div>

        {items.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-6 text-center space-y-3">
            <p className="text-sm text-stone-600">Keranjang belanja masih kosong.</p>
            <Link
              href="/barang"
              className="inline-flex items-center justify-center h-11 px-5 rounded-xl bg-[#C2410C] text-white text-sm font-semibold"
            >
              Lihat Katalog Barang
            </Link>
          </div>
        ) : (
          <>
            {/* Daftar item */}
            <section className="bg-white border border-stone-200 rounded-2xl divide-y divide-stone-100">
              {items.map((item, idx) => (
                <div
                  key={`${item.id_satuan}-${idx}`}
                  className="p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1C1917]">
                      {item.nama_produk}
                    </p>
                    <p className="text-xs text-stone-500 angka-uang">
                      {formatRupiah(item.harga_jual)} / {item.nama_satuan}
                    </p>
                    {item.catatan && (
                      <p className="text-xs text-stone-600 mt-1 italic">
                        Catatan: {item.catatan}
                      </p>
                    )}
                    <p className="text-sm font-bold text-[#C2410C] angka-uang mt-1">
                      {formatRupiah(item.harga_jual * item.jumlah)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => ubahJumlah(idx, item.jumlah - 1)}
                      className="w-8 h-8 rounded-lg border border-stone-300 flex items-center justify-center cursor-pointer"
                    >
                      {item.jumlah <= 1 ? (
                        <Trash2 className="w-3.5 h-3.5 text-red-600" />
                      ) : (
                        <Minus className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <span className="w-8 text-center text-sm font-bold angka-uang">
                      {item.jumlah}
                    </span>
                    <button
                      type="button"
                      onClick={() => ubahJumlah(idx, item.jumlah + 1)}
                      className="w-8 h-8 rounded-lg border border-stone-300 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </section>

            {/* Data pembeli */}
            <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
              <h2 className="text-sm font-bold text-[#1C1917]">Data Pembeli</h2>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama lengkap *"
                className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm"
              />
              <input
                type="tel"
                value={noWa}
                onChange={(e) => setNoWa(e.target.value)}
                placeholder="Nomor WhatsApp (mis. 081234567890) *"
                className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm"
              />
              <input
                type="tel"
                value={waPenerima}
                onChange={(e) => setWaPenerima(e.target.value)}
                placeholder="Nomor WA penerima di lokasi (opsional, bila berbeda)"
                className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm"
              />
            </section>

            {/* Pengiriman & Peta */}
            <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
              <h2 className="text-sm font-bold text-[#1C1917]">
                Pengiriman & Pembayaran
              </h2>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "ambil", label: "Ambil di toko" },
                  { id: "diantar", label: "Diantar" },
                  { id: "titip", label: "Titip (bertahap)" },
                ].map((opsi) => (
                  <button
                    key={opsi.id}
                    type="button"
                    onClick={() =>
                      setCaraAmbil(opsi.id as "ambil" | "diantar" | "titip")
                    }
                    className={`py-2.5 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      caraAmbil === opsi.id
                        ? "border-[#C2410C] bg-orange-50 text-[#C2410C]"
                        : "border-stone-200 text-stone-700"
                    }`}
                  >
                    {opsi.label}
                  </button>
                ))}
              </div>

              {caraAmbil !== "ambil" && (
                <div className="space-y-3 pt-1">
                  <PetaKirim
                    lat={lat ?? undefined}
                    lng={lng ?? undefined}
                    onPilih={(lokasi: LokasiPeta) => {
                      setLat(lokasi.lat);
                      setLng(lokasi.lng);
                      if (lokasi.alamat) setAlamatKirim(lokasi.alamat);
                    }}
                  />
                  <textarea
                    rows={2}
                    value={alamatKirim}
                    onChange={(e) => setAlamatKirim(e.target.value)}
                    placeholder="Alamat lengkap kirim *"
                    className="w-full p-3 rounded-xl border border-stone-300 text-sm"
                  />
                  <input
                    type="text"
                    value={patokan}
                    onChange={(e) => setPatokan(e.target.value)}
                    placeholder="Patokan (mis. pagar hijau depan musala)"
                    className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                {[
                  { id: "tunai", label: "Tunai" },
                  { id: "transfer", label: "Transfer" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setMetodeBayar(m.id as "tunai" | "transfer")
                    }
                    className={`py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                      metodeBayar === m.id
                        ? "border-[#C2410C] bg-orange-50 text-[#C2410C]"
                        : "border-stone-200 text-stone-700"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-stone-500">
                Bon khusus pelanggan langganan dan dikonfirmasi toko lewat WhatsApp.
              </p>

              <input
                type="text"
                value={catatanPesanan}
                onChange={(e) => setCatatanPesanan(e.target.value)}
                placeholder="Catatan pesanan (mis. kirim sebelum jam 14.00)"
                className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm"
              />
            </section>

            {/* Ringkasan & Tombol WhatsApp */}
            <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-stone-600">Total barang</span>
                <span className="font-semibold angka-uang">
                  {formatRupiah(totalBarang)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600">
                  Ongkos kirim{" "}
                  {caraAmbil !== "ambil" && lat !== null
                    ? `(±${String(jarakKm).replace(".", ",")} km)`
                    : ""}
                </span>
                <span className="font-semibold angka-uang">
                  {formatRupiah(ongkir)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-200 text-base font-bold">
                <span>Total Bayar</span>
                <span className="text-[#C2410C] angka-uang">
                  {formatRupiah(totalBayar)}
                </span>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={sedangKirim}
                onClick={kirimPesanan}
                className="w-full h-12 rounded-xl bg-[#16A34A] hover:bg-green-700 disabled:opacity-60 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle className="w-5 h-5" />
                {sedangKirim ? "Menyimpan pesanan..." : "Pesan lewat WhatsApp"}
              </button>
            </section>
          </>
        )}
      </div>
    </main>
  );
}