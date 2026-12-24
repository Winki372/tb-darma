import Link from "next/link";
import { Plus, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/format";
import { batalkanPesananLewat24Jam } from "./actions";

export const dynamic = "force-dynamic";

export default async function HalamanDaftarPesanan({
  searchParams,
}: {
  searchParams: Promise<{ sumber?: string; tab?: string }>;
}) {
  const { sumber = "web", tab = "menunggu" } = await searchParams;

  // Lazy-cancel pesanan web > 24 jam saat daftar dibuka
  await batalkanPesananLewat24Jam();

  const supabase = await createClient();

  let query = supabase
    .from("pesanan")
    .select(
      "*, pelanggan(nama, no_wa), detail_pesanan(id_produk, jumlah, jumlah_dasar, nama_satuan, produk(nama_produk)), pembayaran(jumlah, dibatalkan)"
    )
    .eq("sumber", sumber === "toko" ? "toko" : "web");

  if (sumber === "web") {
    if (tab === "menunggu") {
      // Tab Menunggu wajib urut paling lama masuk di atas
      query = query.eq("status", "menunggu").order("tanggal", { ascending: true });
    } else if (tab === "disetujui") {
      query = query.in("status", ["disetujui", "selesai"]).order("tanggal", { ascending: false });
    } else {
      query = query.in("status", ["batal", "ditolak"]).order("tanggal", { ascending: false });
    }
  } else {
    query = query.order("tanggal", { ascending: false });
  }

  const { data: pesananList } = await query;

  // Ambil stok gudang per produk untuk info status stok di kartu pesanan
  const { data: batches } = await supabase.from("batch_stok").select("id_produk, sisa").gt("sisa", 0);
  const petaStok: Record<string, number> = {};
  (batches || []).forEach((b) => {
    petaStok[b.id_produk] = (petaStok[b.id_produk] || 0) + Number(b.sisa);
  });

  const sekarangMs = Date.now();

  return (
    <main className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-[#1C1917]">Pesanan & Penjualan</h1>
        <Link
          href="/kelola/kasir"
          className="h-11 px-4 rounded-xl bg-[#C2410C] text-white text-sm font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Catat Penjualan
        </Link>
      </div>

      {/* Switch sumber: Website vs Toko */}
      <div className="grid grid-cols-2 bg-stone-200/70 p-1 rounded-xl">
        <Link
          href="/kelola/pesanan?sumber=web&tab=menunggu"
          className={`py-2 text-center text-sm font-semibold rounded-lg ${
            sumber === "web" ? "bg-white text-[#C2410C] shadow-xs" : "text-stone-600"
          }`}
        >
          Pesanan Website
        </Link>
        <Link
          href="/kelola/pesanan?sumber=toko"
          className={`py-2 text-center text-sm font-semibold rounded-lg ${
            sumber === "toko" ? "bg-white text-[#C2410C] shadow-xs" : "text-stone-600"
          }`}
        >
          Transaksi Toko
        </Link>
      </div>

      {/* Sub-tab khusus Pesanan Website */}
      {sumber === "web" && (
        <div className="flex gap-2">
          {[
            { id: "menunggu", label: "Menunggu" },
            { id: "disetujui", label: "Disetujui" },
            { id: "batal", label: "Batal / Ditolak" },
          ].map((t) => (
            <Link
              key={t.id}
              href={`/kelola/pesanan?sumber=web&tab=${t.id}`}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold border ${
                tab === t.id
                  ? "bg-[#C2410C] text-white border-[#C2410C]"
                  : "bg-white text-stone-700 border-stone-300"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
      )}

      {/* Daftar kartu pesanan */}
      {!pesananList || pesananList.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 text-center text-sm text-stone-500">
          Belum ada data pada tab ini.
        </div>
      ) : (
        <div className="space-y-3">
          {pesananList.map((o) => {
            const pel = Array.isArray(o.pelanggan) ? o.pelanggan[0] : o.pelanggan;
            const totalTagihan = Number(o.total) + Number(o.ongkir);
            const totalBayar = (o.pembayaran || [])
              .filter((b: { dibatalkan: boolean }) => !b.dibatalkan)
              .reduce((acc: number, b: { jumlah: number }) => acc + Number(b.jumlah), 0);

            const umurJam = (sekarangMs - new Date(o.tanggal).getTime()) / 3600000;
            const hampirBatal = o.status === "menunggu" && umurJam >= 18;
            const sisaJam = Math.max(1, Math.ceil(24 - umurJam));

            let badgeBayar = { teks: "Belum bayar", warna: "bg-orange-100 text-orange-800" };
            if (o.status === "batal" || o.status === "ditolak") {
              badgeBayar = {
                teks: o.status === "ditolak" ? "Ditolak" : "Batal",
                warna: "bg-stone-200 text-stone-700",
              };
            } else if (totalBayar >= totalTagihan && totalTagihan > 0) {
              badgeBayar = { teks: "Lunas", warna: "bg-green-100 text-green-800" };
            } else if (o.metode_bayar === "bon") {
              badgeBayar = { teks: "Bon", warna: "bg-orange-100 text-orange-800" };
            }

            return (
              <div
                key={o.id_pesanan}
                className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#1C1917]">{o.kode}</span>
                      {hampirBatal && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[11px] font-bold">
                          <AlertCircle className="w-3 h-3" /> Hampir batal · sisa {sisaJam} jam
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {new Date(o.tanggal).toLocaleString("id-ID")} · {pel?.nama || "Pembeli"} (
                      {pel?.no_wa || "-"})
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${badgeBayar.warna}`}>
                    {badgeBayar.teks}
                  </span>
                </div>

                {/* Daftar barang + indikator stok gudang */}
                <div className="bg-stone-50 rounded-xl p-3 space-y-1 text-xs">
                  {(o.detail_pesanan || []).map(
                    (
                      d: {
                        id_produk: string;
                        jumlah: number;
                        jumlah_dasar: number;
                        nama_satuan: string;
                        produk?: { nama_produk?: string } | Array<{ nama_produk?: string }>;
                      },
                      idx: number
                    ) => {
                      const prod = Array.isArray(d.produk) ? d.produk[0] : d.produk;
                      const stokGudang = petaStok[d.id_produk] || 0;
                      const kurang = o.status === "menunggu" && stokGudang < Number(d.jumlah_dasar);
                      return (
                        <div key={idx} className="flex items-center justify-between gap-2">
                          <span className="text-stone-800">
                            {prod?.nama_produk || "Barang"} · {d.jumlah} {d.nama_satuan}
                          </span>
                          {kurang && (
                            <span className="text-orange-700 font-semibold">
                              Stok kurang (ada {stokGudang})
                            </span>
                          )}
                        </div>
                      );
                    }
                  )}
                </div>

                <div className="text-xs text-stone-600 space-y-0.5">
                  <p>
                    <strong className="capitalize">{o.cara_ambil}</strong> · Bayar{" "}
                    <strong className="capitalize">{o.metode_bayar}</strong>
                    {o.cara_ambil !== "ambil" && o.alamat_kirim
                      ? ` · ${o.alamat_kirim} (±${o.jarak_km} km)`
                      : ""}
                  </p>
                  {o.catatan && <p className="italic">Catatan: {o.catatan}</p>}
                  {o.alasan_batal && (
                    <p className="text-red-700">Alasan: {o.alasan_batal}</p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                  <div>
                    <p className="text-[11px] text-stone-500">Total tagihan</p>
                    <p className="text-base font-bold text-[#C2410C] angka-uang">
                      {formatRupiah(totalTagihan)}
                    </p>
                  </div>
                  {o.status === "menunggu" ? (
                    <Link
                      href={`/kelola/pesanan/${o.id_pesanan}`}
                      className="h-11 px-4 rounded-xl bg-[#C2410C] text-white text-sm font-semibold inline-flex items-center"
                    >
                      Periksa & Konfirmasi
                    </Link>
                  ) : (
                    <Link
                      href={`/kelola/pesanan/${o.id_pesanan}/nota`}
                      className="h-11 px-4 rounded-xl border border-stone-300 text-stone-800 text-sm font-semibold inline-flex items-center hover:bg-stone-50"
                    >
                      Lihat Detail / Nota
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}