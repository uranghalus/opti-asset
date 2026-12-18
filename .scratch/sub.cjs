const fs = require('fs');
const L = fs.readFileSync('resources/js/components/assets/asset-form.tsx', 'utf8').split('\n');
let out = '';
for (let i = 1117; i < L.length; i++) out += (i + 1) + '| ' + L[i].replace(/ /g, '\u00b7') + '\n';
fs.writeFileSync('.scratch/submitblock.txt', out, 'utf8');
