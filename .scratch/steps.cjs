const fs = require('fs');
const path = 'resources/js/components/assets/asset-form.tsx';
let t = fs.readFileSync(path, 'utf8');
const map = [
  ['title="Item Aset"', 1],
  ['title="Informasi Produk"', 2],
  ['title="Foto & Dokumen"', 3],
  ['title="Pembelian & Penempatan"', 4],
  ['title="Tipe Aset & Data Akuntansi"', 5],
  ['title="Garansi & Siklus Hidup"', 6],
  ['title="Status & Kondisi"', 7],
  ['title="Dokumen & Penanggung Jawab"', 8],
  ['title="Catatan Tambahan"', 9],
];
for (const [anchor, n] of map) {
  const parts = t.split(anchor);
  if (parts.length !== 2) throw new Error('anchor not unique: ' + anchor + ' (' + (parts.length - 1) + ')');
  t = parts.join(`step={${n}}\n                    ${anchor}`);
}
fs.writeFileSync(path, t, 'utf8');
console.log('added step props to 9 sections');
