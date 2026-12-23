"use client";

import { useState } from "react";
import { tambahSatuanBesar, ubahHargaSatuan, ubahInfoProduk, ubahTampilWeb } from "@/app/kelola/barang/actions";
import { formatRupiah } from "@/lib/format";

interface Props {
  produk: {
    id_produk: string;
    nama_produk: string;
    kategori: string;
    satuan_dasar: string;
    stok_minimum: number;
    batas_umur_hari: number | null;
    tampil_di_web: boolean;
  };
  satuan: Array<{
    id_satuan: string;
    nama_satuan: string;
    isi_satuan_dasar: number;
    harga_jual: number;
  }>;
}

export default function DetailBarangKelolaClient({ produk, satuan }: Props) {
  const [tampil, setTampil] = useState(produk.tampil_di_web);
  const [pesan, setPesan] = useState("");
  const [modeUbah, setModeUbah] = useState(false);

  const toggleWeb = async () => {
    const baru = !tampil;
    setTampil(baru);
    await ubahTampilWeb(produk.id_produk, baru);
  };

  return (
    <div className="space-y-4">
      {/* Sakelar katalog web & tombol ubah */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-[#1C1917]">Tampilkan di katalog website</p>
            <p className="text-xs text-stone-500">Barang tersembunyi tetap bisa dijual di kasir toko.</p>
          </div>
          <button
            type="button"
            onClick={toggleWeb}
            className={`w-12 h-7 rounded-full transition-colors p-1 cursor-pointer ${
              tampil ? "bg-[#C2410C]" : "bg-stone-300"
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                tampil ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setModeUbah((v) => !v)}
          className="text-xs font-semibold text-[#C2410C] underline cursor-pointer"
        >
          {modeUbah ? "Tutup form ubah" : "Ubah informasi barang"}
        </button>

        {modeUbah && (
          <form
            action={async (fd) => {
              const res = await ubahInfoProduk(fd);
              setPesan(res.error || "Perubahan barang tersimpan.");
              if (!res.error) setModeUbah(false);
            }}
            className="space-y-3 pt-2 border-t border-stone-200"
          >
            <input type="hidden" name="id_produk" value={produk.id_produk} />
            <input
              name="nama_produk"
              defaultValue={produk.nama_produk}
              className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                name="kategori"
                defaultValue={produk.kategori}
                placeholder="Kategori"
                className="h-11 px-3 rounded-xl border border-stone-300 text-sm"
              />
              <input
                name="stok_minimum"
                type="number"
                defaultValue={produk.stok_minimum}
                placeholder="Stok min"
                className="h-11 px-3 rounded-xl border border-stone-300 text-sm angka-uang"
              />
              <input
                name="batas_umur_hari"
                type="number"
                defaultValue={produk.batas_umur_hari ?? ""}
                placeholder="Umur (hari)"
                className="h-11 px-3 rounded-xl border border-stone-300 text-sm angka-uang"
              />
            </div>
            <button
              type="submit"
              className="h-11 px-4 rounded-xl bg-[#C2410C] text-white text-sm font-semibold cursor-pointer"
            >
              Simpan Perubahan
            </button>
          </form>
        )}
      </div>

      {/* Daftar satuan jual & tambah satuan besar */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#1C1917]">Satuan Jual & Harga</h2>
        <div className="divide-y divide-stone-100">
          {satuan.map((s) => (
            <div key={s.id_satuan} className="py-2.5 flex items-center justify-between gap-2 text-sm">
              <div>
                <p className="font-semibold">
                  {s.nama_satuan}{" "}
                  {Number(s.isi_satuan_dasar) > 1 &&
                    `(${s.isi_satuan_dasar} ${produk.satuan_dasar})`}
                </p>
                <p className="text-xs text-stone-500 angka-uang">
                  {formatRupiah(Number(s.harga_jual))}
                </p>
              </div>
              <form
                action={async (fd) => {
                  const h = Number(fd.get("harga_baru"));
                  const res = await ubahHargaSatuan(s.id_satuan, produk.id_produk, h);
                  setPesan(res.error || `Harga ${s.nama_satuan} diperbarui.`);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  name="harga_baru"
                  type="number"
                  defaultValue={Number(s.harga_jual)}
                  className="w-28 h-9 px-2 rounded-lg border border-stone-300 text-xs angka-uang"
                />
                <button
                  type="submit"
                  className="h-9 px-2.5 rounded-lg bg-stone-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Simpan
                </button>
              </form>
            </div>
          ))}
        </div>

        <form
          action={async (fd) => {
            const res = await tambahSatuanBesar(fd);
            setPesan(res.error || "Satuan besar berhasil ditambahkan.");
          }}
          className="pt-3 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-4 gap-2"
        >
          <input type="hidden" name="id_produk" value={produk.id_produk} />
          <input
            name="nama_satuan"
            required
            placeholder="Satuan (mis. palet / dus)"
            className="h-11 px-3 rounded-xl border border-stone-300 text-xs"
          />
          <input
            name="isi_satuan_dasar"
            type="number"
            min="0.1"
            step="any"
            required
            placeholder={`Isi (${produk.satuan_dasar})`}
            className="h-11 px-3 rounded-xl border border-stone-300 text-xs angka-uang"
          />
          <input
            name="harga_jual"
            type="number"
            min="0"
            required
            placeholder="Harga jual (Rp)"
            className="h-11 px-3 rounded-xl border border-stone-300 text-xs angka-uang"
          />
          <button
            type="submit"
            className="h-11 rounded-xl bg-stone-900 text-white text-xs font-semibold cursor-pointer"
          >
            + Tambah Satuan
          </button>
        </form>
        {pesan && <p className="text-xs text-[#C2410C] font-medium">{pesan}</p>}
      </div>
    </div>
  );
}