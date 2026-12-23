import Link from "next/link";
import { Plus, ArrowDownToLine, ClipboardCheck, Package } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HalamanBarangDanStok({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter = "semua" } = await searchParams;
  const supabase = await createClient();

  const { data: produkList } = await supabase
    .from("produk")
    .select("*, batch_stok(sisa, tanggal_masuk)")
    .eq("aktif", true)
    .order("nama_produk");

  // Hitung sisa titipan per produk
  const { data: titipanDetail } = await supabase
    .from("detail_pesanan")
    .select("id_produk, jumlah_dasar, pesanan!inner(cara_ambil, status), pengiriman(jumlah_dikirim, surat_jalan!inner(status))")
    .eq("pesanan.cara_ambil", "titip")
    .in("pesanan.status", ["disetujui", "selesai"]);

  const petaTitipan: Record<string, number> = {};
  (titipanDetail || []).forEach((d) => {
    const sudahKirim = (d.pengiriman || [])
      .filter((k: { surat_jalan?: { status?: string } | Array<{ status?: string }> }) => {
        const sj = Array.isArray(k.surat_jalan) ? k.surat_jalan[0] : k.surat_jalan;
        return sj?.status !== "batal";
      })
      .reduce((acc: number, k: { jumlah_dikirim: number }) => acc + Number(k.jumlah_dikirim), 0);
    const sisa = Math.max(0, Number(d.jumlah_dasar) - sudahKirim);
    petaTitipan[d.id_produk] = (petaTitipan[d.id_produk] || 0) + sisa;
  });

  const sekarangMs = Date.now();
  const ringkasan = (produkList || []).map((p) => {
    const batches = (p.batch_stok || []) as Array<{ sisa: number; tanggal_masuk: string }>;
    const bisaDijual = batches.reduce((acc, b) => acc + Number(b.sisa), 0);
    const titipan = petaTitipan[p.id_produk] || 0;
    const diGudang = bisaDijual + titipan;
    const habis = bisaDijual <= 0; // termasuk bila stok_minimum = 0
    const menipis = !habis && bisaDijual < Number(p.stok_minimum);
    const adaStokLama =
      !!p.batas_umur_hari &&
      batches.some((b) => {
        if (Number(b.sisa) <= 0) return false;
        const umur = Math.floor((sekarangMs - new Date(b.tanggal_masuk).getTime()) / 86400000);
        return umur > Number(p.batas_umur_hari);
      });

    return { ...p, bisaDijual, titipan, diGudang, habis, menipis, adaStokLama };
  });

  const tersaring = ringkasan.filter((item) => {
    if (filter === "menipis") return item.habis || item.menipis;
    if (filter === "lama") return item.adaStokLama;
    return true;
  });

  return (
    <main className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-[#1C1917]">Barang & Stok</h1>
        <Link
          href="/kelola/barang/baru"
          className="h-11 px-4 rounded-xl bg-[#C2410C] text-white text-sm font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Barang
        </Link>
      </div>

      {/* Pintasan aksi */}
      <div className="grid grid-cols-2 gap-2">
        <Link
          href="/kelola/barang/masuk"
          className="h-12 px-3 rounded-xl bg-white border border-stone-200 flex items-center justify-center gap-2 text-sm font-semibold text-stone-800 hover:bg-stone-50"
        >
          <ArrowDownToLine className="w-4 h-4 text-[#C2410C]" /> Catat Barang Masuk
        </Link>
        <Link
          href="/kelola/barang/opname"
          className="h-12 px-3 rounded-xl bg-white border border-stone-200 flex items-center justify-center gap-2 text-sm font-semibold text-stone-800 hover:bg-stone-50"
        >
          <ClipboardCheck className="w-4 h-4 text-[#C2410C]" /> Hitung Ulang Stok
        </Link>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {[
          { id: "semua", label: `Semua (${ringkasan.length})` },
          { id: "menipis", label: "Habis / Menipis" },
          { id: "lama", label: "Stok Lama" },
        ].map((f) => (
          <Link
            key={f.id}
            href={`/kelola/barang?filter=${f.id}`}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold border ${
              filter === f.id
                ? "bg-[#C2410C] text-white border-[#C2410C]"
                : "bg-white text-stone-700 border-stone-300"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {/* Daftar stok (responsif kartu di HP, tabel geser samping di desktop) */}
      <div className="bg-white border border-stone-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[540px]">
          <thead className="bg-stone-50 border-b border-stone-200 text-xs text-stone-500">
            <tr>
              <th className="p-3">Barang</th>
              <th className="p-3 text-right">Di Gudang</th>
              <th className="p-3 text-right">Titipan</th>
              <th className="p-3 text-right">Bisa Dijual</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {tersaring.map((item) => (
              <tr key={item.id_produk} className="hover:bg-stone-50">
                <td className="p-3">
                  <Link
                    href={`/kelola/barang/${item.id_produk}`}
                    className="flex items-center gap-3 font-semibold text-[#1C1917] hover:text-[#C2410C]"
                  >
                    <div className="w-10 h-10 rounded-lg bg-stone-100 overflow-hidden flex items-center justify-center shrink-0">
                      {item.foto_url ? (
                        <img src={item.foto_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <Package className="w-5 h-5 text-stone-400" />
                      )}
                    </div>
                    <div>
                      <p>{item.nama_produk}</p>
                      <p className="text-xs font-normal text-stone-500">{item.kategori}</p>
                    </div>
                  </Link>
                </td>
                <td className="p-3 text-right angka-uang">
                  {item.diGudang} {item.satuan_dasar}
                </td>
                <td className="p-3 text-right angka-uang text-stone-500">
                  {item.titipan} {item.satuan_dasar}
                </td>
                <td className="p-3 text-right font-bold angka-uang">
                  {item.bisaDijual} {item.satuan_dasar}
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1">
                    {item.habis && (
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-semibold">
                        Habis
                      </span>
                    )}
                    {item.menipis && (
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 text-xs font-semibold">
                        Menipis
                      </span>
                    )}
                    {item.adaStokLama && (
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 text-xs font-semibold">
                        Stok Lama
                      </span>
                    )}
                    {!item.habis && !item.menipis && !item.adaStokLama && (
                      <span className="text-xs text-stone-500">Aman</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}