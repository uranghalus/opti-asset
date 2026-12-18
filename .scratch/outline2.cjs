const fs = require('fs');
const docPath = process.argv[2];
const rootId = parseInt(process.argv[3], 10);
const doc = JSON.parse(fs.readFileSync(docPath, 'utf8'));
const nodes = doc.nodes;
const ANON = new Set(['Container', 'Frame', 'Background', 'SVG', 'Vector', 'Icon', 'Group', 'Text', 'Margin', 'VerticalBorder', 'HorizontalBorder']);
function rgba(c) { if (!c) return ''; const t = s => Math.round((s || 0) * 255); return `rgb(${t(c.r)},${t(c.g)},${t(c.b)})`; }
function fillStr(fills) { if (!fills || !fills.length) return ''; return fills.filter(f => f.visible !== false).map(f => f.type === 'solid' ? rgba(f.color) : f.type).join(','); }
const out = [];
function dump(id, depth) {
  const n = nodes[id]; if (!n || n.type === 'vector') return;
  const ind = '  '.repeat(depth);
  if (n.type === 'text') {
    const s = n.style || {};
    out.push(ind + `» "${(n.characters || '').replace(/\n/g, ' / ')}"  (${s.font_size || ''}/${s.font_style || ''}) ${fillStr(n.fills)}`);
    return;
  }
  const named = n.name && !ANON.has(n.name);
  let nd = depth;
  if (named) {
    let parts = [`▸ "${n.name}"`];
    if (n.width || n.height) parts.push(`${Math.round(n.width || 0)}x${Math.round(n.height || 0)}`);
    const fill = fillStr(n.fills); if (fill) parts.push(fill);
    if (n.corners && n.corners.radii && n.corners.radii.some(r => r)) parts.push('r=' + Math.round(n.corners.radii[0]));
    if (n.layout && n.layout.mode && n.layout.mode !== 'none') parts.push('layout=' + n.layout.mode);
    out.push(ind + parts.join(' '));
    nd = depth + 1;
  }
  if (n.children) for (const c of n.children) dump(c, nd);
}
dump(rootId, 0);
process.stdout.write(out.join('\n'));
