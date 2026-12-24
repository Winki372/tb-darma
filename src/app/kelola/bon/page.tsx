import Link from "next/link";
import { ChevronRight, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HalamanDaftarBon() {
  const supabase = await createClient();

  const { data: pesananBon } = await supabase
    .from("pesanan")
    .select(
      "id_pesanan, id_pelanggan, kode, tanggal, jatuh_tempo, total, ongkir, status, pelanggan(nama, no_wa, tipe), pembayaran(jumlah, dibatalkan)"
    )
    .eq("metode_bayar", "bon")
    .in("status", ["disetujui", "selesai"])
    .order("tanggal", { ascending: true });

  const sekarangMs = Date.now();
  const rekapMap = new Map<
    string,
    {
      id_pelanggan: string;
      nama: string;
      no_wa: string;
      tipe: string;
      totalSisa: number;
      jumlahNota: number;
      umurTerlama: number;
      jatuhTempoTerdekat: string | null;
      lewatJatuhTempoHari: number;
    }
  >();

  for (const o of pesananBon || []) {
    const dibayar = (o.pembayaran || [])
      .filter((b: { dibatalkan: boolean }) => !b.dibatalkan)
      .reduce((acc: number, b: { jumlah: number }) => acc + Number(b.jumlah), 0);

    const sisa = Math.max(0, Number(o.total) + Number(o.ongkir) - dibayar);
    if (sisa <= 0) continue;

    const pel = Array.isArray(o.pelanggan) ? o.pelanggan[0] : o.pelanggan;
    const umurHari = Math.max(
      0,
      Math.floor((sekarangMs - new Date(o.tanggal).getTime()) / 86400000)
    );
    const lewatHari = o.jatuh_tempo
      ? Math.max(0, Math.floor((sekarangMs - new Date(o.jatuh_tempo).getTime()) / 86400000))
      : 0;

    const ada = rekapMap.get(o.id_pelanggan);
    if (ada) {
      ada.totalSisa += sisa;
      ada.jumlahNota += 1;
      ada.umurTerlama = Math.max(ada.umurTerlama, umurHari);
      ada.lewatJatuhTempoHari = Math.max(ada.lewatJatuhTempoHari, lewatHari);
      if (
        o.jatuh_tempo &&
        (!ada.jatuhTempoTerdekat || o.jatuh_tempo < ada.jatuhTempoTerdekat)
      ) {
        ada.jatuhTempoTerdekat = o.jatuh_tempo;
      }
    } else {
      rekapMap.set(o.id_pelanggan, {
        id_pelanggan: o.id_pelanggan,
        nama: pel?.nama || "Pelanggan",
        no_wa: pel?.no_wa || "",
        tipe: pel?.tipe || "perorangan",
        totalSisa: sisa,
        jumlahNota: 1,
        umurTerlama: umurHari,
        jatuhTempoTerdekat: o.jatuh_tempo || null,
        lewatJatuhTempoHari: lewatHari,
      });
    }
  }

  // Urutkan bon paling lama (merah) di atas
  const daftar = Array.from(rekapMap.values()).sort(
    (a, b) => b.umurTerlama - a.umurTerlama || b.totalSisa - a.totalSisa
  );

  const totalPiutang = daftar.reduce((acc, d) => acc + d.totalSisa, 0);
  const jumlahMerah = daftar.filter((d) => d.umurTerlama >= 14).length;

  return (
    <main className="p-4 max-w-3xl mx-auto space-y-4">
      <h1 className="text-xl font-bold text-[#1C1917]">Bon & Piutang Pelanggan</h1>

      {/* Ringkasan piutang */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white border border-stone-200 rounded-2xl p-4">
          <p className="text-xs text-stone-500">Total Bon Belum Lunas</p>
          <p className="text-xl font-bold text-[#C2410C] angka-uang mt-1">
            {formatRupiah(totalPiutang)}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">{daftar.length} pelanggan aktif</p>
        </div>
        <div className="bg-white border border-stone-200 rounded-2xl p-4">
          <p className="text-xs text-stone-500">Bon Lama (≥14 hari)</p>
          <p className={`text-xl font-bold angka-uang mt-1 ${jumlahMerah > 0 ? "text-red-600" : "text-stone-700"}`}>
            {jumlahMerah} orang
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">Perlu segera ditagih</p>
        </div>
      </section>

      {/* Legenda ambang warna */}
      <div className="flex flex-wrap gap-3 text-xs text-stone-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> &lt;14 hari (Oranye)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> ≥14 hari (Merah)
        </span>
      </div>

      {/* Daftar pelanggan yang punya bon */}
      {daftar.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 text-center text-sm text-stone-500">
          Alhamdulillah, saat ini tidak ada bon yang belum lunas.
        </div>
      ) : (
        <div className="space-y-2.5">
          {daftar.map((d) => {
            const merah = d.umurTerlama >= 14;
            return (
              <Link
                key={d.id_pelanggan}
                href={`/kelola/bon/${d.id_pelanggan}`}
                className={`block bg-white border rounded-2xl p-4 transition-colors ${
                  merah
                    ? "border-red-200 hover:border-red-400"
                    : "border-orange-200 hover:border-[#C2410C]"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#1C1917]">{d.nama}</p>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          merah
                            ? "bg-red-100 text-red-700"
                            : "bg-orange-100 text-orange-800"
                        }`}
                      >
                        {merah && <AlertCircle className="w-3 h-3" />}
                        {d.umurTerlama} hari
                      </span>
                    </div>
                    <p className="text-xs text-stone-500">
                      {d.jumlahNota} nota belum lunas
                      {d.jatuhTempoTerdekat ? ` · Tempo terdekat ${d.jatuhTempoTerdekat}` : ""}
                      {d.lewatJatuhTempoHari > 0
                        ? ` (lewat ${d.lewatJatuhTempoHari} hari)`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <p
                      className={`text-base font-bold angka-uang ${
                        merah ? "text-red-600" : "text-[#C2410C]"
                      }`}
                    >
                      {formatRupiah(d.totalSisa)}
                    </p>
                    <ChevronRight className="w-4 h-4 text-stone-400" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}