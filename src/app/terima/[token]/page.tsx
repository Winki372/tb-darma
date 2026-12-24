import { notFound } from "next/navigation";
import { CheckCircle2, XCircle, Package } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import TandaTerimaClient from "./TandaTerimaClient";

export const dynamic = "force-dynamic";

export default async function HalamanTandaTerimaPublik({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const admin = createAdminClient();

  const { data: profil } = await admin
    .from("profil_toko")
    .select("nama_toko, alamat")
    .single();

  const { data: sj } = await admin
    .from("surat_jalan")
    .select(
      "no_sj, tanggal_kirim, sopir, alamat, status, nama_penerima, ttd_penerima, waktu_terima, alasan_batal, pesanan(kode, pelanggan(nama)), pengiriman(jumlah_dikirim, detail_pesanan(produk(nama_produk, satuan_dasar)))"
    )
    .eq("token", token)
    .maybeSingle();

  if (!sj) notFound();

  const pes = Array.isArray(sj.pesanan) ? sj.pesanan[0] : sj.pesanan;
  const pel = Array.isArray(pes?.pelanggan) ? pes?.pelanggan[0] : pes?.pelanggan;

  const items = (sj.pengiriman || []).map(
    (k: {
      jumlah_dikirim: number;
      detail_pesanan?:
        | { produk?: { nama_produk?: string; satuan_dasar?: string } | Array<{ nama_produk?: string; satuan_dasar?: string }> }
        | Array<{ produk?: { nama_produk?: string; satuan_dasar?: string } | Array<{ nama_produk?: string; satuan_dasar?: string }> }>;
    }) => {
      const det = Array.isArray(k.detail_pesanan) ? k.detail_pesanan[0] : k.detail_pesanan;
      const prod = Array.isArray(det?.produk) ? det?.produk[0] : det?.produk;
      return {
        nama_produk: prod?.nama_produk || "Barang",
        jumlah_dikirim: Number(k.jumlah_dikirim),
        satuan_dasar: prod?.satuan_dasar || "",
      };
    }
  );

  return (
    <main className="min-h-screen bg-[#FAFAF9] p-4 flex items-start justify-center">
      <div className="w-full max-w-md bg-white border border-stone-200 rounded-2xl p-5 space-y-5 my-4">
        <header className="border-b border-stone-200 pb-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C2410C]">
            Tanda Terima Barang
          </p>
          <h1 className="text-xl font-bold text-[#1C1917]">{profil?.nama_toko || "TB Darma"}</h1>
          <p className="text-xs font-mono text-stone-500 mt-0.5">
            {sj.no_sj} · Tgl kirim {sj.tanggal_kirim}
          </p>
        </header>

        <section className="text-xs text-stone-700 space-y-1">
          <p>
            <strong>Pembeli:</strong> {pel?.nama || "-"}
          </p>
          <p>
            <strong>Alamat:</strong> {sj.alamat || "-"}
          </p>
          {sj.sopir && (
            <p>
              <strong>Sopir:</strong> {sj.sopir}
            </p>
          )}
        </section>

        <section className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-2">
          <p className="text-xs font-bold text-[#1C1917] flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-[#C2410C]" /> Barang yang Dikirim
          </p>
          <ul className="divide-y divide-stone-200 text-sm">
            {items.map((item, idx) => (
              <li key={idx} className="py-1.5 flex items-center justify-between gap-2">
                <span>{item.nama_produk}</span>
                <strong className="angka-uang shrink-0">
                  {item.jumlah_dikirim} {item.satuan_dasar}
                </strong>
              </li>
            ))}
          </ul>
        </section>

        {sj.status === "batal" ? (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-center space-y-1">
            <XCircle className="w-9 h-9 text-red-600 mx-auto" />
            <p className="text-sm font-bold text-red-800">Surat Jalan Dibatalkan</p>
            {sj.alasan_batal && <p className="text-xs text-red-700">{sj.alasan_batal}</p>}
          </div>
        ) : sj.status === "diterima" ? (
          <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-center space-y-2">
            <CheckCircle2 className="w-9 h-9 text-[#16A34A] mx-auto" />
            <p className="text-sm font-bold text-green-900">Barang Sudah Diterima</p>
            <p className="text-xs text-green-800">
              Penerima: <strong>{sj.nama_penerima}</strong>
            </p>
            {sj.waktu_terima && (
              <p className="text-[11px] text-green-700">
                {new Date(sj.waktu_terima).toLocaleString("id-ID")}
              </p>
            )}
            {sj.ttd_penerima && (
              <div className="bg-white border border-green-200 rounded-xl p-2 mt-2 inline-block">
                <img
                  src={sj.ttd_penerima}
                  alt="Tanda tangan penerima"
                  className="h-20 mx-auto object-contain"
                />
              </div>
            )}
          </div>
        ) : (
          <TandaTerimaClient token={token} />
        )}
      </div>
    </main>
  );
}