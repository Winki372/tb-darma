import 'server-only';
import { revalidatePath, updateTag } from 'next/cache';

/** Dipanggil setelah pemilik menyimpan sesuatu, supaya semua layar /kelola memakai data terbaru. */
export function segarkan(website = false) {
  if (website) updateTag('katalog');
  revalidatePath('/kelola', 'layout');
}
