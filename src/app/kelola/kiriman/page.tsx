import Link from "next/link";
import { Plus, Package, Truck, CheckCircle2, XCircle, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HalamanKiriman({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; status?: string }>;
}) {
  const { tab = "titipan", status = "semua" } = await searchParams;
  const supabase = await createClient();

  // Data pesanan titip & diantar yang sudah disetujui
  const { data: pesananKirim } = await supabase
    .from("pesanan")
    .select(
      "id_pesanan, kode, proyek, tanggal, cara_ambil, alamat_kirim, pelanggan(nama), detail_pesanan(id_detail, jumlah_dasar, produk(nama_produk, satuan_dasar), pengiriman(jumlah_dikirim, surat_jalan(status)))"
    )
    .in("cara_ambil", ["titip", "diantar"])
    .in("status", ["disetujui", "selesai"])
    .order("tanggal", { ascending: false });

  const titipanBelumSelesai: Array<{
    id_pesanan: string;
    kode: string;
    nama_pelanggan: string;
    proyek: string;
    tanggal: string;
    ringkasanSisa: string[];
    totalSisa: number;
  }> = [];

  const diantarBelumKirim: Array<{
    id_pesanan: string;
    kode: string;
    nama_pelanggan: string;
    alamat_kirim: string;
    totalSisa: number;
  }> = [];

  for (const p of pesananKirim || []) {
    const pel = Array.isArray(p.pelanggan) ? p.pelanggan[0] : p.pelanggan;
    let totalSisa = 0;
    const ringkasanSisa: string[] = [];

    for (const d of p.detail_pesanan || []) {
      const prod = Array.isArray(d.produk) ? d.produk[0] : d.produk;
      const sudahKirim = (d.pengiriman || [])
        .filter((k: { surat_jalan?: { status?: string } | Array<{ status?: string }> }) => {
          const sj = Array.isArray(k.surat_jalan) ? k.surat_jalan[0] : k.surat_jalan;
          return sj?.status !== "batal";
        })
        .reduce((acc: number, k: { jumlah_dikirim: number }) => acc + Number(k.jumlah_dikirim), 0);

      const sisa = Math.max(0, Number(d.jumlah_dasar) - sudahKirim);
      if (sisa > 0) {
        totalSisa += sisa;
        ringkasanSisa.push(`${prod?.nama_produk || "Barang"}: sisa ${sisa} ${prod?.satuan_dasar || ""}`);
      }
    }

    if (totalSisa > 0) {
      if (p.cara_ambil === "titip") {
        titipanBelumSelesai.push({
          id_pesanan: p.id_pesanan,
          kode: p.kode,
          nama_pelanggan: pel?.nama || "Pelanggan",
          proyek: p.proyek || "",
          tanggal: p.tanggal,
          ringkasanSisa,
          totalSisa,
        });
      } else {
        diantarBelumKirim.push({
          id_pesanan: p.id_pesanan,
          kode: p.kode,
          nama_pelanggan: pel?.nama || "Pembeli",
          alamat_kirim: p.alamat_kirim || "",
          totalSisa,
        });
      }
    }
  }

  // Daftar surat jalan
  let querySj = supabase
    .from("surat_jalan")
    .select(
      "id_sj, no_sj, tanggal_kirim, sopir, status, nama_penerima, waktu_terima, pesanan(kode, cara_ambil, pelanggan(nama)), pengiriman(jumlah_dikirim)"
    )
    .order("created_at", { ascending: false });

  if (["dikirim", "diterima", "batal"].includes(status)) {
    querySj = querySj.eq("status", status);
  }
  const { data: daftarSj } = await querySj;

  return (
    <main className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-[#1C1917]">Kiriman & Titipan</h1>
        <Link
          href="/kelola/kiriman/buat"
          className="h-11 px-4 rounded-xl bg-[#C2410C] text-white text-sm font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Surat Jalan
        </Link>
      </div>

      {/* Tab utama */}
      <div className="grid grid-cols-2 bg-stone-200/70 p-1 rounded-xl">
        <Link
          href="/kelola/kiriman?tab=titipan"
          className={`py-2 text-center text-sm font-semibold rounded-lg ${
            tab === "titipan" ? "bg-white text-[#C2410C] shadow-xs" : "text-stone-600"
          }`}
        >
          Titipan ({titipanBelumSelesai.length})
        </Link>
        <Link
          href="/kelola/kiriman?tab=sj"
          className={`py-2 text-center text-sm font-semibold rounded-lg ${
            tab === "sj" ? "bg-white text-[#C2410C] shadow-xs" : "text-stone-600"
          }`}
        >
          Surat Jalan
        </Link>
      </div>

      {tab === "titipan" ? (
        <div className="space-y-4">
          {/* Daftar titipan yang masih ada sisa */}
          <section className="space-y-2.5">
            <h2 className="text-sm font-bold text-[#1C1917]">
              Barang Titipan Belum Habis Dikirim
            </h2>
            {titipanBelumSelesai.length === 0 ? (
              <div className="bg-white border border-stone-200 rounded-2xl p-5 text-center text-sm text-stone-500">
                Tidak ada barang titipan yang tersisa di gudang.
              </div>
            ) : (
              titipanBelumSelesai.map((t) => (
                <Link
                  key={t.id_pesanan}
                  href={`/kelola/kiriman/titipan/${t.id_pesanan}`}
                  className="block bg-white border border-stone-200 hover:border-[#C2410C] rounded-2xl p-4 space-y-2 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#1C1917]">
                        {t.nama_pelanggan}
                        {t.proyek ? ` · ${t.proyek}` : ""}
                      </p>
                      <p className="text-xs font-mono text-stone-500">
                        {t.kode} · {new Date(t.tanggal).toLocaleDateString("id-ID")}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-stone-400 shrink-0 mt-1" />
                  </div>
                  <div className="bg-orange-50 border border-orange-100 rounded-xl p-2.5 space-y-0.5 text-xs text-orange-900">
                    {t.ringkasanSisa.map((baris, idx) => (
                      <p key={idx} className="flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5 shrink-0" /> {baris}
                      </p>
                    ))}
                  </div>
                </Link>
              ))
            )}
          </section>

          {/* Pesanan diantar yang belum dibuatkan surat jalan */}
          {diantarBelumKirim.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#1C1917]">
                Pesanan Diantar Menunggu Surat Jalan ({diantarBelumKirim.length})
              </h2>
              {diantarBelumKirim.map((d) => (
                <div
                  key={d.id_pesanan}
                  className="bg-white border border-stone-200 rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1C1917]">
                      {d.nama_pelanggan} ({d.kode})
                    </p>
                    <p className="text-xs text-stone-500 truncate">
                      {d.alamat_kirim || "Alamat diantar"}
                    </p>
                  </div>
                  <Link
                    href={`/kelola/kiriman/buat?pesanan=${d.id_pesanan}`}
                    className="h-10 px-3.5 rounded-xl bg-stone-900 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                  >
                    <Truck className="w-3.5 h-3.5" /> Buat SJ
                  </Link>
                </div>
              ))}
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Filter status Surat Jalan */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { id: "semua", label: "Semua" },
              { id: "dikirim", label: "Dikirim" },
              { id: "diterima", label: "Diterima" },
              { id: "batal", label: "Batal" },
            ].map((f) => (
              <Link
                key={f.id}
                href={`/kelola/kiriman?tab=sj&status=${f.id}`}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold border whitespace-nowrap ${
                  status === f.id
                    ? "bg-[#C2410C] text-white border-[#C2410C]"
                    : "bg-white text-stone-700 border-stone-300"
                }`}
              >
                {f.label}
              </Link>
            ))}
          </div>

          {!daftarSj || daftarSj.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-5 text-center text-sm text-stone-500">
              Belum ada surat jalan pada filter ini.
            </div>
          ) : (
            daftarSj.map((sj) => {
              const pes = Array.isArray(sj.pesanan) ? sj.pesanan[0] : sj.pesanan;
              const pel = Array.isArray(pes?.pelanggan) ? pes?.pelanggan[0] : pes?.pelanggan;
              const jmlItem = (sj.pengiriman || []).length;

              let badge = (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-xs font-semibold">
                  <Truck className="w-3 h-3" /> Dikirim
                </span>
              );
              if (sj.status === "diterima") {
                badge = (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-green-100 text-green-800 text-xs font-semibold">
                    <CheckCircle2 className="w-3 h-3" /> Diterima
                  </span>
                );
              } else if (sj.status === "batal") {
                badge = (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-200 text-stone-700 text-xs font-semibold">
                    <XCircle className="w-3 h-3" /> Batal
                  </span>
                );
              }

              return (
                <Link
                  key={sj.id_sj}
                  href={`/kelola/kiriman/${sj.id_sj}`}
                  className="block bg-white border border-stone-200 hover:border-[#C2410C] rounded-2xl p-4 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-sm font-bold text-[#1C1917]">{sj.no_sj}</p>
                      <p className="text-xs text-stone-600 mt-0.5">
                        {pel?.nama || "Pembeli"} · Nota {pes?.kode || "-"} · {jmlItem} jenis barang
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Tgl kirim: {sj.tanggal_kirim}
                        {sj.sopir ? ` · Sopir: ${sj.sopir}` : ""}
                      </p>
                      {sj.status === "diterima" && sj.nama_penerima && (
                        <p className="text-xs text-green-700 font-medium mt-1">
                          Diterima oleh {sj.nama_penerima}
                        </p>
                      )}
                    </div>
                    {badge}
                  </div>
                </Link>
              );
            })
          )}
        </div>
      )}
    </main>
  );
}