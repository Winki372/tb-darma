import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import SuratJalanClient from "./SuratJalanClient";

export const dynamic = "force-dynamic";

export default async function HalamanDetailSuratJalan({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profil } = await supabase
    .from("profil_toko")
    .select("nama_toko, alamat, no_wa")
    .single();

  const { data: sj } = await supabase
    .from("surat_jalan")
    .select(
      "*, pesanan(kode, proyek, wa_penerima, pelanggan(nama, no_wa)), pengiriman(jumlah_dikirim, detail_pesanan(produk(nama_produk, satuan_dasar)))"
    )
    .eq("id_sj", id)
    .single();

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
    <main className="p-4 max-w-3xl mx-auto space-y-4">
      <div className="flex items-center gap-2 print:hidden">
        <Link
          href="/kelola/kiriman?tab=sj"
          className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-lg font-bold text-[#1C1917]">Detail Surat Jalan</h1>
      </div>

      <SuratJalanClient
        toko={{
          nama: profil?.nama_toko || "TB Darma",
          alamat: profil?.alamat || "",
          noWa: profil?.no_wa || "081200001111",
        }}
        sj={{
          id_sj: sj.id_sj,
          no_sj: sj.no_sj,
          token: sj.token,
          tanggal_kirim: sj.tanggal_kirim,
          sopir: sj.sopir || "",
          alamat: sj.alamat || "",
          status: sj.status,
          nama_penerima: sj.nama_penerima || "",
          ttd_penerima: sj.ttd_penerima || null,
          waktu_terima: sj.waktu_terima || null,
          alasan_batal: sj.alasan_batal || "",
          kode_pesanan: pes?.kode || "-",
          proyek: pes?.proyek || "",
          nama_pembeli: pel?.nama || "Pembeli",
          wa_pembeli: pel?.no_wa || "",
          wa_penerima: pes?.wa_penerima || "",
        }}
        items={items}
      />
    </main>
  );
}