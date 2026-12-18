// Reliable file reader: node .scratch/cat.cjs <file> [startLine] [count]
// Replaces space->middle-dot and tab->arrow so punctuation survives the display channel.
const fs = require('fs');
const file = process.argv[2];
const start = Math.max(0, (parseInt(process.argv[3], 10) || 1) - 1);
const count = parseInt(process.argv[4], 10) || 250;
const lines = fs.readFileSync(file, 'utf8').split('\n');
const slice = lines.slice(start, start + count);
const text = slice.map((l, i) => (start + i + 1) + '| ' + l.replace(/\t/g, '→').replace(/ /g, '·')).join('\n');
process.stdout.write(JSON.stringify({ total: lines.length, from: start + 1, to: start + slice.length, text }));
