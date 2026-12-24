import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import DetailBonClient from "./DetailBonClient";

export const dynamic = "force-dynamic";

export default async function HalamanDetailBonPelanggan({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profil } = await supabase.from("profil_toko").select("nama_toko").single();
  const { data: pelanggan } = await supabase
    .from("pelanggan")
    .select("id_pelanggan, nama, no_wa, tipe")
    .eq("id_pelanggan", id)
    .single();

  if (!pelanggan) notFound();

  const { data: pesananBon } = await supabase
    .from("pesanan")
    .select(
      "id_pesanan, kode, proyek, tanggal, jatuh_tempo, total, ongkir, pembayaran(id_bayar, tanggal, jumlah, metode, no_referensi, dibatalkan)"
    )
    .eq("id_pelanggan", id)
    .eq("metode_bayar", "bon")
    .in("status", ["disetujui", "selesai"])
    .order("tanggal", { ascending: true });

  const sekarangMs = Date.now();
  const notaBelumLunas = [];
  const notaLunas = [];
  const riwayatBayar = [];

  for (const o of pesananBon || []) {
    const daftarBayar = (o.pembayaran || []) as Array<{
      id_bayar: string;
      tanggal: string;
      jumlah: number;
      metode: string;
      no_referensi: string;
      dibatalkan: boolean;
    }>;

    for (const b of daftarBayar) {
      riwayatBayar.push({
        id_bayar: b.id_bayar,
        kode_pesanan: o.kode,
        tanggal: b.tanggal,
        jumlah: Number(b.jumlah),
        metode: b.metode,
        no_referensi: b.no_referensi || "",
        dibatalkan: b.dibatalkan,
      });
    }

    const sudahDibayar = daftarBayar
      .filter((b) => !b.dibatalkan)
      .reduce((acc, b) => acc + Number(b.jumlah), 0);
    const totalTagihan = Number(o.total) + Number(o.ongkir);
    const sisa = Math.max(0, totalTagihan - sudahDibayar);
    const umurHari = Math.max(
      0,
      Math.floor((sekarangMs - new Date(o.tanggal).getTime()) / 86400000)
    );

    const item = {
      id_pesanan: o.id_pesanan,
      kode: o.kode,
      proyek: o.proyek || "",
      tanggal: o.tanggal,
      jatuh_tempo: o.jatuh_tempo || null,
      total_tagihan: totalTagihan,
      sudah_dibayar: sudahDibayar,
      sisa,
      umur_hari: umurHari,
    };

    if (sisa > 0) notaBelumLunas.push(item);
    else notaLunas.push(item);
  }

  riwayatBayar.sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1));

  return (
    <main className="p-4 max-w-2xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href="/kelola/bon"
          className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-lg font-bold text-[#1C1917]">{pelanggan.nama}</h1>
          <p className="text-xs text-stone-500 capitalize">Detail Bon · {pelanggan.tipe}</p>
        </div>
      </div>

      <DetailBonClient
        tokoNama={profil?.nama_toko || "TB Darma"}
        pelanggan={{
          id_pelanggan: pelanggan.id_pelanggan,
          nama: pelanggan.nama,
          no_wa: pelanggan.no_wa || "",
        }}
        notaBelumLunas={notaBelumLunas}
        notaLunas={notaLunas}
        riwayatBayar={riwayatBayar}
      />
    </main>
  );
}