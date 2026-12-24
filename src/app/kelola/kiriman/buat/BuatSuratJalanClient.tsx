"use client";

import { useState } from "react";
import { Truck } from "lucide-react";
import { buatSuratJalan } from "../action";

interface ItemSisa {
  id_detail: string;
  nama_produk: string;
  nama_satuan: string;
  isi_satuan: number;
  jumlah_beli: number;
  satuan_dasar: string;
  total_dasar: number;
  sudah_kirim: number;
  sisa: number;
}

interface Props {
  pesanan: {
    id_pesanan: string;
    kode: string;
    nama_pelanggan: string;
    proyek: string;
    cara_ambil: string;
    alamat_kirim: string;
  };
  items: ItemSisa[];
}

export default function BuatSuratJalanClient({ pesanan, items }: Props) {
  const [tanggalKirim, setTanggalKirim] = useState(new Date().toISOString().slice(0, 10));
  const [sopir, setSopir] = useState("");
  const [alamat, setAlamat] = useState(pesanan.alamat_kirim);
  const [jumlahMap, setJumlahMap] = useState<Record<string, string>>(() => {
    const awal: Record<string, string> = {};
    items.forEach((i) => {
      awal[i.id_detail] = String(i.sisa);
    });
    return awal;
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isiSemua = () => {
    const baru: Record<string, string> = {};
    items.forEach((i) => {
      baru[i.id_detail] = String(i.sisa);
    });
    setJumlahMap(baru);
  };

  const kosongkanSemua = () => {
    const baru: Record<string, string> = {};
    items.forEach((i) => {
      baru[i.id_detail] = "0";
    });
    setJumlahMap(baru);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const payloadItems = items.map((i) => ({
      id_detail: i.id_detail,
      jumlah_dikirim: parseFloat(jumlahMap[i.id_detail] || "0") || 0,
    }));

    const res = await buatSuratJalan({
      idPesanan: pesanan.id_pesanan,
      tanggalKirim,
      sopir,
      alamat,
      items: payloadItems,
    });
    if (res?.error) {
      setError(res.error);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Info pesanan */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
        <div>
          <p className="font-mono text-xs text-stone-500">
            {pesanan.kode} · <span className="capitalize">{pesanan.cara_ambil}</span>
          </p>
          <p className="text-base font-bold text-[#1C1917]">
            {pesanan.nama_pelanggan}
            {pesanan.proyek ? ` (${pesanan.proyek})` : ""}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-stone-700 block mb-1">
              Tanggal kirim *
            </label>
            <input
              type="date"
              required
              value={tanggalKirim}
              onChange={(e) => setTanggalKirim(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-stone-700 block mb-1">
              Nama sopir / pengantar
            </label>
            <input
              type="text"
              value={sopir}
              onChange={(e) => setSopir(e.target.value)}
              placeholder="Misal: Mas Andi"
              className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-stone-700 block mb-1">
            Alamat tujuan kirim
          </label>
          <textarea
            rows={2}
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            placeholder="Isi alamat lengkap lokasi proyek / pembeli"
            className="w-full p-3 rounded-xl border border-stone-300 text-sm"
          />
        </div>
      </section>

      {/* Input jumlah dikirim per barang (dalam satuan dasar) */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#1C1917]">Barang yang Dikirim</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={isiSemua}
              className="text-xs font-semibold text-[#C2410C] underline cursor-pointer"
            >
              Isi semua sisa
            </button>
            <button
              type="button"
              onClick={kosongkanSemua}
              className="text-xs text-stone-500 underline cursor-pointer"
            >
              Kosongkan
            </button>
          </div>
        </div>

        <div className="divide-y divide-stone-100">
          {items.map((item) => (
            <div key={item.id_detail} className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1C1917]">{item.nama_produk}</p>
                <p className="text-xs text-stone-500">
                  Total beli: {item.total_dasar} {item.satuan_dasar}
                  {item.isi_satuan > 1
                    ? ` (${item.jumlah_beli} ${item.nama_satuan})`
                    : ""}{" "}
                  · Sudah kirim: {item.sudah_kirim}
                </p>
                <p className="text-xs font-semibold text-[#C2410C]">
                  Sisa belum kirim: {item.sisa} {item.satuan_dasar}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  type="number"
                  min="0"
                  max={item.sisa}
                  step="any"
                  disabled={item.sisa <= 0}
                  value={jumlahMap[item.id_detail] ?? "0"}
                  onChange={(e) =>
                    setJumlahMap((prev) => ({ ...prev, [item.id_detail]: e.target.value }))
                  }
                  className="w-20 h-11 px-2 text-center font-bold border border-stone-300 rounded-xl text-sm angka-uang disabled:bg-stone-100"
                />
                <span className="text-xs text-stone-600 w-10 truncate">{item.satuan_dasar}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
      >
        <Truck className="w-4 h-4" />
        {loading ? "Membuat Surat Jalan..." : "Buat Surat Jalan"}
      </button>
    </form>
  );
}