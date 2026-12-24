import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import KonfirmasiClient from "./KonfirmasiClient";

export const dynamic = "force-dynamic";

export default async function HalamanKonfirmasiPesanan({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: pesanan } = await supabase
    .from("pesanan")
    .select(
      "*, pelanggan(nama, no_wa), detail_pesanan(id_detail, id_produk, nama_satuan, isi_satuan, jumlah, harga_satuan, catatan, produk(nama_produk, satuan_dasar))"
    )
    .eq("id_pesanan", id)
    .single();

  if (!pesanan) notFound();
  if (pesanan.status !== "menunggu") {
    redirect(`/kelola/pesanan/${id}/nota`);
  }

  const idsProduk = (pesanan.detail_pesanan || []).map((d: { id_produk: string }) => d.id_produk);
  const { data: batches } = await supabase
    .from("batch_stok")
    .select("id_produk, sisa")
    .in("id_produk", idsProduk)
    .gt("sisa", 0);

  const petaStok: Record<string, number> = {};
  (batches || []).forEach((b) => {
    petaStok[b.id_produk] = (petaStok[b.id_produk] || 0) + Number(b.sisa);
  });

  const pel = Array.isArray(pesanan.pelanggan) ? pesanan.pelanggan[0] : pesanan.pelanggan;
  const itemsAwal = (pesanan.detail_pesanan || []).map(
    (d: {
      id_detail: string;
      id_produk: string;
      nama_satuan: string;
      isi_satuan: number;
      jumlah: number;
      harga_satuan: number;
      catatan: string;
      produk?: { nama_produk?: string; satuan_dasar?: string } | Array<{ nama_produk?: string; satuan_dasar?: string }>;
    }) => {
      const prod = Array.isArray(d.produk) ? d.produk[0] : d.produk;
      return {
        id_detail: d.id_detail,
        id_produk: d.id_produk,
        nama_produk: prod?.nama_produk || "Barang",
        satuan_dasar: prod?.satuan_dasar || "",
        nama_satuan: d.nama_satuan,
        isi_satuan: Number(d.isi_satuan),
        jumlah: Number(d.jumlah),
        harga_satuan: Number(d.harga_satuan),
        catatan: d.catatan || "",
        stok_gudang: petaStok[d.id_produk] || 0,
      };
    }
  );

  return (
    <main className="p-4 max-w-2xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href="/kelola/pesanan"
          className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-lg font-bold text-[#1C1917]">Konfirmasi Pesanan</h1>
          <p className="text-xs font-mono text-stone-500">{pesanan.kode}</p>
        </div>
      </div>

      <KonfirmasiClient
        pesanan={{
          id_pesanan: pesanan.id_pesanan,
          kode: pesanan.kode,
          status: pesanan.status,
          cara_ambil: pesanan.cara_ambil,
          metode_bayar: pesanan.metode_bayar,
          alamat_kirim: pesanan.alamat_kirim,
          patokan: pesanan.patokan,
          lat: pesanan.lat,
          lng: pesanan.lng,
          jarak_km: Number(pesanan.jarak_km || 0),
          ongkir: Number(pesanan.ongkir || 0),
          wa_penerima: pesanan.wa_penerima || "",
          catatan: pesanan.catatan || "",
          nama_pembeli: pel?.nama || "Pembeli",
          wa_pembeli: pel?.no_wa || "",
        }}
        itemsAwal={itemsAwal}
      />
    </main>
  );
}