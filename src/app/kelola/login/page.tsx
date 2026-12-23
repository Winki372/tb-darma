"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { loginPemilik } from "./actions";

export default function HalamanLoginPemilik() {
  const [state, formAction, isPending] = useActionState(loginPemilik, null);
  const [tampilkanPassword, setTampilkanPassword] = useState(false);

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-[#FAFAF9]">
      <div className="w-full max-w-sm bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C2410C]">
            Halaman Kelola
          </p>
          <h1 className="text-2xl font-bold text-[#1C1917] mt-1">TB Darma</h1>
          <p className="text-sm text-stone-600 mt-1">
            Masuk dengan akun pemilik toko untuk mengelola stok, pesanan, titipan, dan bon.
          </p>
        </div>

        <form action={formAction} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-stone-800 mb-1">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="pemilik@tbdarma.com"
              className="w-full h-12 px-3 rounded-xl border border-stone-300 bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-stone-800 mb-1">
              Kata sandi
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={tampilkanPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                className="w-full h-12 pl-3 pr-11 rounded-xl border border-stone-300 bg-white text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
              />
              <button
                type="button"
                onClick={() => setTampilkanPassword((prev) => !prev)}
                aria-label={tampilkanPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-stone-500 hover:text-stone-800 cursor-pointer"
              >
                {tampilkanPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {state?.error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {state.error}
            </div>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full h-12 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white font-semibold transition-colors cursor-pointer"
          >
            {isPending ? "Memeriksa..." : "Masuk"}
          </button>
        </form>
      </div>
    </main>
  );
}