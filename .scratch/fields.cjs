const fs = require('fs');
const L = fs.readFileSync('resources/js/components/assets/asset-form.tsx', 'utf8').split('\n');
const out = [];
for (let i = 590; i < L.length; i++) {
  const l = L[i];
  if (/SectionHeader|step=\{|title="|htmlFor=|form\.data\.[a-z_]+|placeholder="|<Label|MediaUploader|showAccountingFields|type_override|asset_type|depreciation|acquisition|useful_life/.test(l)) {
    out.push((i + 1) + ': ' + l.trim().replace(/\s+/g, ' '));
  }
}
fs.writeFileSync('.scratch/form_fields.txt', out.join('\n'), 'utf8');
console.log('lines', out.length);
