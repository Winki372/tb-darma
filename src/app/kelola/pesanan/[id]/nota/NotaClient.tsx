"use client";

import { useState } from "react";
import Link from "next/link";
import { Printer, Download, MessageCircle, Truck, Wallet, XCircle } from "lucide-react";
import { formatRupiah, keFormatWaMe } from "@/lib/format";
import { batalkanTransaksi, konfirmasiSudahDibayar } from "../../actions";

interface Props {
  ukuranStruk: 58 | 80;
  toko: { nama: string; alamat: string; noWa: string };
  pesanan: {
    id_pesanan: string;
    id_pelanggan: string;
    kode: string;
    tanggal: string;
    status: string;
    metode_bayar: string;
    cara_ambil: string;
    proyek: string;
    total: number;
    ongkir: number;
    sudah_dibayar: number;
    alasan_batal: string;
    nama_pembeli: string;
    wa_pembeli: string;
  };
  items: Array<{
    nama_produk: string;
    jumlah: number;
    nama_satuan: string;
    harga_satuan: number;
    kekurangan_stok: number;
    satuan_dasar: string;
  }>;
}

export default function NotaClient({ ukuranStruk, toko, pesanan, items }: Props) {
  const [metodeKonfirm, setMetodeKonfirm] = useState<"tunai" | "transfer">(
    pesanan.metode_bayar === "transfer" ? "transfer" : "tunai"
  );
  const [noRef, setNoRef] = useState("");
  const [bukaBatal, setBukaBatal] = useState(false);
  const [alasanBatal, setAlasanBatal] = useState("");
  const [pesan, setPesan] = useState("");
  const [loading, setLoading] = useState(false);

  const totalTagihan = pesanan.total + pesanan.ongkir;
  const sisaTagihan = Math.max(0, totalTagihan - pesanan.sudah_dibayar);

  let stempel = "LUNAS";
  let warnaStempel = "border-green-600 text-green-700";
  if (pesanan.status === "batal" || pesanan.status === "ditolak") {
    stempel = "BATAL";
    warnaStempel = "border-red-600 text-red-700";
  } else if (pesanan.metode_bayar === "bon" && sisaTagihan > 0) {
    stempel = "BON";
    warnaStempel = "border-orange-600 text-orange-700";
  } else if (sisaTagihan > 0) {
    stempel = "BELUM LUNAS";
    warnaStempel = "border-orange-600 text-orange-700";
  }

  const teksNotaWa = [
    `Nota ${toko.nama} (${pesanan.kode})`,
    `Tanggal: ${new Date(pesanan.tanggal).toLocaleString("id-ID")}`,
    `Pembeli: ${pesanan.nama_pembeli}${pesanan.proyek ? ` - ${pesanan.proyek}` : ""}`,
    "---",
    ...items.map(
      (i) =>
        `${i.nama_produk} (${i.jumlah} ${i.nama_satuan}) = ${formatRupiah(i.jumlah * i.harga_satuan)}`
    ),
    "---",
    ...(pesanan.ongkir > 0 ? [`Ongkir: ${formatRupiah(pesanan.ongkir)}`] : []),
    `TOTAL: ${formatRupiah(totalTagihan)}`,
    `Status: ${stempel}`,
  ].join("\n");

  const unduhGambarNota = () => {
    const lebar = ukuranStruk === 80 ? 480 : 350;
    const tinggi = 270 + items.length * 42;
    const canvas = document.createElement("canvas");
    canvas.width = lebar;
    canvas.height = tinggi;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, lebar, tinggi);
    ctx.fillStyle = "#1C1917";
    ctx.font = "bold 18px monospace";
    ctx.fillText(toko.nama, 20, 34);
    ctx.font = "12px monospace";
    ctx.fillText(toko.alamat.slice(0, 40), 20, 54);
    ctx.fillText(`Kode: ${pesanan.kode}`, 20, 82);
    ctx.fillText(`Pembeli: ${pesanan.nama_pembeli}`, 20, 100);
    ctx.fillText("--------------------------------", 20, 120);

    let y = 142;
    items.forEach((i) => {
      ctx.fillText(i.nama_produk.slice(0, 32), 20, y);
      y += 18;
      ctx.fillText(
        `${i.jumlah} ${i.nama_satuan} x ${formatRupiah(i.harga_satuan)} = ${formatRupiah(
          i.jumlah * i.harga_satuan
        )}`,
        20,
        y
      );
      y += 24;
    });

    ctx.fillText("--------------------------------", 20, y);
    y += 22;
    if (pesanan.ongkir > 0) {
      ctx.fillText(`Ongkir: ${formatRupiah(pesanan.ongkir)}`, 20, y);
      y += 20;
    }
    ctx.font = "bold 16px monospace";
    ctx.fillText(`TOTAL: ${formatRupiah(totalTagihan)}`, 20, y);
    y += 30;
    ctx.fillText(`[ ${stempel} ]`, 20, y);

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `nota-${pesanan.kode}-${ukuranStruk}mm.png`;
    a.click();
  };

  const adaKekurangan = items.some((i) => i.kekurangan_stok > 0);

  return (
    <div className="space-y-4">
      <style>{`
        @media print {
          @page { size: ${ukuranStruk}mm auto; margin: 2mm; }
          body { background: #fff !important; }
        }
      `}</style>

      {/* Kartu pratinjau struk (lebar otomatis mengikuti D7, TANPA toggle di B5) */}
      <div
        className={`mx-auto bg-white border border-stone-200 rounded-2xl p-4 font-mono text-xs text-[#1C1917] shadow-xs ${
          ukuranStruk === 80 ? "max-w-[340px]" : "max-w-[260px]"
        }`}
      >
        <div className="text-center border-b border-dashed border-stone-300 pb-2.5 space-y-0.5">
          <p className="text-sm font-bold">{toko.nama}</p>
          <p className="text-[11px] text-stone-600">{toko.alamat}</p>
          <p className="text-[11px] text-stone-600">WA: {toko.noWa}</p>
        </div>

        <div className="py-2.5 border-b border-dashed border-stone-300 space-y-0.5">
          <p>No: {pesanan.kode}</p>
          <p>Tgl: {new Date(pesanan.tanggal).toLocaleString("id-ID")}</p>
          <p>Pembeli: {pesanan.nama_pembeli}</p>
          {pesanan.proyek && <p>Proyek: {pesanan.proyek}</p>}
          <p className="capitalize">
            Kirim: {pesanan.cara_ambil} · Bayar: {pesanan.metode_bayar}
          </p>
        </div>

        <div className="py-2.5 border-b border-dashed border-stone-300 space-y-2">
          {items.map((i, idx) => (
            <div key={idx}>
              <p className="font-semibold">{i.nama_produk}</p>
              <div className="flex justify-between angka-uang">
                <span>
                  {i.jumlah} {i.nama_satuan} × {formatRupiah(i.harga_satuan)}
                </span>
                <span>{formatRupiah(i.jumlah * i.harga_satuan)}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2.5 space-y-1 angka-uang">
          {pesanan.ongkir > 0 && (
            <div className="flex justify-between">
              <span>Ongkir</span>
              <span>{formatRupiah(pesanan.ongkir)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold">
            <span>TOTAL</span>
            <span>{formatRupiah(totalTagihan)}</span>
          </div>
          {pesanan.sudah_dibayar > 0 && sisaTagihan > 0 && (
            <div className="flex justify-between text-[11px] text-stone-600">
              <span>Sudah dibayar</span>
              <span>{formatRupiah(pesanan.sudah_dibayar)}</span>
            </div>
          )}
        </div>

        {/* Stempel status di bawah baris TOTAL */}
        <div className="mt-3 text-center">
          <span className={`inline-block px-3 py-1 border-2 font-bold tracking-wider rounded ${warnaStempel}`}>
            {stempel}
          </span>
        </div>
        <p className="text-[10px] text-center text-stone-400 mt-2 print:hidden">
          Format struk: {ukuranStruk} mm (diatur di Profil Toko)
        </p>
      </div>

      {/* Ringkasan otomatis berubah (disembunyikan saat cetak) */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2 text-xs print:hidden">
        <p className="font-bold text-sm text-[#1C1917]">Yang Otomatis Diperbarui</p>
        <p className="text-stone-700">
          • Stok gudang diambil otomatis dengan urutan FIFO.
        </p>
        {adaKekurangan && (
          <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-900">
            <strong>Perlu dicatat di Barang Masuk (ambil dari rekanan):</strong>
            {items
              .filter((i) => i.kekurangan_stok > 0)
              .map((i, idx) => (
                <p key={idx}>
                  - {i.nama_produk}: kurang {i.kekurangan_stok} {i.satuan_dasar}
                </p>
              ))}
          </div>
        )}
        <p className="text-stone-700">
          • Kas:{" "}
          {pesanan.status === "batal"
            ? "Dibatalkan"
            : sisaTagihan === 0
              ? `Uang masuk tercatat ${formatRupiah(totalTagihan)}`
              : pesanan.metode_bayar === "bon"
                ? `Masuk daftar Bon (sisa ${formatRupiah(sisaTagihan)})`
                : "Menunggu pembayaran (belum masuk uang kas)"}
        </p>
      </section>

      {/* Konfirmasi pembayaran untuk nota tunai/transfer yang belum lunas */}
      {pesanan.status === "disetujui" && pesanan.metode_bayar !== "bon" && sisaTagihan > 0 && (
        <section className="bg-orange-50 border border-orange-200 rounded-2xl p-4 space-y-3 print:hidden">
          <p className="text-sm font-bold text-orange-900">Konfirmasi Pembayaran Masuk</p>
          <div className="grid grid-cols-2 gap-2">
            {(["tunai", "transfer"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetodeKonfirm(m)}
                className={`h-10 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                  metodeKonfirm === m
                    ? "border-[#C2410C] bg-white text-[#C2410C]"
                    : "border-orange-200 bg-orange-100/50 text-stone-700"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          {metodeKonfirm === "transfer" && (
            <input
              value={noRef}
              onChange={(e) => setNoRef(e.target.value)}
              placeholder="Nomor referensi transfer (opsional)"
              className="w-full h-11 px-3 rounded-xl border border-orange-200 bg-white text-sm"
            />
          )}
          <button
            type="button"
            disabled={loading}
            onClick={async () => {
              setLoading(true);
              const res = await konfirmasiSudahDibayar(pesanan.id_pesanan, metodeKonfirm, noRef);
              setLoading(false);
              setPesan(res.error || "Pembayaran berhasil dicatat.");
            }}
            className="w-full h-12 rounded-xl bg-[#C2410C] text-white font-semibold cursor-pointer"
          >
            {loading ? "Menyimpan..." : "Konfirmasi Sudah Dibayar"}
          </button>
        </section>
      )}

      {/* Aksi lanjut: surat jalan, bayar bon, WA, cetak, unduh */}
      <section className="space-y-2 print:hidden">
        {pesanan.status === "disetujui" && pesanan.cara_ambil !== "ambil" && (
          <Link
            href={`/kelola/kiriman/buat?pesanan=${pesanan.id_pesanan}`}
            className="w-full h-12 rounded-xl bg-[#C2410C] text-white font-semibold flex items-center justify-center gap-2"
          >
            <Truck className="w-4 h-4" /> Buat Surat Jalan
          </Link>
        )}

        {pesanan.status === "disetujui" && pesanan.metode_bayar === "bon" && sisaTagihan > 0 && (
          <Link
            href={`/kelola/bon/${pesanan.id_pelanggan}`}
            className="w-full h-12 rounded-xl bg-stone-900 text-white font-semibold flex items-center justify-center gap-2"
          >
            <Wallet className="w-4 h-4" /> Catat Pembayaran Bon
          </Link>
        )}

        <div className="grid grid-cols-3 gap-2">
          <a
            href={`https://wa.me/${pesanan.wa_pembeli ? keFormatWaMe(pesanan.wa_pembeli) : ""}?text=${encodeURIComponent(
              teksNotaWa
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="h-11 rounded-xl bg-[#16A34A] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" /> Kirim WA
          </a>
          <button
            type="button"
            onClick={unduhGambarNota}
            className="h-11 rounded-xl bg-white border border-stone-300 text-stone-800 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Unduh PNG
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-11 rounded-xl bg-white border border-stone-300 text-stone-800 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Cetak
          </button>
        </div>

        {/* Batalkan transaksi (tanpa hapus data) */}
        {["disetujui", "selesai"].includes(pesanan.status) && (
          <div className="pt-2">
            {!bukaBatal ? (
              <button
                type="button"
                onClick={() => setBukaBatal(true)}
                className="w-full h-11 rounded-xl border border-red-200 text-red-700 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-red-50 cursor-pointer"
              >
                <XCircle className="w-4 h-4" /> Batalkan Transaksi
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 space-y-2">
                <textarea
                  rows={2}
                  value={alasanBatal}
                  onChange={(e) => setAlasanBatal(e.target.value)}
                  placeholder="Tulis alasan pembatalan (wajib)..."
                  className="w-full p-2.5 rounded-lg border border-red-200 bg-white text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBukaBatal(false)}
                    className="h-10 rounded-lg bg-white border border-stone-300 text-xs font-semibold cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={async () => {
                      setLoading(true);
                      const res = await batalkanTransaksi(pesanan.id_pesanan, alasanBatal);
                      setLoading(false);
                      setPesan(res.error || "Transaksi dibatalkan dan stok dikembalikan.");
                      if (!res.error) setBukaBatal(false);
                    }}
                    className="h-10 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Ya, Batalkan
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {pesan && <p className="text-xs font-medium text-[#C2410C] text-center">{pesan}</p>}
      </section>
    </div>
  );
}