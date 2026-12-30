'use client';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { kabar } from '@/komponen/Kabar';

type Titik = { lat: number; lng: number };
const NOMINATIM = 'https://nominatim.openstreetmap.org';

// Aturan Nominatim: maksimal 1 permintaan per detik dan tidak boleh mencari otomatis saat mengetik.
let terakhir = 0;
async function tanyaAlamat(jalur: string) {
  const tunggu = terakhir + 1100 - Date.now();
  terakhir = Math.max(Date.now(), terakhir + 1100);
  if (tunggu > 0) await new Promise((r) => setTimeout(r, tunggu));
  const r = await fetch(`${NOMINATIM}/${jalur}&format=json&accept-language=id`);
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}
const pin = (jenis: string, isi: string) => L.divIcon({ className: '', html: `<span class="lp ${jenis}"><b>${isi}</b></span>`, iconSize: [30, 30], iconAnchor: [15, 36] });
const singkat = (nama: string) => nama.split(',').slice(0, 4).join(',').trim().slice(0, 250);

export default function Peta({ toko, titik, alamat, ubah }: {
  toko: Titik; titik: Titik | null; alamat: string; ubah: (x: { lat?: number; lng?: number; alamat?: string }) => void;
}) {
  const wadah = useRef<HTMLDivElement>(null);
  const peta = useRef<L.Map | null>(null);
  const penanda = useRef<{ pin: L.Marker; garis: L.Polyline } | null>(null);
  const otomatis = useRef(''); // alamat terakhir yang diisi dari peta; kalau pembeli mengubahnya, tidak ditimpa
  const kini = useRef({ alamat, titik });
  kini.current = { alamat, titik };
  const [cari, setCari] = useState('');
  const [mencari, setMencari] = useState(false);

  function pilih(t: Titik, nama?: string) {
    const bolehIsi = !kini.current.alamat.trim() || kini.current.alamat === otomatis.current;
    if (nama || bolehIsi) {
      otomatis.current = nama ?? `Titik peta ${t.lat.toFixed(5)}, ${t.lng.toFixed(5)}`;
      ubah({ lat: t.lat, lng: t.lng, alamat: otomatis.current });
    } else ubah({ lat: t.lat, lng: t.lng });
    if (nama || !bolehIsi) return;
    tanyaAlamat(`reverse?zoom=18&lat=${t.lat}&lon=${t.lng}`).then((j) => {
      const k = kini.current;
      if (!j?.display_name || k.titik?.lat !== t.lat || k.alamat !== otomatis.current) return;
      otomatis.current = singkat(j.display_name);
      ubah({ alamat: otomatis.current });
    }).catch(() => { /* alamat tetap bisa diketik sendiri */ });
  }
  const pilihTerbaru = useRef(pilih);
  pilihTerbaru.current = pilih;

  useEffect(() => {
    const m = L.map(wadah.current!, { zoomAnimation: false, fadeAnimation: false }).setView([toko.lat, toko.lng], 13);
    let gagal = 0;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' })
      .on('tileerror', () => { if (++gagal === 4) kabar('Gambar peta belum termuat. Titik tetap bisa dipilih.'); }).addTo(m);
    L.marker([toko.lat, toko.lng], { icon: pin('s', 'TB'), keyboard: false }).addTo(m);
    m.on('click', (e) => pilihTerbaru.current({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }));
    peta.current = m;
    return () => { m.remove(); peta.current = null; penanda.current = null; };
  }, [toko.lat, toko.lng]);

  useEffect(() => {
    const m = peta.current;
    if (!m || !titik) return;
    const garis: L.LatLngTuple[] = [[toko.lat, toko.lng], [titik.lat, titik.lng]];
    if (penanda.current) {
      penanda.current.pin.setLatLng(garis[1]);
      penanda.current.garis.setLatLngs(garis);
      return;
    }
    const p = L.marker(garis[1], { icon: pin('d', ''), draggable: true }).addTo(m);
    p.on('dragend', () => { const { lat, lng } = p.getLatLng(); pilihTerbaru.current({ lat: +lat.toFixed(6), lng: +lng.toFixed(6) }); });
    penanda.current = { pin: p, garis: L.polyline(garis, { color: '#C2410C', weight: 2, dashArray: '6 6' }).addTo(m) };
  }, [titik, toko.lat, toko.lng]);

  const lihat = (t: Titik) => peta.current?.fitBounds([[toko.lat, toko.lng], [t.lat, t.lng]], { padding: [40, 40], maxZoom: 15 });

  async function cariAlamat() {
    if (!cari.trim()) return kabar('Ketik nama jalan atau tempat dulu.');
    setMencari(true);
    try {
      // Nama jalan yang sama ada di banyak kota, jadi daerah sekitar toko (±40 km) didahulukan.
      const sekitar = [toko.lng - 0.36, toko.lat + 0.36, toko.lng + 0.36, toko.lat - 0.36].map((n) => n.toFixed(4)).join(',');
      const j = await tanyaAlamat(`search?limit=1&countrycodes=id&viewbox=${sekitar}&q=${encodeURIComponent(cari.trim())}`);
      if (!j.length) return kabar('Alamat tidak ditemukan. Klik langsung di peta.');
      const t = { lat: +Number(j[0].lat).toFixed(6), lng: +Number(j[0].lon).toFixed(6) };
      pilih(t, singkat(j[0].display_name));
      lihat(t);
    } catch { kabar('Pencarian alamat sedang tidak bisa dipakai. Klik langsung di peta.'); } finally { setMencari(false); }
  }
  function lokasiSaya() {
    if (!navigator.geolocation) return kabar('HP ini tidak bisa membaca lokasi. Klik langsung di peta.');
    kabar('Mencari lokasi HP…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { const t = { lat: +coords.latitude.toFixed(6), lng: +coords.longitude.toFixed(6) }; pilih(t); lihat(t); },
      () => kabar('Lokasi tidak diizinkan. Klik langsung di peta.'), { enableHighAccuracy: true, timeout: 10000 });
  }

  return (
    <>
      <div className="inrow">
        <input className="in" aria-label="Cari alamat" placeholder="Cari alamat atau nama jalan" enterKeyHint="search" value={cari} maxLength={120}
          onChange={(e) => setCari(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') cariAlamat(); }} />
        <button type="button" className="btn sec" onClick={cariAlamat} disabled={mencari}>{mencari ? '…' : 'Cari'}</button>
      </div>
      <button type="button" className="btn sec sm" onClick={lokasiSaya}>
        <svg className="ik" aria-hidden="true"><use href="/ikon.svg#pin" /></svg>Gunakan lokasi saya
      </button>
      <div className="amap" ref={wadah} aria-label="Peta lokasi kirim" />
      <p className="mapsrc">Klik peta atau geser pin. Alamat dicari lewat Nominatim (OpenStreetMap).</p>
    </>
  );
}
