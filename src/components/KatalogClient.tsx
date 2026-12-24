"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShoppingBag, Plus, Package, MessageCircle } from "lucide-react";
import { formatRupiah, keFormatWaMe } from "@/lib/format";
import { bacaKeranjang, ItemKeranjang, tambahKeKeranjang } from "@/lib/keranjang";

export interface ProdukPublik {
  id_produk: string;
  nama_produk: string;
  kategori: string;
  satuan_dasar: string;
  foto_url: string | null;
  satuan_produk: Array<{
    id_satuan: string;
    nama_satuan: string;
    isi_satuan_dasar: number;
    harga_jual: number;
  }>;
}

interface Props {
  produk: ProdukPublik[];
  noWaToko: string;
  kategoriAwal?: string;
  queryAwal?: string;
  modeBeranda?: boolean;
}

export default function KatalogClient({
  produk,
  noWaToko,
  kategoriAwal = "Semua",
  queryAwal = "",
  modeBeranda = false,
}: Props) {
  const router = useRouter();
  const [cari, setCari] = useState(queryAwal);
  const [kategori, setKategori] = useState(kategoriAwal);
  const [keranjang, setKeranjang] = useState<ItemKeranjang[]>([]);

  useEffect(() => {
    const sync = () => setKeranjang(bacaKeranjang());
    sync();
    window.addEventListener("keranjang-berubah", sync);
    return () => window.removeEventListener("keranjang-berubah", sync);
  }, []);

  const daftarKategori = useMemo(() => {
    const unik = Array.from(new Set(produk.map((p) => p.kategori)));
    return ["Semua", ...unik];
  }, [produk]);

  const tersaring = useMemo(() => {
    return produk.filter((p) => {
      const cocokKat = kategori === "Semua" || p.kategori === kategori;
      const cocokCari =
        !cari.trim() ||
        p.nama_produk.toLowerCase().includes(cari.trim().toLowerCase()) ||
        p.kategori.toLowerCase().includes(cari.trim().toLowerCase());
      return cocokKat && cocokCari;
    });
  }, [produk, kategori, cari]);

  const totalItem = keranjang.reduce((acc, i) => acc + i.jumlah, 0);
  const totalHarga = keranjang.reduce((acc, i) => acc + i.harga_jual * i.jumlah, 0);

  const jumlahDiKeranjang = (idProduk: string) =>
    keranjang.filter((x) => x.id_produk === idProduk).reduce((acc, i) => acc + i.jumlah, 0);

  const tambahCepat = (p: ProdukPublik) => {
    const satuanUtama =
      p.satuan_produk.find((s) => Number(s.isi_satuan_dasar) === 1) || p.satuan_produk[0];
    if (!satuanUtama) return;
    tambahKeKeranjang({
      id_produk: p.id_produk,
      nama_produk: p.nama_produk,
      id_satuan: satuanUtama.id_satuan,
      nama_satuan: satuanUtama.nama_satuan,
      isi_satuan_dasar: Number(satuanUtama.isi_satuan_dasar),
      harga_jual: Number(satuanUtama.harga_jual),
      jumlah: 1,
      catatan: "",
      foto_url: p.foto_url,
    });
  };

  const linkTanyaWa = `https://wa.me/${keFormatWaMe(noWaToko)}?text=${encodeURIComponent(
    `Halo, saya mau menanyakan barang "${cari || "bahan bangunan"}" di toko.`
  )}`;

  return (
    <div className="space-y-4">
      {/* Kolom cari */}
      <div className="flex gap-2">
        <div className="flex-1 flex items-center gap-2 bg-white border border-stone-300 rounded-xl px-3 h-12">
          <Search className="w-4 h-4 text-stone-400 shrink-0" />
          <input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari semen, paku, besi, cat..."
            className="w-full text-sm bg-transparent focus:outline-none"
          />
        </div>
        {modeBeranda && (
          <button
            type="button"
            onClick={() =>
              router.push(
                `/barang?kategori=${encodeURIComponent(kategori)}&q=${encodeURIComponent(cari)}`
              )
            }
            className="px-3.5 h-12 rounded-xl border border-stone-300 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 shrink-0 cursor-pointer"
          >
            Semua
          </button>
        )}
      </div>

      {/* Filter kategori */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {daftarKategori.map((kat) => (
          <button
            key={kat}
            type="button"
            onClick={() => setKategori(kat)}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
              kategori === kat
                ? "bg-[#C2410C] text-white border-[#C2410C]"
                : "bg-white text-stone-700 border-stone-300 hover:bg-stone-50"
            }`}
          >
            {kat}
          </button>
        ))}
      </div>

      {/* Grid 2 kolom produk (TANPA menampilkan jumlah stok) */}
      {tersaring.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-medium text-stone-700">Barang tidak ditemukan.</p>
          <a
            href={linkTanyaWa}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-[#16A34A] text-white text-sm font-semibold"
          >
            <MessageCircle className="w-4 h-4" /> Tanya lewat WhatsApp
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {tersaring.map((p) => {
            const satuanDasar =
              p.satuan_produk.find((s) => Number(s.isi_satuan_dasar) === 1) || p.satuan_produk[0];
            const jmlKeranjang = jumlahDiKeranjang(p.id_produk);

            return (
              <div
                key={p.id_produk}
                className="bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col"
              >
                <Link href={`/barang/${p.id_produk}`} className="block relative">
                  <div className="aspect-square bg-stone-100 flex items-center justify-center overflow-hidden">
                    {p.foto_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.foto_url}
                        alt={p.nama_produk}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="w-10 h-10 text-stone-400" />
                    )}
                  </div>
                  {jmlKeranjang > 0 && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#C2410C] text-white text-[11px] font-bold">
                      {jmlKeranjang}×
                    </span>
                  )}
                </Link>

                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <Link href={`/barang/${p.id_produk}`}>
                    <p className="text-[11px] text-stone-500">{p.kategori}</p>
                    <h3 className="text-sm font-semibold text-[#1C1917] leading-snug line-clamp-2">
                      {p.nama_produk}
                    </h3>
                    {satuanDasar && (
                      <p className="text-sm font-bold text-[#C2410C] angka-uang mt-1">
                        {formatRupiah(Number(satuanDasar.harga_jual))}
                        <span className="text-xs font-normal text-stone-500">
                          /{satuanDasar.nama_satuan}
                        </span>
                      </p>
                    )}
                  </Link>

                  <button
                    type="button"
                    onClick={() => tambahCepat(p)}
                    className="w-full h-10 rounded-xl bg-stone-900 hover:bg-[#C2410C] text-white text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bilah bawah keranjang */}
      {totalItem > 0 && (
        <div className="fixed bottom-4 inset-x-4 max-w-xl mx-auto z-30">
          <Link
            href="/keranjang"
            className="flex items-center justify-between h-14 px-4 rounded-2xl bg-[#C2410C] text-white shadow-lg"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5" />
              <span className="text-sm font-semibold">{totalItem} item di keranjang</span>
            </div>
            <span className="text-sm font-bold angka-uang">{formatRupiah(totalHarga)} →</span>
          </Link>
        </div>
      )}
    </div>
  );
}