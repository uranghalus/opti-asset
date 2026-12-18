const fs = require('fs');
const path = 'resources/js/components/assets/asset-form.tsx';
const L = fs.readFileSync(path, 'utf8').split('\n');

// find start: line with '<form onSubmit' (index of line, 0-based)
const startIdx = L.findIndex(l => l.includes('<form onSubmit={handleSubmit}'));
if (startIdx === -1) throw new Error('form start not found');
// find end: first line after start that is exactly '        </form>' (trimmed === '</form>')
let endIdx = -1;
for (let i = startIdx; i < L.length; i++) {
  if (L[i].trim() === '</form>') { endIdx = i; break; }
}
if (endIdx === -1) throw new Error('form end not found');
console.log('replacing lines', startIdx + 1, '..', endIdx + 1);

const newRender = fs.readFileSync('.scratch/newrender.jsx', 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
const before = L.slice(0, startIdx);
const after = L.slice(endIdx + 1);
const out = before.concat(newRender).concat(after);
fs.writeFileSync(path, out.join('\n'), 'utf8');
console.log('done. total lines now', out.length);
