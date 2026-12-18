const fs = require('fs');
const L = fs.readFileSync('resources/js/components/assets/asset-form.tsx', 'utf8').split('\n');
const pat = /previewCode|const title|title=|Barcode|from '@\/components|import \{|lucide-react/;
L.forEach((l, i) => { if (pat.test(l)) console.log((i + 1) + '| ' + l.trim().slice(0, 150)); });
