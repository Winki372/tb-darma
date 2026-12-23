export function formatRupiah(nominal: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Math.round(nominal || 0));
}

export function validasiNomorWA(input: string): { valid: boolean; normalisasi: string; pesan?: string } {
  const bersih = input.replace(/[\s\-().]/g, "");
  if (!bersih) {
    return { valid: false, normalisasi: "", pesan: "Nomor WhatsApp wajib diisi." };
  }
  if (!/^(08|628|\+628)\d+$/.test(bersih)) {
    return { valid: false, normalisasi: "", pesan: "Nomor WhatsApp harus diawali 08, 628, atau +628." };
  }
  const lokal = bersih.startsWith("+62")
    ? "0" + bersih.slice(3)
    : bersih.startsWith("62")
      ? "0" + bersih.slice(2)
      : bersih;

  if (lokal.length < 10 || lokal.length > 14) {
    return { valid: false, normalisasi: "", pesan: "Panjang nomor WhatsApp harus 10 sampai 14 digit." };
  }
  if (/^08(\d)\1{7,}$/.test(lokal)) {
    return { valid: false, normalisasi: "", pesan: "Nomor WhatsApp tidak valid (angka berulang)." };
  }
  return { valid: true, normalisasi: lokal };
}

export function keFormatWaMe(nomorLokal: string): string {
  const bersih = nomorLokal.replace(/\D/g, "");
  if (bersih.startsWith("0")) return "62" + bersih.slice(1);
  if (bersih.startsWith("62")) return bersih;
  return "62" + bersih;
}