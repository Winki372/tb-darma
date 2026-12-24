import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Truck, CheckCircle2, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HalamanDetailTitipan({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: pesanan } = await supabase
    .from("pesanan")
    .select(
      "id_pesanan, kode, proyek, tanggal, alamat_kirim, pelanggan(nama, no_wa), detail_pesanan(id_detail, jumlah, nama_satuan, isi_satuan, jumlah_dasar, produk(nama_produk, satuan_dasar), pengiriman(jumlah_dikirim, surat_jalan(id_sj, no_sj, status)))"
    )
    .eq("id_pesanan", id)
    .single();

  if (!pesanan) notFound();

  const { data: riwayatSj } = await supabase
    .from("surat_jalan")
    .select("id_sj, no_sj, tanggal_kirim, sopir, status, nama_penerima, waktu_terima")
    .eq("id_pesanan", id)
    .order("created_at", { ascending: false });

  const pel = Array.isArray(pesanan.pelanggan) ? pesanan.pelanggan[0] : pesanan.pelanggan;

  let adaSisa = false;
  const barisBarang = (pesanan.detail_pesanan || []).map((d) => {
    const prod = Array.isArray(d.produk) ? d.produk[0] : d.produk;
    const terkirim = (d.pengiriman || [])
      .filter((k: { surat_jalan?: { status?: string } | Array<{ status?: string }> }) => {
        const sj = Array.isArray(k.surat_jalan) ? k.surat_jalan[0] : k.surat_jalan;
        return sj?.status !== "batal";
      })
      .reduce((acc: number, k: { jumlah_dikirim: number }) => acc + Number(k.jumlah_dikirim), 0);

    const totalDasar = Number(d.jumlah_dasar);
    const sisa = Math.max(0, totalDasar - terkirim);
    if (sisa > 0) adaSisa = true;
    return {
      id_detail: d.id_detail,
      nama_produk: prod?.nama_produk || "Barang",
      satuan_dasar: prod?.satuan_dasar || "",
      totalDasar,
      terkirim,
      sisa,
      persen: totalDasar > 0 ? Math.min(100, Math.round((terkirim / totalDasar) * 100)) : 100,
    };
  });

  return (
    <main className="p-4 max-w-2xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href="/kelola/kiriman?tab=titipan"
          className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-lg font-bold text-[#1C1917]">Detail Titipan</h1>
          <p className="text-xs text-stone-500">
            {pel?.nama || "Pelanggan"} · {pesanan.kode}
            {pesanan.proyek ? ` · ${pesanan.proyek}` : ""}
          </p>
        </div>
      </div>

      {/* Ringkasan sisa barang */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#1C1917]">Progres Pengiriman Barang</h2>
        <div className="space-y-3">
          {barisBarang.map((b) => (
            <div key={b.id_detail} className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-[#1C1917]">{b.nama_produk}</p>
                <span
                  className={`text-xs font-bold angka-uang ${
                    b.sisa > 0 ? "text-[#C2410C]" : "text-green-700"
                  }`}
                >
                  {b.sisa > 0 ? `Sisa ${b.sisa} ${b.satuan_dasar}` : "Terkirim semua"}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-stone-100 overflow-hidden">
                <div
                  className={`h-full rounded-full ${b.sisa > 0 ? "bg-[#C2410C]" : "bg-[#16A34A]"}`}
                  style={{ width: `${b.persen}%` }}
                />
              </div>
              <p className="text-[11px] text-stone-500 angka-uang">
                Terkirim {b.terkirim} dari {b.totalDasar} {b.satuan_dasar}
              </p>
            </div>
          ))}
        </div>

        {adaSisa && (
          <Link
            href={`/kelola/kiriman/buat?pesanan=${pesanan.id_pesanan}`}
            className="w-full h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold flex items-center justify-center gap-2 mt-2"
          >
            <Truck className="w-4 h-4" /> Buat Surat Jalan Kirim Sisa
          </Link>
        )}
      </section>

      {/* Riwayat surat jalan */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#1C1917]">Riwayat Surat Jalan</h2>
        {!riwayatSj || riwayatSj.length === 0 ? (
          <p className="text-sm text-stone-500">Belum ada pengiriman untuk titipan ini.</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {riwayatSj.map((sj) => (
              <Link
                key={sj.id_sj}
                href={`/kelola/kiriman/${sj.id_sj}`}
                className="py-3 flex items-center justify-between gap-2 hover:bg-stone-50 -mx-2 px-2 rounded-xl"
              >
                <div>
                  <p className="font-mono text-sm font-bold text-[#1C1917]">{sj.no_sj}</p>
                  <p className="text-xs text-stone-500">
                    Kirim {sj.tanggal_kirim}
                    {sj.sopir ? ` · ${sj.sopir}` : ""}
                  </p>
                </div>
                {sj.status === "diterima" ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-800 text-xs font-semibold">
                    <CheckCircle2 className="w-3 h-3" /> Diterima
                  </span>
                ) : sj.status === "batal" ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-stone-200 text-stone-700 text-xs font-semibold">
                    <XCircle className="w-3 h-3" /> Batal
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 text-xs font-semibold">
                    <Truck className="w-3 h-3" /> Dikirim
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}