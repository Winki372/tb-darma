'use client';

/** Muncul bila data gagal dimuat, misalnya internet terputus. */
export default function Galat({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="app"><main className="vp"><div className="scr"><div className="bd"><div className="pg narrow">
      <div className="box bad" role="alert"><b>Halaman belum bisa dimuat</b><span>Periksa sambungan internet, lalu coba lagi. Data yang sudah tersimpan tetap aman.</span></div>
      <button className="btn" onClick={() => { reset(); location.reload(); }}>Coba lagi</button>
    </div></div></div></main></div>
  );
}
