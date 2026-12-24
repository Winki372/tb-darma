"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle, RotateCcw } from "lucide-react";
import { formatRupiah, keFormatWaMe } from "@/lib/format";
import { batalkanPembayaranBon, catatPembayaranBon } from "../actions";

interface NotaBon {
  id_pesanan: string;
  kode: string;
  proyek: string;
  tanggal: string;
  jatuh_tempo: string | null;
  total_tagihan: number;
  sudah_dibayar: number;
  sisa: number;
  umur_hari: number;
}

interface RiwayatBayar {
  id_bayar: string;
  kode_pesanan: string;
  tanggal: string;
  jumlah: number;
  metode: string;
  no_referensi: string;
  dibatalkan: boolean;
}

interface Props {
  tokoNama: string;
  pelanggan: { id_pelanggan: string; nama: string; no_wa: string };
  notaBelumLunas: NotaBon[];
  notaLunas: NotaBon[];
  riwayatBayar: RiwayatBayar[];
}

export default function DetailBonClient({
  tokoNama,
  pelanggan,
  notaBelumLunas,
  notaLunas,
  riwayatBayar,
}: Props) {
  const [idPesanan, setIdPesanan] = useState(notaBelumLunas[0]?.id_pesanan || "");
  const [jumlah, setJumlah] = useState(
    notaBelumLunas[0] ? String(notaBelumLunas[0].sisa) : ""
  );
  const [metode, setMetode] = useState<"tunai" | "transfer">("tunai");
  const [pesan, setPesan] = useState<{ tipe: "ok" | "err"; teks: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const totalSisa = notaBelumLunas.reduce((acc, n) => acc + n.sisa, 0);
  const notaDipilih = notaBelumLunas.find((n) => n.id_pesanan === idPesanan);

  const teksTagihanWa = [
    `Halo ${pelanggan.nama},`,
    `Kami dari ${tokoNama} mengingatkan tagihan bon yang belum lunas:`,
    "",
    ...notaBelumLunas.map(
      (n, idx) =>
        `${idx + 1}. ${n.kode}${n.proyek ? ` (${n.proyek})` : ""} - sisa ${formatRupiah(n.sisa)}${
          n.jatuh_tempo ? ` [tempo ${n.jatuh_tempo}]` : ""
        }`
    ),
    "",
    `TOTAL SISA BON: ${formatRupiah(totalSisa)}`,
    "Terima kasih atas kerja samanya.",
  ].join("\n");

  const linkWaTagih = `https://wa.me/${
    pelanggan.no_wa ? keFormatWaMe(pelanggan.no_wa) : ""
  }?text=${encodeURIComponent(teksTagihanWa)}`;

  return (
    <div className="space-y-4">
      {/* Kartu ringkasan + Tagih WA */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-stone-500">Total sisa bon</p>
            <p className="text-2xl font-bold text-[#C2410C] angka-uang">
              {formatRupiah(totalSisa)}
            </p>
            <p className="text-xs text-stone-500 mt-0.5">
              {notaBelumLunas.length} nota belum lunas · WA: {pelanggan.no_wa || "Belum diisi"}
            </p>
          </div>
        </div>

        {totalSisa > 0 && (
          <a
            href={linkWaTagih}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white font-semibold flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-5 h-5" />
            {pelanggan.no_wa ? "Kirim Pengingat Tagihan WA" : "Bagikan Tagihan via WA"}
          </a>
        )}
      </section>

      {/* Form catat cicilan / pelunasan */}
      {notaBelumLunas.length > 0 && (
        <form
          action={async (fd) => {
            setLoading(true);
            setPesan(null);
            const res = await catatPembayaranBon(fd);
            setLoading(false);
            if (res.error) {
              setPesan({ tipe: "err", teks: res.error });
            } else {
              setPesan({ tipe: "ok", teks: "Pembayaran berhasil dicatat." });
              setJumlah("");
            }
          }}
          className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3"
        >
          <input type="hidden" name="id_pelanggan" value={pelanggan.id_pelanggan} />
          <h2 className="text-sm font-bold text-[#1C1917]">Catat Pembayaran / Cicilan</h2>

          <div>
            <label className="text-xs font-semibold text-stone-700 block mb-1">
              Pilih nota bon *
            </label>
            <select
              name="id_pesanan"
              value={idPesanan}
              onChange={(e) => {
                setIdPesanan(e.target.value);
                const n = notaBelumLunas.find((x) => x.id_pesanan === e.target.value);
                if (n) setJumlah(String(n.sisa));
              }}
              className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white"
            >
              {notaBelumLunas.map((n) => (
                <option key={n.id_pesanan} value={n.id_pesanan}>
                  {n.kode} — sisa {formatRupiah(n.sisa)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-stone-700">Nominal bayar (Rp) *</label>
              {notaDipilih && (
                <button
                  type="button"
                  onClick={() => setJumlah(String(notaDipilih.sisa))}
                  className="text-xs font-semibold text-[#C2410C] underline cursor-pointer"
                >
                  Bayar lunas ({formatRupiah(notaDipilih.sisa)})
                </button>
              )}
            </div>
            <input
              name="jumlah"
              type="number"
              min="1"
              max={notaDipilih?.sisa}
              required
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              placeholder="Contoh: 500000"
              className="w-full h-12 px-3 rounded-xl border border-stone-300 text-sm angka-uang"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(["tunai", "transfer"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetode(m)}
                className={`h-10 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                  metode === m
                    ? "border-[#C2410C] bg-orange-50 text-[#C2410C]"
                    : "border-stone-200 text-stone-700"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <input type="hidden" name="metode" value={metode} />

          {metode === "transfer" && (
            <input
              name="no_referensi"
              type="text"
              placeholder="Nomor referensi transfer (opsional)"
              className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm"
            />
          )}

          {pesan && (
            <p
              className={`text-xs font-medium ${
                pesan.tipe === "err" ? "text-red-600" : "text-green-700"
              }`}
            >
              {pesan.teks}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white font-semibold cursor-pointer"
          >
            {loading ? "Menyimpan..." : "Simpan Pembayaran"}
          </button>
        </form>
      )}

      {/* Daftar nota bon belum lunas */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#1C1917]">Nota Bon Belum Lunas</h2>
        {notaBelumLunas.length === 0 ? (
          <p className="text-xs text-stone-500">Semua nota bon pelanggan ini sudah lunas.</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {notaBelumLunas.map((n) => {
              const merah = n.umur_hari >= 14;
              return (
                <div key={n.id_pesanan} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/kelola/pesanan/${n.id_pesanan}/nota`}
                        className="font-mono text-sm font-bold text-[#1C1917] underline"
                      >
                        {n.kode}
                      </Link>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          merah ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-800"
                        }`}
                      >
                        {n.umur_hari} hari
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {new Date(n.tanggal).toLocaleDateString("id-ID")}
                      {n.proyek ? ` · ${n.proyek}` : ""}
                      {n.jatuh_tempo ? ` · Tempo ${n.jatuh_tempo}` : ""}
                    </p>
                    <p className="text-[11px] text-stone-500 angka-uang">
                      Total {formatRupiah(n.total_tagihan)} · Dibayar {formatRupiah(n.sudah_dibayar)}
                    </p>
                  </div>
                  <p className={`text-sm font-bold angka-uang ${merah ? "text-red-600" : "text-[#C2410C]"}`}>
                    {formatRupiah(n.sisa)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Riwayat pembayaran / cicilan */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#1C1917]">Riwayat Cicilan & Pembayaran</h2>
        {riwayatBayar.length === 0 ? (
          <p className="text-xs text-stone-500">Belum ada pembayaran bon yang tercatat.</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {riwayatBayar.map((r) => (
              <div key={r.id_bayar} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className={r.dibatalkan ? "line-through text-stone-400" : ""}>
                  <p className="font-semibold text-sm angka-uang">
                    {formatRupiah(r.jumlah)}{" "}
                    <span className="text-xs font-normal capitalize">({r.metode})</span>
                  </p>
                  <p className="text-stone-500">
                    {r.kode_pesanan} · {new Date(r.tanggal).toLocaleString("id-ID")}
                    {r.no_referensi ? ` · Ref: ${r.no_referensi}` : ""}
                  </p>
                </div>
                {r.dibatalkan ? (
                  <span className="px-2 py-0.5 rounded-full bg-stone-200 text-stone-600 font-semibold">
                    Dibatalkan
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      const yakin = window.confirm(
                        `Batalkan catatan pembayaran ${formatRupiah(r.jumlah)} ini?`
                      );
                      if (!yakin) return;
                      const res = await batalkanPembayaranBon(r.id_bayar, pelanggan.id_pelanggan);
                      if (res.error) setPesan({ tipe: "err", teks: res.error });
                      else setPesan({ tipe: "ok", teks: "Pembayaran dibatalkan (tidak dihapus)." });
                    }}
                    className="h-8 px-2.5 rounded-lg border border-red-200 text-red-700 font-semibold inline-flex items-center gap-1 hover:bg-red-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Batalkan
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Nota bon yang sudah lunas */}
      {notaLunas.length > 0 && (
        <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
          <h2 className="text-sm font-bold text-[#1C1917]">Nota Bon Lunas ({notaLunas.length})</h2>
          <div className="divide-y divide-stone-100 text-xs">
            {notaLunas.map((n) => (
              <div key={n.id_pesanan} className="py-2 flex items-center justify-between">
                <Link
                  href={`/kelola/pesanan/${n.id_pesanan}/nota`}
                  className="font-mono font-semibold text-stone-700 underline"
                >
                  {n.kode} {n.proyek ? `(${n.proyek})` : ""}
                </Link>
                <span className="text-green-700 font-semibold angka-uang">
                  {formatRupiah(n.total_tagihan)} · Lunas
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}