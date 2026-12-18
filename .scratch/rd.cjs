// Usage: node .scratch/rd.cjs <file> <startLine1based> <count>
const fs = require('fs');
const [file, startS, countS] = process.argv.slice(2);
const start = Math.max(0, (parseInt(startS, 10) || 1) - 1);
const count = parseInt(countS, 10) || 200;
const lines = fs.readFileSync(file, 'utf8').split('\n');
const slice = lines.slice(start, start + count);
const out = slice.map((l, i) => (start + i + 1) + '\t' + l).join('\n');
process.stdout.write(JSON.stringify({ total: lines.length, from: start + 1, to: start + slice.length, text: out }));
