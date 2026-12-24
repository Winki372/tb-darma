import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/format";
import FormTambahPelanggan from "./FormTambahPelanggan";

export const dynamic = "force-dynamic";

export default async function HalamanPelanggan() {
  const supabase = await createClient();

  const { data: pelanggan } = await supabase
    .from("pelanggan")
    .select("*, pesanan(id_pesanan, metode_bayar, status, total, ongkir, pembayaran(jumlah, dibatalkan))")
    .neq("tipe", "umum")
    .order("nama");

  const daftar = (pelanggan || []).map((p) => {
    const pesananSah = (p.pesanan || []).filter(
      (o: { status: string }) => o.status === "disetujui" || o.status === "selesai"
    );
    const sisaBon = pesananSah
      .filter((o: { metode_bayar: string }) => o.metode_bayar === "bon")
      .reduce(
        (
          acc: number,
          o: {
            total: number;
            ongkir: number;
            pembayaran?: Array<{ jumlah: number; dibatalkan: boolean }>;
          }
        ) => {
          const dibayar = (o.pembayaran || [])
            .filter((b) => !b.dibatalkan)
            .reduce((s, b) => s + Number(b.jumlah), 0);
          return acc + Math.max(0, Number(o.total) + Number(o.ongkir) - dibayar);
        },
        0
      );

    return {
      ...p,
      jumlahTransaksi: pesananSah.length,
      sisaBon,
    };
  });

  return (
    <main className="p-4 max-w-3xl mx-auto space-y-4">
      <h1 className="text-xl font-bold text-[#1C1917]">Pelanggan</h1>

      <FormTambahPelanggan />

      <div className="bg-white border border-stone-200 rounded-2xl divide-y divide-stone-100">
        {daftar.length === 0 ? (
          <p className="p-4 text-sm text-stone-500">Belum ada pelanggan terdaftar.</p>
        ) : (
          daftar.map((p) => (
            <Link
              key={p.id_pelanggan}
              href={`/kelola/bon/${p.id_pelanggan}`}
              className="p-4 flex items-center justify-between gap-3 hover:bg-stone-50"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[#1C1917]">{p.nama}</p>
                  <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[11px] capitalize">
                    {p.tipe}
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  {p.no_wa || "Tanpa WA"} · {p.jumlahTransaksi} transaksi
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-stone-500">Sisa bon</p>
                <p
                  className={`text-sm font-bold angka-uang ${
                    p.sisaBon > 0 ? "text-[#C2410C]" : "text-stone-600"
                  }`}
                >
                  {formatRupiah(p.sisaBon)}
                </p>
              </div>
            </Link>
          ))
        )}
      </div>
    </main>
  );
}