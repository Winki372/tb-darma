"use client";

import { useRef, useState } from "react";
import { tambahPelanggan } from "./actions";

export default function FormTambahPelanggan() {
  const formRef = useRef<HTMLFormElement>(null);
  const [pesan, setPesan] = useState<{ tipe: "ok" | "err"; teks: string } | null>(null);
  const [loading, setLoading] = useState(false);

  return (
    <form
      ref={formRef}
      action={async (fd) => {
        setLoading(true);
        setPesan(null);
        const res = await tambahPelanggan(fd);
        setLoading(false);
        if (res.error) {
          setPesan({ tipe: "err", teks: res.error });
        } else {
          setPesan({ tipe: "ok", teks: "Pelanggan berhasil ditambahkan." });
          formRef.current?.reset();
        }
      }}
      className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3"
    >
      <h2 className="text-sm font-bold text-[#1C1917]">Tambah Pelanggan Baru</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input
          name="nama"
          required
          placeholder="Nama pelanggan *"
          className="h-11 px-3 rounded-xl border border-stone-300 text-sm"
        />
        <input
          name="no_wa"
          type="tel"
          placeholder="No. WA (08 / 628 / +628)"
          className="h-11 px-3 rounded-xl border border-stone-300 text-sm"
        />
        <select
          name="tipe"
          defaultValue="mandor"
          className="h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white"
        >
          <option value="mandor">Mandor</option>
          <option value="tukang">Tukang</option>
          <option value="perorangan">Perorangan</option>
        </select>
      </div>
      {pesan && (
        <p className={`text-xs font-medium ${pesan.tipe === "err" ? "text-red-600" : "text-green-700"}`}>
          {pesan.teks}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="w-full sm:w-auto px-5 h-11 rounded-xl bg-[#C2410C] text-white text-sm font-semibold cursor-pointer"
      >
        {loading ? "Menyimpan..." : "+ Simpan Pelanggan"}
      </button>
    </form>
  );
}