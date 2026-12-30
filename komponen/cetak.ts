/** Mencetak satu bagian halaman (nota atau surat jalan). Ukuran kertas nota mengikuti panjang isinya. */
export function cetak(id: 'nota' | 'sjdoc', ukuran?: string) {
  const asal = document.getElementById(id);
  if (!asal) return;
  const area = document.createElement('div');
  area.id = 'printArea';
  const salinan = asal.cloneNode(true) as HTMLElement;
  salinan.removeAttribute('id');
  area.appendChild(salinan);
  const gaya = document.createElement('style');
  document.body.appendChild(area);
  document.head.appendChild(gaya);
  const kelas = id === 'nota' ? ['print-nota', 'u' + ukuran] : ['print-sj'];
  document.body.classList.add(...kelas);
  if (id === 'nota') {
    area.classList.add('measure');
    const tinggi = Math.ceil((salinan.getBoundingClientRect().height * 25.4) / 96) + 4;
    area.classList.remove('measure');
    gaya.textContent = `@page{size:${ukuran}mm ${tinggi}mm;margin:0}`;
  } else gaya.textContent = '@page{size:A4 portrait;margin:12mm}';
  const bersih = () => { document.body.classList.remove(...kelas); area.remove(); gaya.remove(); };
  window.addEventListener('afterprint', bersih, { once: true });
  window.print();
}
