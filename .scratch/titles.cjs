const fs = require('fs');
const L = fs.readFileSync('resources/js/components/assets/asset-form.tsx', 'utf8').split('\n');
L.forEach((l, i) => {
  if (l.includes('title="') || l.includes('<section') || l.includes('<form') || l.includes('flex flex-col-reverse')) {
    console.log((i + 1) + ': ' + JSON.stringify(l.trim()));
  }
});
