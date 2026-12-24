"use client";

import { useEffect, useState } from "react";
import { Printer, Copy, Check, MessageCircle, ExternalLink, XCircle } from "lucide-react";
import { keFormatWaMe } from "@/lib/format";
import { batalkanSuratJalan } from "../action";

interface Props {
  toko: { nama: string; alamat: string; noWa: string };
  sj: {
    id_sj: string;
    no_sj: string;
    token: string;
    tanggal_kirim: string;
    sopir: string;
    alamat: string;
    status: "dikirim" | "diterima" | "batal";
    nama_penerima: string;
    ttd_penerima: string | null;
    waktu_terima: string | null;
    alasan_batal: string;
    kode_pesanan: string;
    proyek: string;
    nama_pembeli: string;
    wa_pembeli: string;
    wa_penerima: string;
  };
  items: Array<{ nama_produk: string; jumlah_dikirim: number; satuan_dasar: string }>;
}

export default function SuratJalanClient({ toko, sj, items }: Props) {
  const [origin, setOrigin] = useState("");
  const [tersalin, setTersalin] = useState(false);
  const [bukaBatal, setBukaBatal] = useState(false);
  const [alasanBatal, setAlasanBatal] = useState("");
  const [pesan, setPesan] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const linkTerima = origin ? `${origin}/terima/${sj.token}` : `/terima/${sj.token}`;

  const salinLink = async () => {
    try {
      await navigator.clipboard.writeText(linkTerima);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2000);
    } catch {
      setPesan("Gagal menyalin otomatis. Salin tautan secara manual.");
    }
  };

  const teksWa = [
    `Surat Jalan ${toko.nama} (${sj.no_sj})`,
    `Tgl kirim: ${sj.tanggal_kirim}${sj.sopir ? ` · Sopir: ${sj.sopir}` : ""}`,
    `Barang dikirim:`,
    ...items.map((i, idx) => `${idx + 1}. ${i.nama_produk}: ${i.jumlah_dikirim} ${i.satuan_dasar}`),
    "",
    `Mohon tanda tangan tanda terima digital saat barang sudah sampai:`,
    linkTerima,
  ].join("\n");

  const waPenerimaBerbeda = !!sj.wa_penerima && sj.wa_penerima !== sj.wa_pembeli;

  return (
    <div className="space-y-4">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 14mm; }
          aside, nav { display: none !important; }
          .md\\:pl-64 { padding-left: 0 !important; }
          body { background: #ffffff !important; }
        }
      `}</style>

      {/* Lembar A4 Surat Jalan */}
      <article className="bg-white border border-stone-200 rounded-2xl p-6 space-y-6 text-sm text-[#1C1917] print:border-0 print:rounded-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-4 border-b-2 border-stone-800 pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight">{toko.nama}</h2>
            <p className="text-xs text-stone-600 mt-0.5">{toko.alamat}</p>
            <p className="text-xs text-stone-600">WA: {toko.noWa}</p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider font-semibold text-stone-500">
              Surat Jalan
            </p>
            <p className="font-mono text-base font-bold">{sj.no_sj}</p>
            <p className="text-xs text-stone-500">Ref. Nota: {sj.kode_pesanan}</p>
          </div>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <p>
              <strong>Kepada:</strong> {sj.nama_pembeli}
              {sj.proyek ? ` (${sj.proyek})` : ""}
            </p>
            <p>
              <strong>Alamat Kirim:</strong> {sj.alamat || "-"}
            </p>
          </div>
          <div className="space-y-1 sm:text-right">
            <p>
              <strong>Tanggal Kirim:</strong> {sj.tanggal_kirim}
            </p>
            <p>
              <strong>Sopir / Pengantar:</strong> {sj.sopir || "-"}
            </p>
            <p>
              <strong>Status:</strong>{" "}
              <span className="uppercase font-bold">
                {sj.status === "diterima"
                  ? "DITERIMA"
                  : sj.status === "batal"
                    ? "BATAL"
                    : "DIKIRIM"}
              </span>
            </p>
          </div>
        </section>

        {sj.status === "batal" && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
            <strong>Surat Jalan Dibatalkan:</strong> {sj.alasan_batal}
          </div>
        )}

        {/* Tabel barang (tanpa harga, sesuai standar surat jalan) */}
        <table className="w-full text-xs border border-stone-300 border-collapse">
          <thead className="bg-stone-100">
            <tr>
              <th className="border border-stone-300 p-2.5 text-left w-10">No</th>
              <th className="border border-stone-300 p-2.5 text-left">Nama Barang</th>
              <th className="border border-stone-300 p-2.5 text-right w-32">Jumlah</th>
              <th className="border border-stone-300 p-2.5 text-center w-24">Cek</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={idx}>
                <td className="border border-stone-300 p-2.5">{idx + 1}</td>
                <td className="border border-stone-300 p-2.5 font-medium">{item.nama_produk}</td>
                <td className="border border-stone-300 p-2.5 text-right font-bold angka-uang">
                  {item.jumlah_dikirim} {item.satuan_dasar}
                </td>
                <td className="border border-stone-300 p-2.5 text-center">☐</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Kolom tanda tangan */}
        <section className="grid grid-cols-3 gap-4 pt-6 text-center text-xs">
          <div className="space-y-12">
            <p className="font-semibold">Hormat Kami,</p>
            <p className="border-t border-stone-400 pt-1">{toko.nama}</p>
          </div>
          <div className="space-y-12">
            <p className="font-semibold">Sopir / Pengantar,</p>
            <p className="border-t border-stone-400 pt-1">{sj.sopir || "(....................)"}</p>
          </div>
          <div className="flex flex-col items-center justify-between">
            <p className="font-semibold">Penerima,</p>
            {sj.status === "diterima" && sj.ttd_penerima ? (
              <div className="my-1">
                <img
                  src={sj.ttd_penerima}
                  alt="Tanda tangan penerima"
                  className="h-14 mx-auto object-contain"
                />
                {sj.waktu_terima && (
                  <p className="text-[10px] text-stone-500">
                    {new Date(sj.waktu_terima).toLocaleString("id-ID")}
                  </p>
                )}
              </div>
            ) : (
              <div className="h-12" />
            )}
            <p className="w-full border-t border-stone-400 pt-1">
              {sj.status === "diterima" && sj.nama_penerima
                ? sj.nama_penerima
                : "(....................)"}
            </p>
          </div>
        </section>
      </article>

      {/* Panel Tautan Tanda Terima Digital (disembunyikan saat cetak) */}
      {sj.status !== "batal" && (
        <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 print:hidden">
          <div>
            <p className="text-sm font-bold text-[#1C1917]">Tautan Tanda Terima Digital (E1)</p>
            <p className="text-xs text-stone-500">
              Kirim tautan ini ke pembeli/penerima. Tidak perlu login untuk tanda tangan.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              readOnly
              value={linkTerima}
              className="flex-1 h-10 px-3 rounded-xl border border-stone-300 bg-stone-50 text-xs font-mono"
            />
            <button
              type="button"
              onClick={salinLink}
              className="h-10 px-3 rounded-xl border border-stone-300 bg-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              {tersalin ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
              {tersalin ? "Tersalin" : "Salin"}
            </button>
            <a
              href={`/terima/${sj.token}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-3 rounded-xl border border-stone-300 bg-white inline-flex items-center justify-center"
              title="Buka halaman tanda terima"
            >
              <ExternalLink className="w-4 h-4 text-stone-700" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <a
              href={`https://wa.me/${sj.wa_pembeli ? keFormatWaMe(sj.wa_pembeli) : ""}?text=${encodeURIComponent(
                teksWa
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 rounded-xl bg-[#16A34A] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" />
              {sj.wa_pembeli ? "Kirim ke WA Pembeli" : "Bagikan via WA"}
            </a>

            {waPenerimaBerbeda && (
              <a
                href={`https://wa.me/${keFormatWaMe(sj.wa_penerima)}?text=${encodeURIComponent(
                  teksWa
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 rounded-xl bg-green-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" /> Kirim ke WA Penerima
              </a>
            )}
          </div>
        </section>
      )}

      {/* Aksi Cetak A4 & Batalkan */}
      <section className="space-y-2 print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="w-full h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" /> Cetak Surat Jalan (A4)
        </button>

        {sj.status === "dikirim" && (
          <div>
            {!bukaBatal ? (
              <button
                type="button"
                onClick={() => setBukaBatal(true)}
                className="w-full h-11 rounded-xl border border-red-200 text-red-700 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-red-50 cursor-pointer"
              >
                <XCircle className="w-4 h-4" /> Batalkan Surat Jalan
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 space-y-2">
                <p className="text-xs font-semibold text-red-900">
                  Jumlah barang akan dikembalikan ke sisa titipan/belum kirim.
                </p>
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
                      const res = await batalkanSuratJalan(sj.id_sj, alasanBatal);
                      setLoading(false);
                      setPesan(res.error || "Surat jalan berhasil dibatalkan.");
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