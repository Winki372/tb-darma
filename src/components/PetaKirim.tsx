"use client";

import { useEffect, useRef, useState } from "react";
import type {
  LeafletMouseEvent,
  Map as LeafletMap,
  Marker as LeafletMarker,
} from "leaflet";
import "leaflet/dist/leaflet.css";

export interface LokasiPeta {
  lat: number;
  lng: number;
  alamat?: string;
}

interface HasilCari {
  display_name: string;
  lat: string;
  lon: string;
}

interface PetaKirimProps {
  lat?: number;
  lng?: number;
  onPilih: (lokasi: LokasiPeta) => void;
}

const DEFAULT_LAT = -7.5569; // Solo / Surakarta area
const DEFAULT_LNG = 110.8283;

export default function PetaKirim({
  lat = DEFAULT_LAT,
  lng = DEFAULT_LNG,
  onPilih,
}: PetaKirimProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<LeafletMarker | null>(null);

  const onPilihRef = useRef(onPilih);
  useEffect(() => {
    onPilihRef.current = onPilih;
  }, [onPilih]);

  const [cari, setCari] = useState("");
  const [hasilCari, setHasilCari] = useState<HasilCari[]>([]);
  const [modeOffline, setModeOffline] = useState(false);
  const [sedangCari, setSedangCari] = useState(false);

  // Inisialisasi peta Leaflet sekali (dynamic import agar aman dari SSR)
  useEffect(() => {
    let dibatalkan = false;
    let mapInstance: LeafletMap | null = null;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;

      const leafletModule = await import("leaflet");
      const L = leafletModule.default;

      if (dibatalkan || !containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current).setView([lat, lng], 15);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);

      const pinIcon = L.divIcon({
        className: "tb-leaflet-pin",
        html: `<div style="width:24px;height:24px;border-radius:9999px;background:#9a3412;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const marker = L.marker([lat, lng], {
        draggable: true,
        icon: pinIcon,
      }).addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onPilihRef.current({ lat: pos.lat, lng: pos.lng });
      });

      map.on("click", (e: LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        onPilihRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
      });

      mapRef.current = map;
      markerRef.current = marker;
      mapInstance = map;
    }

    void initMap();

    return () => {
      dibatalkan = true;
      if (mapInstance) {
        mapInstance.remove();
      }
      mapRef.current = null;
      markerRef.current = null;
    };
    // Sengaja hanya saat mount; sinkronisasi lat/lng ada di effect terpisah
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sinkronkan posisi marker jika lat/lng dari parent berubah
  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([lat, lng]);
    mapRef.current.panTo([lat, lng]);
  }, [lat, lng]);

  // Pencarian alamat (debounced) tanpa setState sinkron di awal effect
  useEffect(() => {
    const query = cari.trim();
    if (modeOffline || query.length < 3) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSedangCari(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            query
          )}&limit=5`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as HasilCari[];
        setHasilCari(data);
      } catch {
        // Abaikan abort / error jaringan sementara
      } finally {
        setSedangCari(false);
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cari, modeOffline]);

  const handleCariChange = (val: string) => {
    setCari(val);
    if (val.trim().length < 3) {
      setHasilCari([]);
    }
  };

  const handleToggleOffline = () => {
    setModeOffline((prev) => {
      const next = !prev;
      if (next) setHasilCari([]);
      return next;
    });
  };

  const daftarHasil = modeOffline || cari.trim().length < 3 ? [] : hasilCari;

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          type="text"
          value={cari}
          onChange={(e) => handleCariChange(e.target.value)}
          placeholder="Cari alamat pengiriman (min. 3 huruf)..."
          className="w-full rounded-lg border px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={handleToggleOffline}
          className="rounded-lg border px-3 py-2 text-xs whitespace-nowrap"
        >
          {modeOffline ? "Mode Offline" : "Online"}
        </button>
      </div>

      {sedangCari && (
        <p className="text-xs text-neutral-500">Mencari alamat...</p>
      )}

      {daftarHasil.length > 0 && (
        <ul className="max-h-40 overflow-y-auto rounded-lg border bg-white text-sm">
          {daftarHasil.map((item, idx) => (
            <li key={`${item.lat}-${item.lon}-${idx}`}>
              <button
                type="button"
                onClick={() => {
                  const nextLat = Number(item.lat);
                  const nextLng = Number(item.lon);
                  setHasilCari([]);
                  setCari(item.display_name);
                  onPilihRef.current({
                    lat: nextLat,
                    lng: nextLng,
                    alamat: item.display_name,
                  });
                }}
                className="w-full px-3 py-2 text-left hover:bg-neutral-100"
              >
                {item.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div
        ref={containerRef}
        className="h-64 w-full overflow-hidden rounded-xl border"
      />
    </div>
  );
}