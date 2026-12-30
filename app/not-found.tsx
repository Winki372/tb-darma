import Link from 'next/link';
import { Kotak, Layar, Luar } from '@/komponen/Dasar';

export default function TidakAda() {
  return (
    <Luar><Layar judul="Tidak ditemukan">
      <Kotak c="mut" b="Halaman tidak ditemukan">Link mungkin salah ketik atau datanya sudah tidak ada.</Kotak>
      <Link className="btn sec" href="/">Kembali ke halaman depan</Link>
    </Layar></Luar>
  );
}
