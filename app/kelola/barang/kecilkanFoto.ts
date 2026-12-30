/** Mengecilkan foto di HP sebelum diunggah: sisi terpanjang 800 piksel dan sekitar 150 KB. Data lokasi di foto ikut hilang. */
export async function kecilkanFoto(file: File): Promise<File | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const skala = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight));
    const k = document.createElement('canvas');
    k.width = Math.max(1, Math.round(img.naturalWidth * skala));
    k.height = Math.max(1, Math.round(img.naturalHeight * skala));
    const g = k.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, k.width, k.height);
    g.drawImage(img, 0, 0, k.width, k.height);
    let hasil: Blob | null = null;
    for (const mutu of [0.8, 0.65, 0.5, 0.35]) {
      hasil = await new Promise<Blob | null>((r) => k.toBlob(r, 'image/webp', mutu));
      // Browser lama tidak bisa membuat WebP, jadi memakai JPEG.
      if (hasil?.type !== 'image/webp') hasil = await new Promise<Blob | null>((r) => k.toBlob(r, 'image/jpeg', mutu));
      if (hasil && hasil.size <= 150_000) break;
    }
    return hasil && new File([hasil], 'foto', { type: hasil.type });
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
