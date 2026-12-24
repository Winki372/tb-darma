import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ArrowDownToLine } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NAMA_BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export default async function HalamanForecastBarang({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: produk } = await supabase
    .from("produk")
    .select("*, batch_stok(sisa)")
    .eq("id_produk", id)
    .single();
  if (!produk) notFound();

  const stokBisaDijual = (produk.batch_stok || []).reduce(
    (acc: number, b: { sisa: number }) => acc + Number(b.sisa),
    0
  );

  // Bangun 6 bulan penuh terakhir sebelum bulan berjalan
  const sekarang = new Date();
  const bulanTarget = new Date(sekarang.getFullYear(), sekarang.getMonth(), 1);
  const labelBulanTarget = `${NAMA_BULAN[bulanTarget.getMonth()]} ${bulanTarget.getFullYear()}`;
  const periodeTarget = `${bulanTarget.getFullYear()}-${String(bulanTarget.getMonth() + 1).padStart(2, "0")}`;
  const jumlahHariTarget = new Date(bulanTarget.getFullYear(), bulanTarget.getMonth() + 1, 0).getDate();

  const daftar6Bulan: Array<{ key: string; label: string; total: number }> = [];
  for (let i = 6; i >= 1; i--) {
    const d = new Date(bulanTarget.getFullYear(), bulanTarget.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    daftar6Bulan.push({ key, label: `${NAMA_BULAN[d.getMonth()]}`, total: 0 });
  }

  const awal6Bulan = `${daftar6Bulan[0].key}-01T00:00:00.000Z`;
  const akhir6Bulan = bulanTarget.toISOString();

  const { data: detailJual } = await supabase
    .from("detail_pesanan")
    .select("jumlah_dasar, pesanan!inner(tanggal, status)")
    .eq("id_produk", id)
    .in("pesanan.status", ["disetujui", "selesai"])
    .gte("pesanan.tanggal", awal6Bulan)
    .lt("pesanan.tanggal", akhir6Bulan);

  (detailJual || []).forEach((d) => {
    const pes = Array.isArray(d.pesanan) ? d.pesanan[0] : d.pesanan;
    const key = String(pes?.tanggal || "").slice(0, 7);
    const slot = daftar6Bulan.find((b) => b.key === key);
    if (slot) slot.total += Number(d.jumlah_dasar);
  });

  const bulanAdaData = daftar6Bulan.filter((b) => b.total > 0);
  const cukupWma = bulanAdaData.length >= 3;
  const cukupMape = bulanAdaData.length >= 6;

  // Rumus WMA 3 bulan: (0.5 * t-1) + (0.3 * t-2) + (0.2 * t-3)
  let perkiraan = 0;
  if (cukupWma) {
    const b1 = daftar6Bulan[5].total;
    const b2 = daftar6Bulan[4].total;
    const b3 = daftar6Bulan[3].total;
    perkiraan = Math.round(0.5 * b1 + 0.3 * b2 + 0.2 * b3);
  } else if (bulanAdaData.length > 0) {
    perkiraan = Math.round(
      bulanAdaData.reduce((acc, b) => acc + b.total, 0) / bulanAdaData.length
    );
  }

  // Hitung MAPE 3 bulan terakhir bila ada 6 bulan data penuh
  let mape: number | null = null;
  if (cukupMape) {
    const errPersen: number[] = [];
    for (let idx = 3; idx <= 5; idx++) {
      const aktual = daftar6Bulan[idx].total;
      const ramal =
        0.5 * daftar6Bulan[idx - 1].total +
        0.3 * daftar6Bulan[idx - 2].total +
        0.2 * daftar6Bulan[idx - 3].total;
      if (aktual > 0) errPersen.push((Math.abs(aktual - ramal) / aktual) * 100);
    }
    if (errPersen.length > 0) {
      mape = Number((errPersen.reduce((a, b) => a + b, 0) / errPersen.length).toFixed(1));
    }
  }

  const leadTimeHari = 7;
  const cadangan = Math.max(Number(produk.stok_minimum || 0), 10);
  const jualHarian = perkiraan / jumlahHariTarget;
  const titikPesanUlang = Math.round(jualHarian * leadTimeHari + cadangan);
  const saranBeli = Math.max(0, Math.round(perkiraan + cadangan - stokBisaDijual));

  // Simpan snapshot hasil forecasting ke database
  if (cukupWma) {
    await supabase.from("forecasting").upsert(
      {
        id_produk: id,
        periode: periodeTarget,
        hasil_perkiraan: perkiraan,
        mape,
        saran_beli: saranBeli,
      },
      { onConflict: "id_produk,periode" }
    );
  }

  const maksGrafik = Math.max(1, perkiraan, ...daftar6Bulan.map((b) => b.total));

  return (
    <main className="p-4 max-w-2xl mx-auto space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href={`/kelola/barang/${id}`}
          className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-lg font-bold text-[#1C1917]">Perkiraan Penjualan</h1>
          <p className="text-xs text-stone-500">{produk.nama_produk}</p>
        </div>
      </div>

      {!cukupWma && (
        <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-sm text-orange-900">
          <strong>Belum cukup data:</strong> Perkiraan WMA butuh minimal 3 bulan penuh catatan
          penjualan. Saat ini baru tampil rata-rata sederhana ({perkiraan} {produk.satuan_dasar}).
        </div>
      )}

      {/* Grafik batang 6 bulan penuh terakhir + perkiraan bulan berikutnya */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1C1917]">
            6 Bulan Penuh Terakhir & Perkiraan ({labelBulanTarget})
          </h2>
          {mape !== null && (
            <span className="px-2.5 py-1 rounded-full bg-stone-100 text-xs font-semibold text-stone-700">
              Rata-rata meleset (MAPE): {mape}%
            </span>
          )}
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
          {daftar6Bulan.map((b) => (
            <div key={b.key} className="flex flex-col items-center gap-1 h-full justify-end">
              <span className="text-[11px] font-semibold text-stone-700 angka-uang">{b.total}</span>
              <div
                className="w-full rounded-t-lg bg-stone-300"
                style={{ height: `${Math.max(6, (b.total / maksGrafik) * 100)}%` }}
              />
              <span className="text-[11px] text-stone-500">{b.label}</span>
            </div>
          ))}
          <div className="flex flex-col items-center gap-1 h-full justify-end">
            <span className="text-[11px] font-bold text-[#C2410C] angka-uang">{perkiraan}</span>
            <div
              className="w-full rounded-t-lg bg-[#C2410C]"
              style={{ height: `${Math.max(6, (perkiraan / maksGrafik) * 100)}%` }}
            />
            <span className="text-[11px] font-bold text-[#C2410C]">
              {NAMA_BULAN[bulanTarget.getMonth()]}*
            </span>
          </div>
        </div>
      </section>

      {/* Ringkasan stok & saran beli */}
      <section className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2.5 text-sm">
        <div className="flex justify-between">
          <span className="text-stone-600">Perkiraan {labelBulanTarget}</span>
          <strong className="angka-uang">
            {perkiraan} {produk.satuan_dasar}
          </strong>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-600">Stok bisa dijual saat ini (tanpa titipan)</span>
          <strong className="angka-uang">
            {stokBisaDijual} {produk.satuan_dasar}
          </strong>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-600">Titik pesan ulang (lead time 7 hari + cadangan {cadangan})</span>
          <strong className="angka-uang">
            {titikPesanUlang} {produk.satuan_dasar}
          </strong>
        </div>
        <div className="flex justify-between pt-2 border-t border-stone-200 text-base">
          <span className="font-bold">Saran jumlah beli</span>
          <strong className="text-[#C2410C] angka-uang">
            {saranBeli} {produk.satuan_dasar}
          </strong>
        </div>
      </section>

      <Link
        href={`/kelola/barang/masuk?produk=${id}`}
        className="w-full h-12 rounded-xl bg-[#C2410C] text-white font-semibold flex items-center justify-center gap-2"
      >
        <ArrowDownToLine className="w-4 h-4" /> Catat Barang Masuk
      </Link>
    </main>
  );
}