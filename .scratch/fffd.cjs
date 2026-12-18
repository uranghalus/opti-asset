const fs = require('fs');
const path = require('path');
const roots = ['resources/js', 'app', 'database'];
function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!/node_modules|vendor/.test(p)) walk(p, out); }
    else out.push(p);
  }
}
let files = [];
for (const r of roots) { try { walk(r, files); } catch(e){} }
let hits = [];
for (const f of files) {
  let buf;
  try { buf = fs.readFileSync(f); } catch(e){ continue; }
  // find U+FFFD bytes (EF BF BD) in utf8
  let idx = 0; const positions = [];
  while ((idx = buf.indexOf(Buffer.from([0xEF,0xBF,0xBD]), idx)) !== -1) { positions.push(idx); idx += 3; }
  if (positions.length) {
    const txt = buf.toString('utf8').split('\n');
    // map byte offsets to line numbers
    const lines = [];
    for (const bp of positions) {
      const before = buf.slice(0, bp).toString('utf8');
      const ln = before.split('\n').length;
      lines.push(ln);
    }
    hits.push({ file: f, count: positions.length, lines: [...new Set(lines)].slice(0,20) });
  }
}
hits.sort((a,b)=> b.count - a.count);
for (const h of hits) console.log(h.count + '\t' + h.file + '\t lines: ' + h.lines.join(','));
console.log('TOTAL FILES WITH FFFD:', hits.length);
