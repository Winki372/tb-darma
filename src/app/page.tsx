import { createClient } from "@/lib/supabase/server";
import KatalogClient, { ProdukPublik } from "@/components/KatalogClient";
import { MapPin, Clock, Truck, MessageCircle } from "lucide-react";
import { keFormatWaMe } from "@/lib/format";

export const dynamic = "force-dynamic";

function hitungStatusToko(profil: {
  status_toko: string;
  jam_buka: string;
  jam_tutup: string;
  hari_buka: string[];
}): { label: "Buka" | "Tutup" | "Libur"; warna: string } {
  if (profil.status_toko === "libur") {
    return { label: "Libur", warna: "bg-red-100 text-red-700" };
  }
  if (profil.status_toko === "buka") {
    return { label: "Buka", warna: "bg-green-100 text-green-700" };
  }
  const namaHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const sekarang = new Date();
  const hariIni = namaHari[sekarang.getDay()];
  const jamSekarang = sekarang.toTimeString().slice(0, 5);
  const buka =
    profil.hari_buka.includes(hariIni) &&
    jamSekarang >= profil.jam_buka.slice(0, 5) &&
    jamSekarang <= profil.jam_tutup.slice(0, 5);

  return buka
    ? { label: "Buka", warna: "bg-green-100 text-green-700" }
    : { label: "Tutup", warna: "bg-stone-200 text-stone-700" };
}

export default async function HalamanDepanPembeli() {
  const supabase = await createClient();

  const { data: profil } = await supabase.from("profil_toko").select("*").single();
  const { data: produk } = await supabase
    .from("produk")
    .select(
      "id_produk, nama_produk, kategori, satuan_dasar, foto_url, satuan_produk(id_satuan, nama_satuan, isi_satuan_dasar, harga_jual)"
    )
    .eq("tampil_di_web", true)
    .eq("aktif", true)
    .order("nama_produk");

  const namaToko = profil?.nama_toko || "TB Darma";
  const noWa = profil?.no_wa || "081200001111";
  const status = profil
    ? hitungStatusToko(profil)
    : { label: "Buka" as const, warna: "bg-green-100 text-green-700" };

  return (
    <main className="min-h-screen bg-[#FAFAF9] pb-24">
      <div className="max-w-3xl mx-auto px-4 py-5 space-y-5">
        {/* Header profil toko */}
        <header className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-[#1C1917]">{namaToko}</h1>
              {profil && (
                <p className="text-xs text-stone-500 mt-0.5">
                  Jam buka {profil.jam_buka.slice(0, 5)}–{profil.jam_tutup.slice(0, 5)}
                </p>
              )}
            </div>
            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${status.warna}`}>
              ● {status.label}
            </span>
          </div>
          {profil?.deskripsi && (
            <p className="text-sm text-stone-600 leading-relaxed">{profil.deskripsi}</p>
          )}
        </header>

        {/* Banner mode libur */}
        {status.label === "Libur" && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-800">
            <strong>Toko sedang libur:</strong>{" "}
            {profil?.pesan_libur || "Pesanan tetap dapat dikirim dan diproses saat toko buka kembali."}
          </div>
        )}

        {/* Katalog produk (A1) */}
        <KatalogClient
          produk={(produk as ProdukPublik[]) || []}
          noWaToko={noWa}
          modeBeranda={true}
        />

        {/* Info toko bagian bawah (TANPA tautan /kelola) */}
        <footer className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 text-sm text-stone-700">
          <h2 className="font-bold text-[#1C1917]">Informasi Toko</h2>
          {profil?.alamat && (
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
              <span>{profil.alamat}</span>
            </div>
          )}
          {profil && (
            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
              <span>
                {profil.hari_buka.join(", ")} ({profil.jam_buka.slice(0, 5)}–
                {profil.jam_tutup.slice(0, 5)})
              </span>
            </div>
          )}
          <div className="flex items-start gap-2.5">
            <Truck className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
            <span>Bisa ambil di toko, diantar (ongkir otomatis dari jarak), atau titip kirim bertahap.</span>
          </div>
          <a
            href={`https://wa.me/${keFormatWaMe(noWa)}?text=${encodeURIComponent(
              `Halo ${namaToko}, saya mau tanya bahan bangunan.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white font-semibold flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" /> Chat WA Toko
          </a>
        </footer>
      </div>
    </main>
  );
}