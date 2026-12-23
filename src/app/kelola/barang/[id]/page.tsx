import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, TrendingUp, ArrowDownToLine, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/format";
import DetailBarangKelolaClient from "@/components/DetailBarangKelolaClient";

export const dynamic = "force-dynamic";

export default async function HalamanDetailBarangKelola({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: produk } = await supabase
    .from("produk")
    .select("*")
    .eq("id_produk", id)
    .single();
  if (!produk) notFound();

  const { data: satuan } = await supabase
    .from("satuan_produk")
    .select("*")
    .eq("id_produk", id)
    .eq("aktif", true)
    .order("isi_satuan_dasar");

  const { data: batches } = await supabase
    .from("batch_stok")
    .select("*")
    .eq("id_produk", id)
    .gt("sisa", 0)
    .order("tanggal_masuk", { ascending: true });

  const bisaDijual = (batches || []).reduce((acc, b) => acc + Number(b.sisa), 0);
  const sekarangMs = Date.now();

  return (
    <main className="p-4 max-w-3xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href="/kelola/barang"
          className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-lg font-bold text-[#1C1917]">{produk.nama_produk}</h1>
          <p className="text-xs text-stone-500">
            {produk.kategori} · Stok bisa dijual:{" "}
            <strong className="text-[#1C1917]">
              {bisaDijual} {produk.satuan_dasar}
            </strong>
          </p>
        </div>
      </div>

      {/* Pintasan C3, C4, C5 */}
      <div className="grid grid-cols-3 gap-2">
        <Link
          href={`/kelola/barang/masuk?produk=${id}`}
          className="p-3 rounded-xl bg-white border border-stone-200 text-center text-xs font-semibold flex flex-col items-center gap-1 hover:bg-stone-50"
        >
          <ArrowDownToLine className="w-4 h-4 text-[#C2410C]" /> Barang Masuk
        </Link>
        <Link
          href={`/kelola/barang/${id}/forecast`}
          className="p-3 rounded-xl bg-white border border-stone-200 text-center text-xs font-semibold flex flex-col items-center gap-1 hover:bg-stone-50"
        >
          <TrendingUp className="w-4 h-4 text-[#C2410C]" /> Perkiraan (C5)
        </Link>
        <Link
          href={`/kelola/barang/opname?produk=${id}`}
          className="p-3 rounded-xl bg-white border border-stone-200 text-center text-xs font-semibold flex flex-col items-center gap-1 hover:bg-stone-50"
        >
          <AlertTriangle className="w-4 h-4 text-[#C2410C]" /> Rusak / Opname
        </Link>
      </div>

      <DetailBarangKelolaClient produk={produk} satuan={satuan || []} />

      {/* Daftar kiriman FIFO */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#1C1917]">Sisa per Kiriman (Urutan FIFO)</h2>
        {!batches || batches.length === 0 ? (
          <p className="text-sm text-stone-500">Belum ada stok tersedia di gudang.</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {batches.map((b) => {
              const umur = Math.max(
                0,
                Math.floor((sekarangMs - new Date(b.tanggal_masuk).getTime()) / 86400000)
              );
              const lama = !!produk.batas_umur_hari && umur > Number(produk.batas_umur_hari);
              return (
                <div key={b.id_batch} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-semibold text-[#1C1917]">
                      Masuk {b.tanggal_masuk} · {b.pemasok || "Tanpa pemasok"}
                    </p>
                    <p className="text-xs text-stone-500 angka-uang">
                      Beli {formatRupiah(Number(b.harga_beli))}/{produk.satuan_dasar} · Umur {umur} hari
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold angka-uang">
                      {b.sisa} {produk.satuan_dasar}
                    </p>
                    {lama && (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[11px] font-semibold">
                        Jual dulu
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}