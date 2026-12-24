import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import NotaClient from "./NotaClient";

export const dynamic = "force-dynamic";

export default async function HalamanNotaTransaksi({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profil } = await supabase.from("profil_toko").select("*").single();
  const { data: pesanan } = await supabase
    .from("pesanan")
    .select(
      "*, pelanggan(nama, no_wa), detail_pesanan(jumlah, nama_satuan, harga_satuan, kekurangan_stok, produk(nama_produk, satuan_dasar)), pembayaran(jumlah, dibatalkan)"
    )
    .eq("id_pesanan", id)
    .single();

  if (!pesanan) notFound();

  const pel = Array.isArray(pesanan.pelanggan) ? pesanan.pelanggan[0] : pesanan.pelanggan;
  const sudahDibayar = (pesanan.pembayaran || [])
    .filter((b: { dibatalkan: boolean }) => !b.dibatalkan)
    .reduce((acc: number, b: { jumlah: number }) => acc + Number(b.jumlah), 0);

  const items = (pesanan.detail_pesanan || []).map(
    (d: {
      jumlah: number;
      nama_satuan: string;
      harga_satuan: number;
      kekurangan_stok: number;
      produk?: { nama_produk?: string; satuan_dasar?: string } | Array<{ nama_produk?: string; satuan_dasar?: string }>;
    }) => {
      const prod = Array.isArray(d.produk) ? d.produk[0] : d.produk;
      return {
        nama_produk: prod?.nama_produk || "Barang",
        satuan_dasar: prod?.satuan_dasar || "",
        jumlah: Number(d.jumlah),
        nama_satuan: d.nama_satuan,
        harga_satuan: Number(d.harga_satuan),
        kekurangan_stok: Number(d.kekurangan_stok || 0),
      };
    }
  );

  return (
    <main className="p-4 max-w-xl mx-auto space-y-4">
      <div className="flex items-center gap-2 print:hidden">
        <Link
          href="/kelola/pesanan"
          className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-lg font-bold text-[#1C1917]">Transaksi & Nota</h1>
      </div>

      <NotaClient
        ukuranStruk={profil?.ukuran_struk === 80 ? 80 : 58}
        toko={{
          nama: profil?.nama_toko || "TB Darma",
          alamat: profil?.alamat || "",
          noWa: profil?.no_wa || "081200001111",
        }}
        pesanan={{
          id_pesanan: pesanan.id_pesanan,
          id_pelanggan: pesanan.id_pelanggan,
          kode: pesanan.kode,
          tanggal: pesanan.tanggal,
          status: pesanan.status,
          metode_bayar: pesanan.metode_bayar,
          cara_ambil: pesanan.cara_ambil,
          proyek: pesanan.proyek || "",
          total: Number(pesanan.total),
          ongkir: Number(pesanan.ongkir),
          sudah_dibayar: sudahDibayar,
          alasan_batal: pesanan.alasan_batal || "",
          nama_pembeli: pel?.nama || "Pembeli umum",
          wa_pembeli: pel?.no_wa || "",
        }}
        items={items}
      />
    </main>
  );
}