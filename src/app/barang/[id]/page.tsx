import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import DetailBarangClient from "@/components/DetailBarangClient";
import { ProdukPublik } from "@/components/KatalogClient";

export const dynamic = "force-dynamic";

export default async function HalamanDetailBarang({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: produk } = await supabase
    .from("produk")
    .select(
      "id_produk, nama_produk, kategori, satuan_dasar, foto_url, satuan_produk(id_satuan, nama_satuan, isi_satuan_dasar, harga_jual)"
    )
    .eq("id_produk", id)
    .eq("tampil_di_web", true)
    .eq("aktif", true)
    .single();

  if (!produk) notFound();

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
          <h1 className="text-lg font-bold text-[#1C1917]">Detail Barang</h1>
        </div>
        <DetailBarangClient produk={produk as ProdukPublik} />
      </div>
    </main>
  );
}