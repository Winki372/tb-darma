import Link from "next/link";
import { ChevronLeft, Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import BuatSuratJalanClient from "./BuatSuratJalanClient";

export const dynamic = "force-dynamic";

export default async function HalamanBuatSuratJalan({
  searchParams,
}: {
  searchParams: Promise<{ pesanan?: string }>;
}) {
  const { pesanan: idPesanan } = await searchParams;
  const supabase = await createClient();

  // Jika belum memilih pesanan, tampilkan daftar pesanan titip/diantar yang masih ada sisa
  if (!idPesanan) {
    const { data: kandidat } = await supabase
      .from("pesanan")
      .select(
        "id_pesanan, kode, proyek, cara_ambil, pelanggan(nama), detail_pesanan(jumlah_dasar, pengiriman(jumlah_dikirim, surat_jalan(status)))"
      )
      .in("cara_ambil", ["titip", "diantar"])
      .in("status", ["disetujui", "selesai"])
      .order("tanggal", { ascending: false });

    const siapPilih = (kandidat || []).filter((p) =>
      (p.detail_pesanan || []).some((d) => {
        const sudah = (d.pengiriman || [])
          .filter((k: { surat_jalan?: { status?: string } | Array<{ status?: string }> }) => {
            const sj = Array.isArray(k.surat_jalan) ? k.surat_jalan[0] : k.surat_jalan;
            return sj?.status !== "batal";
          })
          .reduce((acc: number, k: { jumlah_dikirim: number }) => acc + Number(k.jumlah_dikirim), 0);
        return Number(d.jumlah_dasar) - sudah > 0;
      })
    );

    return (
      <main className="p-4 max-w-xl mx-auto space-y-4">
        <div className="flex items-center gap-2">
          <Link
            href="/kelola/kiriman"
            className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold text-[#1C1917]">Pilih Pesanan untuk Dikirim</h1>
        </div>

        {siapPilih.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-6 text-center text-sm text-stone-500">
            Semua pesanan diantar & titipan sudah habis dikirim.
          </div>
        ) : (
          <div className="space-y-2.5">
            {siapPilih.map((p) => {
              const pel = Array.isArray(p.pelanggan) ? p.pelanggan[0] : p.pelanggan;
              return (
                <Link
                  key={p.id_pesanan}
                  href={`/kelola/kiriman/buat?pesanan=${p.id_pesanan}`}
                  className="bg-white border border-stone-200 hover:border-[#C2410C] rounded-2xl p-4 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-bold text-[#1C1917]">
                      {pel?.nama || "Pembeli"} {p.proyek ? `· ${p.proyek}` : ""}
                    </p>
                    <p className="text-xs font-mono text-stone-500 capitalize">
                      {p.kode} · {p.cara_ambil}
                    </p>
                  </div>
                  <Truck className="w-5 h-5 text-[#C2410C]" />
                </Link>
              );
            })}
          </div>
        )}
      </main>
    );
  }

  const { data: pesanan } = await supabase
    .from("pesanan")
    .select(
      "id_pesanan, kode, proyek, cara_ambil, alamat_kirim, pelanggan(nama), detail_pesanan(id_detail, nama_satuan, isi_satuan, jumlah, jumlah_dasar, produk(nama_produk, satuan_dasar), pengiriman(jumlah_dikirim, surat_jalan(status)))"
    )
    .eq("id_pesanan", idPesanan)
    .single();

  if (!pesanan) {
    return (
      <main className="p-4 max-w-xl mx-auto space-y-4">
        <p className="text-sm text-red-600">Pesanan tidak ditemukan.</p>
        <Link href="/kelola/kiriman" className="text-sm text-[#C2410C] underline">
          Kembali ke Kiriman
        </Link>
      </main>
    );
  }

  const pel = Array.isArray(pesanan.pelanggan) ? pesanan.pelanggan[0] : pesanan.pelanggan;
  const items = (pesanan.detail_pesanan || []).map((d) => {
    const prod = Array.isArray(d.produk) ? d.produk[0] : d.produk;
    const sudah = (d.pengiriman || [])
      .filter((k: { surat_jalan?: { status?: string } | Array<{ status?: string }> }) => {
        const sj = Array.isArray(k.surat_jalan) ? k.surat_jalan[0] : k.surat_jalan;
        return sj?.status !== "batal";
      })
      .reduce((acc: number, k: { jumlah_dikirim: number }) => acc + Number(k.jumlah_dikirim), 0);
    const totalDasar = Number(d.jumlah_dasar);

    return {
      id_detail: d.id_detail,
      nama_produk: prod?.nama_produk || "Barang",
      nama_satuan: d.nama_satuan,
      isi_satuan: Number(d.isi_satuan),
      jumlah_beli: Number(d.jumlah),
      satuan_dasar: prod?.satuan_dasar || "",
      total_dasar: totalDasar,
      sudah_kirim: sudah,
      sisa: Math.max(0, totalDasar - sudah),
    };
  });

  return (
    <main className="p-4 max-w-2xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href="/kelola/kiriman"
          className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-lg font-bold text-[#1C1917]">Buat Surat Jalan</h1>
      </div>

      <BuatSuratJalanClient
        pesanan={{
          id_pesanan: pesanan.id_pesanan,
          kode: pesanan.kode,
          nama_pelanggan: pel?.nama || "Pembeli",
          proyek: pesanan.proyek || "",
          cara_ambil: pesanan.cara_ambil,
          alamat_kirim: pesanan.alamat_kirim || "",
        }}
        items={items}
      />
    </main>
  );
}