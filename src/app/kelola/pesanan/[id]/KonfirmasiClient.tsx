"use client";

import { useState } from "react";
import { MessageCircle, MapPin, ChevronDown, ChevronUp } from "lucide-react";
import { formatRupiah, keFormatWaMe } from "@/lib/format";
import { setujuiPesananWeb, tolakPesananWeb } from "../actions";

interface DetailItem {
  id_detail: string;
  id_produk: string;
  nama_produk: string;
  satuan_dasar: string;
  nama_satuan: string;
  isi_satuan: number;
  jumlah: number;
  harga_satuan: number;
  catatan: string;
  stok_gudang: number;
}

interface Props {
  pesanan: {
    id_pesanan: string;
    kode: string;
    status: string;
    cara_ambil: "ambil" | "diantar" | "titip";
    metode_bayar: "tunai" | "transfer" | "bon";
    alamat_kirim: string;
    patokan: string;
    lat: number | null;
    lng: number | null;
    jarak_km: number;
    ongkir: number;
    wa_penerima: string;
    catatan: string;
    nama_pembeli: string;
    wa_pembeli: string;
  };
  itemsAwal: DetailItem[];
}

export default function KonfirmasiClient({ pesanan, itemsAwal }: Props) {
  const [items, setItems] = useState(itemsAwal);
  const [caraAmbil, setCaraAmbil] = useState<"ambil" | "diantar" | "titip">(pesanan.cara_ambil);
  const [metodeBayar, setMetodeBayar] = useState<"tunai" | "transfer" | "bon">(pesanan.metode_bayar);
  const [ongkir, setOngkir] = useState(String(pesanan.ongkir));
  const [proyek, setProyek] = useState("");
  const [jatuhTempo, setJatuhTempo] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [sudahDibayar, setSudahDibayar] = useState(false);
  const [noReferensi, setNoReferensi] = useState("");

  const [bukaSesuaikan, setBukaSesuaikan] = useState(false);
  const [bukaTolak, setBukaTolak] = useState(false);
  const [alasanTolak, setAlasanTolak] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const totalBarang = items.reduce((acc, i) => acc + i.jumlah * i.harga_satuan, 0);
  const ongkirAngka = caraAmbil === "ambil" ? 0 : Math.max(0, Number(ongkir) || 0);
  const totalBayar = totalBarang + ongkirAngka;

  const waPenerimaSama =
    !pesanan.wa_penerima || pesanan.wa_penerima === pesanan.wa_pembeli;

  const handleSetuju = async () => {
    setError("");
    setLoading(true);
    const res = await setujuiPesananWeb({
      idPesanan: pesanan.id_pesanan,
      caraAmbil,
      metodeBayar,
      ongkir: ongkirAngka,
      proyek,
      jatuhTempo,
      sudahDibayar,
      noReferensi,
      items: items.map((i) => ({
        id_detail: i.id_detail,
        id_produk: i.id_produk,
        isi_satuan: i.isi_satuan,
        harga_satuan: i.harga_satuan,
        jumlah: i.jumlah,
      })),
    });
    if (res?.error) {
      setError(res.error);
      setLoading(false);
    }
  };

  const handleTolak = async () => {
    setError("");
    setLoading(true);
    const res = await tolakPesananWeb(pesanan.id_pesanan, alasanTolak);
    if (res?.error) {
      setError(res.error);
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Info pembeli & penerima */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2.5 text-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-bold text-[#1C1917]">{pesanan.nama_pembeli}</p>
            <p className="text-xs text-stone-500">WA Pemesan: {pesanan.wa_pembeli || "-"}</p>
          </div>
          {pesanan.wa_pembeli && (
            <a
              href={`https://wa.me/${keFormatWaMe(pesanan.wa_pembeli)}?text=${encodeURIComponent(
                `Halo ${pesanan.nama_pembeli}, pesanan ${pesanan.kode} di TB Darma sedang kami periksa.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-lg bg-[#16A34A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Chat WA Pembeli
            </a>
          )}
        </div>

        {/* Aturan WA Penerima sesuai B3 */}
        {waPenerimaSama ? (
          <p className="text-xs text-stone-500 pt-1 border-t border-stone-100">
            WA Penerima: Sama dengan nomor WA pemesan.
          </p>
        ) : (
          <div className="flex items-center justify-between pt-2 border-t border-stone-100">
            <p className="text-xs text-stone-700">WA Penerima: {pesanan.wa_penerima}</p>
            <a
              href={`https://wa.me/${keFormatWaMe(pesanan.wa_penerima)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-2.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Chat WA Penerima
            </a>
          </div>
        )}

        {pesanan.cara_ambil !== "ambil" && (
          <div className="pt-2 border-t border-stone-100 space-y-1 text-xs text-stone-700">
            <p>
              <strong>Alamat:</strong> {pesanan.alamat_kirim}
              {pesanan.patokan ? ` (Patokan: ${pesanan.patokan})` : ""}
            </p>
            <p>Jarak: ±{pesanan.jarak_km} km</p>
            {pesanan.lat !== null && pesanan.lng !== null && (
              <a
                href={`https://www.openstreetmap.org/?mlat=${pesanan.lat}&mlon=${pesanan.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#C2410C] font-semibold underline"
              >
                <MapPin className="w-3.5 h-3.5" /> Buka Lokasi di Peta
              </a>
            )}
          </div>
        )}

        {pesanan.catatan && (
          <p className="text-xs bg-stone-50 p-2.5 rounded-lg text-stone-700">
            <strong>Catatan pembeli:</strong> {pesanan.catatan}
          </p>
        )}
      </section>

      {/* Perbandingan barang vs stok gudang */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#1C1917]">Barang Dipesan vs Stok Gudang</h2>
        <div className="divide-y divide-stone-100">
          {items.map((item, idx) => {
            const butuhDasar = item.jumlah * item.isi_satuan;
            const kurang = Math.max(0, butuhDasar - item.stok_gudang);
            return (
              <div key={item.id_detail} className="py-2.5 text-sm space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#1C1917]">{item.nama_produk}</p>
                    <p className="text-xs text-stone-500 angka-uang">
                      {item.jumlah} {item.nama_satuan} × {formatRupiah(item.harga_satuan)}
                    </p>
                    {item.catatan && (
                      <p className="text-xs italic text-stone-600">Catatan: {item.catatan}</p>
                    )}
                  </div>
                  <p className="font-bold angka-uang">
                    {formatRupiah(item.jumlah * item.harga_satuan)}
                  </p>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-500">
                    Stok gudang: {item.stok_gudang} {item.satuan_dasar}
                  </span>
                  {kurang > 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 font-semibold">
                      Kurang {kurang} {item.satuan_dasar} (ambil dari rekanan/pemasok)
                    </span>
                  ) : (
                    <span className="text-green-700 font-semibold">Stok cukup</span>
                  )}
                </div>

                {bukaSesuaikan && (
                  <div className="pt-1 flex items-center gap-2">
                    <label className="text-xs text-stone-600">Ubah jumlah ({item.nama_satuan}):</label>
                    <input
                      type="number"
                      min="0.1"
                      step="any"
                      value={item.jumlah}
                      onChange={(e) => {
                        const salinan = [...items];
                        salinan[idx] = { ...salinan[idx], jumlah: parseFloat(e.target.value) || 0 };
                        setItems(salinan);
                      }}
                      className="w-24 h-9 px-2 rounded-lg border border-stone-300 text-xs angka-uang"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Panel opsional sesuaikan rincian / ongkir */}
        <button
          type="button"
          onClick={() => setBukaSesuaikan((v) => !v)}
          className="w-full py-2 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs font-semibold text-stone-700 flex items-center justify-between cursor-pointer"
        >
          <span>Sesuaikan rincian / ongkir / ubah ke bon</span>
          {bukaSesuaikan ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {bukaSesuaikan && (
          <div className="p-3 rounded-xl bg-stone-50 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium mb-1">Cara kirim</label>
                <select
                  value={caraAmbil}
                  onChange={(e) => setCaraAmbil(e.target.value as "ambil" | "diantar" | "titip")}
                  className="w-full h-10 px-2 rounded-lg border border-stone-300 bg-white"
                >
                  <option value="ambil">Ambil di toko</option>
                  <option value="diantar">Diantar</option>
                  <option value="titip">Titip (bertahap)</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Metode bayar</label>
                <select
                  value={metodeBayar}
                  onChange={(e) => setMetodeBayar(e.target.value as "tunai" | "transfer" | "bon")}
                  className="w-full h-10 px-2 rounded-lg border border-stone-300 bg-white"
                >
                  <option value="tunai">Tunai</option>
                  <option value="transfer">Transfer</option>
                  <option value="bon">Bon (setelah konfirmasi WA)</option>
                </select>
              </div>
            </div>

            {caraAmbil !== "ambil" && (
              <div>
                <label className="block font-medium mb-1">Ongkos kirim (Rp)</label>
                <input
                  type="number"
                  min="0"
                  value={ongkir}
                  onChange={(e) => setOngkir(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white angka-uang"
                />
              </div>
            )}

            {metodeBayar === "bon" && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium mb-1">Nama proyek</label>
                  <input
                    value={proyek}
                    onChange={(e) => setProyek(e.target.value)}
                    placeholder="Mis. Rumah Bu Sari"
                    className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Jatuh tempo *</label>
                  <input
                    type="date"
                    value={jatuhTempo}
                    onChange={(e) => setJatuhTempo(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Status pembayaran saat persetujuan (khusus tunai/transfer) */}
      {metodeBayar !== "bon" && (
        <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
          <h2 className="text-sm font-bold text-[#1C1917]">Status Pembayaran Saat Ini</h2>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSudahDibayar(false)}
              className={`py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                !sudahDibayar
                  ? "border-[#C2410C] bg-orange-50 text-[#C2410C]"
                  : "border-stone-200 text-stone-700"
              }`}
            >
              Belum dibayar
            </button>
            <button
              type="button"
              onClick={() => setSudahDibayar(true)}
              className={`py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                sudahDibayar
                  ? "border-[#16A34A] bg-green-50 text-green-800"
                  : "border-stone-200 text-stone-700"
              }`}
            >
              Sudah dibayar
            </button>
          </div>
          {sudahDibayar && metodeBayar === "transfer" && (
            <input
              type="text"
              value={noReferensi}
              onChange={(e) => setNoReferensi(e.target.value)}
              placeholder="Nomor referensi transfer (opsional)"
              className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm"
            />
          )}
        </section>
      )}

      {/* Ringkasan & Tombol Aksi */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-stone-600">Total barang</span>
          <span className="angka-uang">{formatRupiah(totalBarang)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-600">Ongkos kirim</span>
          <span className="angka-uang">{formatRupiah(ongkirAngka)}</span>
        </div>
        <div className="flex justify-between font-bold text-base pt-2 border-t border-stone-200">
          <span>Total Bayar</span>
          <span className="text-[#C2410C] angka-uang">{formatRupiah(totalBayar)}</span>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {pesanan.status === "menunggu" && (
          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={loading}
              onClick={handleSetuju}
              className="w-full h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white font-semibold cursor-pointer"
            >
              {loading ? "Memproses..." : "Setujui Pesanan"}
            </button>

            {!bukaTolak ? (
              <button
                type="button"
                onClick={() => setBukaTolak(true)}
                className="w-full h-11 rounded-xl border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-50 cursor-pointer"
              >
                Tolak dengan Alasan
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 space-y-2">
                <textarea
                  rows={2}
                  value={alasanTolak}
                  onChange={(e) => setAlasanTolak(e.target.value)}
                  placeholder="Tulis alasan penolakan (wajib)..."
                  className="w-full p-2.5 rounded-lg border border-red-200 bg-white text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBukaTolak(false)}
                    className="h-10 rounded-lg bg-white border border-stone-300 text-xs font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleTolak}
                    className="h-10 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Konfirmasi Tolak
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}