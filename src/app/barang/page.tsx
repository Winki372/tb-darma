import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import KatalogClient, { ProdukPublik } from "@/components/KatalogClient";

export const dynamic = "force-dynamic";

export default async function HalamanDaftarBarang({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  const { data: profil } = await supabase.from("profil_toko").select("no_wa").single();
  const { data: produk } = await supabase
    .from("produk")
    .select(
      "id_produk, nama_produk, kategori, satuan_dasar, foto_url, satuan_produk(id_satuan, nama_satuan, isi_satuan_dasar, harga_jual)"
    )
    .eq("tampil_di_web", true)
    .eq("aktif", true)
    .order("nama_produk");

  return (
    <main className="min-h-screen bg-[#FAFAF9] pb-24">
      <div className="max-w-3xl mx-auto px-4 py-4 space-y-4">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold text-[#1C1917]">Daftar Barang</h1>
        </div>

        <KatalogClient
          produk={(produk as ProdukPublik[]) || []}
          noWaToko={profil?.no_wa || "081200001111"}
          kategoriAwal={sp.kategori || "Semua"}
          queryAwal={sp.q || ""}
        />
      </div>
    </main>
  );
}