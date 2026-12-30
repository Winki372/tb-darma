import { num } from '@/lib/format';

/** Grafik batang SVG buatan sendiri, tanpa pustaka tambahan supaya ringan. Batang terakhir = perkiraan. */
export default function Grafik({ data }: { data: { label: string; nilai: number }[] }) {
  const [L, T, atas, bawah, kiri] = [600, 250, 24, 212, 40];
  const besar = Math.max(1, ...data.map((d) => d.nilai));
  const langkah = 10 ** Math.floor(Math.log10(besar));
  const maks = Math.ceil(besar / langkah) * langkah;
  const jarak = (L - kiri - 10) / data.length;
  const lebar = Math.min(48, jarak * 0.6);
  const y = (v: number) => bawah - (v / maks) * (bawah - atas);
  return (
    <svg className="chart" viewBox={`0 0 ${L} ${T}`} role="img" aria-label={`Penjualan per bulan: ${data.map((d) => `${d.label} ${num(d.nilai)}`).join(', ')}`} fontFamily="var(--font)">
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <g key={t}><line x1={kiri} x2={L - 6} y1={y(maks * t)} y2={y(maks * t)} stroke="#E7E5E4" /><text x={kiri - 8} y={y(maks * t) + 4} textAnchor="end" fontSize="11" fill="#78716C">{num(Math.round(maks * t))}</text></g>
      ))}
      {data.map((d, i) => {
        const x = kiri + jarak * i + (jarak - lebar) / 2;
        const akhir = i === data.length - 1;
        const warna = akhir ? '#9A3412' : '#57534E';
        return (
          <g key={i} textAnchor="middle" fill={warna} fontWeight={akhir ? 600 : 500}>
            <rect x={x} y={y(d.nilai)} width={lebar} height={bawah - y(d.nilai)} rx="6" fill={akhir ? '#C2410C' : '#D6D3D1'} />
            <text x={x + lebar / 2} y={y(d.nilai) - 7} fontSize="12.5">{num(d.nilai)}</text><text x={x + lebar / 2} y={bawah + 20} fontSize="12">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}
