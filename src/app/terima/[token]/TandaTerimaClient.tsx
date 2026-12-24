"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, CheckCircle2 } from "lucide-react";
import { simpanTandaTerima } from "./action";

export default function TandaTerimaClient({ token }: { token: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sedangGambarRef = useRef(false);

  const [namaPenerima, setNamaPenerima] = useState("");
  const [sudahGambar, setSudahGambar] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [selesai, setSelesai] = useState(false);

  const siapkanLatarPutih = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#1C1917";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  };

  useEffect(() => {
    siapkanLatarPutih();
  }, []);

  const ambilKoordinat = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const mulaiGambar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = ambilKoordinat(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    sedangGambarRef.current = true;
    setSudahGambar(true);
  };

  const gerakkanGambar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!sedangGambarRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { x, y } = ambilKoordinat(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const hentikanGambar = () => {
    sedangGambarRef.current = false;
  };

  const ulangiTtd = () => {
    siapkanLatarPutih();
    setSudahGambar(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!namaPenerima.trim()) {
      setError("Nama penerima wajib diisi.");
      return;
    }
    if (!sudahGambar || !canvasRef.current) {
      setError("Silakan bubuhkan tanda tangan di kotak yang tersedia.");
      return;
    }
    setLoading(true);
    const dataUrl = canvasRef.current.toDataURL("image/png");
    const res = await simpanTandaTerima(token, namaPenerima, dataUrl);
    setLoading(false);

    if (res.error) {
      setError(res.error);
      return;
    }
    setSelesai(true);
  };

  if (selesai) {
    return (
      <div className="p-5 rounded-2xl bg-green-50 border border-green-200 text-center space-y-2">
        <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" />
        <p className="text-base font-bold text-green-900">Tanda Terima Tersimpan</p>
        <p className="text-xs text-green-800">
          Terima kasih, <strong>{namaPenerima}</strong>. Barang sudah tercatat diterima.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-sm font-semibold text-[#1C1917] block mb-1">
          Nama penerima di lokasi *
        </label>
        <input
          type="text"
          required
          value={namaPenerima}
          onChange={(e) => setNamaPenerima(e.target.value)}
          placeholder="Contoh: Pak Budi (Mandor)"
          className="w-full h-12 px-3 rounded-xl border border-stone-300 bg-white text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-[#1C1917]">Tanda tangan *</label>
          <button
            type="button"
            onClick={ulangiTtd}
            className="text-xs font-semibold text-[#C2410C] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Ulangi
          </button>
        </div>
        <div className="border-2 border-dashed border-stone-300 rounded-2xl overflow-hidden bg-white">
          <canvas
            ref={canvasRef}
            width={600}
            height={240}
            onPointerDown={mulaiGambar}
            onPointerMove={gerakkanGambar}
            onPointerUp={hentikanGambar}
            onPointerLeave={hentikanGambar}
            onPointerCancel={hentikanGambar}
            className="w-full h-44 touch-none cursor-crosshair block"
          />
        </div>
        <p className="text-[11px] text-stone-500">
          Goreskan jari (HP) atau mouse (laptop) di dalam kotak putih di atas.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full h-12 rounded-xl bg-[#16A34A] hover:bg-green-700 disabled:opacity-60 text-white font-semibold cursor-pointer"
      >
        {loading ? "Menyimpan..." : "Konfirmasi Barang Diterima"}
      </button>
    </form>
  );
}