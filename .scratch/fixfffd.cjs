const fs = require('fs');
const p = 'resources/js/pages/assets/Browse.tsx';
let t = fs.readFileSync(p, 'utf8');
const before = (t.match(/\uFFFD/g) || []).length;

// 1) range label en-dash: ${numId(safeAssets.from)}<FFFD>${numId(safeAssets.to)}
t = t.replace(/(\$\{numId\(safeAssets\.from\)\})\uFFFD(\$\{numId\(safeAssets\.to\)\})/, '$1\u2013$2');
// 2) comment arrow: dikenal <FFFD> jatuh
t = t.replace(/dikenal \uFFFD jatuh/, 'dikenal \u2192 jatuh');

const after = (t.match(/\uFFFD/g) || []).length;
fs.writeFileSync(p, t, 'utf8');
console.log('before', before, 'after', after);
// show the fixed lines
const L = t.split('\n');
console.log('L441:', JSON.stringify(L[440]));
console.log('L107:', JSON.stringify(L[106]));
