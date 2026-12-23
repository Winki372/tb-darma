"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  ClipboardList,
  Truck,
  Wallet,
  Menu,
  Package,
  BarChart3,
  Users,
  Store,
  ShoppingCart,
} from "lucide-react";

const MENU_BAWAH = [
  { href: "/kelola", label: "Beranda", icon: Home, exact: true },
  { href: "/kelola/pesanan", label: "Pesanan", icon: ClipboardList },
  { href: "/kelola/kiriman", label: "Kiriman", icon: Truck },
  { href: "/kelola/bon", label: "Bon", icon: Wallet },
  { href: "/kelola/lainnya", label: "Lainnya", icon: Menu },
];

const SIDEBAR_GRUP = [
  {
    judul: "Operasional",
    item: [
      { href: "/kelola", label: "Beranda", icon: Home, exact: true },
      { href: "/kelola/kasir", label: "Catat Penjualan", icon: ShoppingCart },
      { href: "/kelola/pesanan", label: "Pesanan", icon: ClipboardList },
      { href: "/kelola/kiriman", label: "Kiriman & Surat Jalan", icon: Truck },
    ],
  },
  {
    judul: "Stok & Belanja",
    item: [{ href: "/kelola/barang", label: "Barang & Stok", icon: Package }],
  },
  {
    judul: "Keuangan & Toko",
    item: [
      { href: "/kelola/bon", label: "Bon & Pembayaran", icon: Wallet },
      { href: "/kelola/laporan", label: "Laporan", icon: BarChart3 },
      { href: "/kelola/pelanggan", label: "Pelanggan", icon: Users },
      { href: "/kelola/profil", label: "Profil Toko", icon: Store },
      { href: "/kelola/lainnya", label: "Menu Lainnya", icon: Menu },
    ],
  },
];

export default function KelolaShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/kelola/login") {
    return <>{children}</>;
  }

  const isAktif = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="min-h-screen bg-[#FAFAF9] md:flex">
      {/* Sidebar kiri untuk tablet & laptop */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 bg-white border-r border-stone-200 p-4 overflow-y-auto">
        <div className="px-2 pb-4 border-b border-stone-200">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C2410C]">
            Kelola Toko
          </p>
          <p className="text-lg font-bold text-[#1C1917]">TB Darma</p>
        </div>

        <nav className="mt-4 space-y-5 flex-1">
          {SIDEBAR_GRUP.map((grup) => (
            <div key={grup.judul}>
              <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                {grup.judul}
              </p>
              <div className="space-y-1">
                {grup.item.map((m) => {
                  const Icon = m.icon;
                  const aktif = isAktif(m.href, m.exact);
                  return (
                    <Link
                      key={m.href}
                      href={m.href}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        aktif
                          ? "bg-orange-50 text-[#C2410C]"
                          : "text-stone-700 hover:bg-stone-100"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{m.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <Link
          href="/"
          className="mt-4 text-center text-xs font-medium text-stone-500 hover:text-[#C2410C] py-2 border-t border-stone-200"
        >
          Lihat Website Pembeli →
        </Link>
      </aside>

      {/* Konten utama */}
      <div className="flex-1 md:pl-64 pb-24 md:pb-8">
        <div className="max-w-5xl mx-auto">{children}</div>
      </div>

      {/* Navigasi bawah 5 menu untuk HP */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-stone-200 z-40">
        <div className="grid grid-cols-5 h-16">
          {MENU_BAWAH.map((m) => {
            const Icon = m.icon;
            const aktif = isAktif(m.href, m.exact);
            return (
              <Link
                key={m.href}
                href={m.href}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  aktif ? "text-[#C2410C]" : "text-stone-500"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{m.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}