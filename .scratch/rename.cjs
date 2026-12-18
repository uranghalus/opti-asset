const fs = require('fs');
const d = '.scratch/fig_images';
const files = fs.readdirSync(d).filter(f => f.endsWith('.png') && !/^\d\d_/.test(f));
// rule: [normalized-substring, baseId]  (spaces stripped). desktop/mobile added from 1440/390
const rules = [
  ['AssetDataGrid', '01_data-aset'],
  ['Dashboard', '02_dashboard'],
  ['DetailAsetRiwayatSiklus', '03_detail-aset'],
  ['DetailAset', '03_detail-aset'],
  ['DataAset', '01_data-aset'],
  ['ScanBarcode', '04_scan'],
  ['KlasifikasiMasterItem', '05_klasifikasi'],
  ['MasterItemAset', '06_master-item'],
  ['DetailMutasiAset', '08_detail-mutasi'],
  ['BuatMutasiAset', '09_buat-mutasi'],
  ['EditMutasiAset', '10_edit-mutasi'],
  ['MutasiAset', '07_mutasi'],
  ['DetailPenghapusanAset', '12_detail-penghapusan'],
  ['BuatPenghapusanAset', '13_buat-penghapusan'],
  ['PenghapusanAset', '11_penghapusan'],
];
const norm = s => s.replace(/\s+/g, '');
for (const f of files) {
  const nf = norm(f);
  const dev = nf.includes('1440px') ? 'desktop' : (nf.includes('390px') ? 'mobile' : 'x');
  const rule = rules.find(([sub]) => nf.includes(sub));
  if (!rule) { console.log('NO MATCH: ' + f); continue; }
  const dest = rule[1] + '_' + dev + '.png';
  fs.renameSync(d + '/' + f, d + '/' + dest);
  console.log('OK  ' + dest + '   <=  ' + f);
}
console.log('--- final sorted ---');
fs.readdirSync(d).filter(f=>f.endsWith('.png')).sort().forEach(f=>console.log(f));
