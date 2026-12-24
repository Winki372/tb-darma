export interface ItemKeranjang {
  id_produk: string;
  nama_produk: string;
  id_satuan: string;
  nama_satuan: string;
  isi_satuan_dasar: number;
  harga_jual: number;
  jumlah: number;
  catatan: string;
  foto_url?: string | null;
}

const KEY = "tb_darma_keranjang_v1";

export function bacaKeranjang(): ItemKeranjang[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function simpanKeranjang(items: ItemKeranjang[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("keranjang-berubah"));
}

export function tambahKeKeranjang(baru: ItemKeranjang): ItemKeranjang[] {
  const items = bacaKeranjang();
  const idx = items.findIndex(
    (x) =>
      x.id_produk === baru.id_produk &&
      x.id_satuan === baru.id_satuan &&
      (x.catatan || "").trim() === (baru.catatan || "").trim()
  );
  if (idx >= 0) {
    items[idx].jumlah += baru.jumlah;
    items[idx].harga_jual = baru.harga_jual;
  } else {
    items.push(baru);
  }
  simpanKeranjang(items);
  return items;
}

export function kosongkanKeranjang(): void {
  simpanKeranjang([]);
}