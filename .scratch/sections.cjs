const fs = require('fs');
const L = fs.readFileSync('resources/js/components/assets/asset-form.tsx', 'utf8').split('\n');
const out = [];
L.forEach((l, i) => {
  if (l.includes('title="') || l.includes('<section') || l.includes('<form ')) out.push((i + 1) + ': ' + JSON.stringify(l));
});
fs.writeFileSync('.scratch/sections_list.txt', out.join('\n'), 'utf8');
console.log('n', out.length);
