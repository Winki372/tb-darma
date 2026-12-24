"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Wallet,
  Package,
  BarChart3,
  TrendingUp,
  Users,
  Store,
  ExternalLink,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { logoutPemilik } from "@/app/kelola/login/actions";

const DAFTAR_MENU = [
  {
    href: "/kelola/bon",
    label: "Bon & Pembayaran",
    desc: "Catat piutang dan tagih bon pelanggan",
    icon: Wallet,
  },
  {
    href: "/kelola/barang",
    label: "Barang & Stok",
    desc: "Daftar stok, barang masuk, opname",
    icon: Package,
  },
  {
    href: "/kelola/laporan",
    label: "Laporan",
    desc: "Penjualan, untung kotor, barang terlaris",
    icon: BarChart3,
  },
  {
    href: "/kelola/barang",
    label: "Perkiraan Penjualan",
    desc: "Pilih barang untuk lihat forecasting",
    icon: TrendingUp,
  },
  {
    href: "/kelola/pelanggan",
    label: "Pelanggan",
    desc: "Data mandor, tukang, perorangan",
    icon: Users,
  },
  {
    href: "/kelola/profil",
    label: "Profil Toko",
    desc: "Jam buka, mode libur, ukuran struk",
    icon: Store,
  },
  {
    href: "/",
    label: "Lihat Website seperti Pembeli",
    desc: "Buka halaman depan toko",
    icon: ExternalLink,
  },
];

export default function HalamanMenuLainnya() {
  const [tanyaKeluar, setTanyaKeluar] = useState(false);

  return (
    <main className="p-4 pb-24 md:pb-8 max-w-xl mx-auto space-y-4">
      <h1 className="text-xl font-bold text-[#1C1917]">Menu Lainnya</h1>

      <div className="bg-white border border-stone-200 rounded-2xl divide-y divide-stone-100 overflow-hidden">
        {DAFTAR_MENU.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.label}
              href={m.href}
              className="p-4 flex items-center justify-between gap-3 hover:bg-stone-50"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#C2410C] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1C1917]">{m.label}</p>
                  <p className="text-xs text-stone-500">{m.desc}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
            </Link>
          );
        })}
      </div>

      {/* Tombol Keluar dengan konfirmasi */}
      {!tanyaKeluar ? (
        <button
          type="button"
          onClick={() => setTanyaKeluar(true)}
          className="w-full h-12 rounded-xl border border-red-200 bg-white text-red-700 font-semibold flex items-center justify-center gap-2 hover:bg-red-50 cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Keluar dari Akun Pemilik
        </button>
      ) : (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 space-y-3">
          <p className="text-sm font-semibold text-red-900">Yakin ingin keluar?</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTanyaKeluar(false)}
              className="h-11 rounded-xl bg-white border border-stone-300 text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <form action={logoutPemilik}>
              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-red-600 text-white text-sm font-semibold cursor-pointer"
              >
                Ya, Keluar
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}