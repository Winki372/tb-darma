import { createClient } from "@/lib/supabase/server";
import KasirClient from "./KasirClient";

export const dynamic = "force-dynamic";

export default async function HalamanKasir() {
  const supabase = await createClient();

  const { data: produk } = await supabase
    .from("produk")
    .select(
      "id_produk, nama_produk, kategori, satuan_dasar, satuan_produk(id_satuan, nama_satuan, isi_satuan_dasar, harga_jual), batch_stok(sisa)"
    )
    .eq("aktif", true)
    .order("nama_produk");

  const { data: pelanggan } = await supabase
    .from("pelanggan")
    .select("id_pelanggan, nama, tipe")
    .order("nama");

  const produkSiap = (produk || []).map((p) => ({
    id_produk: p.id_produk,
    nama_produk: p.nama_produk,
    kategori: p.kategori,
    satuan_dasar: p.satuan_dasar,
    stok_tersedia: (p.batch_stok || []).reduce(
      (acc: number, b: { sisa: number }) => acc + Number(b.sisa),
      0
    ),
    satuan_produk: (p.satuan_produk || []).map(
      (s: { id_satuan: string; nama_satuan: string; isi_satuan_dasar: number; harga_jual: number }) => ({
        ...s,
        isi_satuan_dasar: Number(s.isi_satuan_dasar),
        harga_jual: Number(s.harga_jual),
      })
    ),
  }));

  return (
    <main className="p-4 space-y-4">
      <h1 className="text-xl font-bold text-[#1C1917]">Catat Penjualan di Toko</h1>
      <KasirClient produkList={produkSiap} pelangganAwal={pelanggan || []} />
    </main>
  );
}