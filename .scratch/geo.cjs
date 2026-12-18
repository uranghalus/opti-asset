const fs = require('fs');
const docPath = process.argv[2];
const rootId = parseInt(process.argv[3], 10);
const doc = JSON.parse(fs.readFileSync(docPath, 'utf8'));
const nodes = doc.nodes;

function rgba(c) { if (!c) return ''; const t = s => Math.round((s || 0) * 255); return `rgb(${t(c.r)},${t(c.g)},${t(c.b)})`; }
function fillStr(fills) { if (!fills || !fills.length) return ''; return fills.filter(f => f.visible !== false).map(f => f.type === 'solid' ? rgba(f.color) : f.type).join(','); }

// absolute transform accumulation
function getAbs(id, parentAbs) {
  const n = nodes[id];
  const t = n.transform || [1, 0, 0, 1, 0, 0];
  // transform = [a,b,c,d,e,f]; absolute x = parent.x + e (ignoring rotation/scale for these frames which are 1)
  const x = parentAbs.x + (t[4] || 0);
  const y = parentAbs.y + (t[5] || 0);
  return { x, y };
}

const out = [];
function walk(id, absX, absY, depth) {
  const n = nodes[id];
  if (!n || n.type === 'vector') return;
  const a = getAbs(id, { x: absX, y: absY });
  const w = n.width || 0, h = n.height || 0;
  if (n.type === 'text') {
    const s = n.style || {};
    out.push({ k: 'text', x: Math.round(a.x), y: Math.round(a.y), w: Math.round(w), h: Math.round(h), t: (n.characters || '').replace(/\n/g, ' / '), fs: s.font_size, fw: s.font_style, col: fillStr(n.fills) });
  } else {
    const fill = fillStr(n.fills);
    const r = (n.corners && n.corners.radii && n.corners.radii.some(z => z)) ? Math.round(n.corners.radii[0]) : 0;
    const border = (n.stroke && n.stroke.weight) ? (n.stroke.weight + 'px ' + fillStr(n.stroke.fills)) : '';
    out.push({ k: n.type, x: Math.round(a.x), y: Math.round(a.y), w: Math.round(w), h: Math.round(h), name: n.name, fill, r, border });
  }
  if (n.children) for (const c of n.children) walk(c, a.x, a.y, depth + 1);
}
walk(rootId, 0, 0, 0);
fs.writeFileSync('.scratch/frame_geo.json', JSON.stringify(out, null, 0));
// also produce readable listing of frames+texts only (skip anonymous containers w/o fill)
const lines = [];
for (const o of out) {
  if (o.k === 'text') {
    lines.push(`T @${o.x},${o.y} ${o.w}x${o.h} "${o.t}" ${o.fs||''}/${o.fw||''} ${o.col}`);
  } else {
    const label = o.name && !['Container','Frame','Background','SVG','Group','Margin','VerticalBorder','HorizontalBorder','image','Rectangle'].includes(o.name) ? o.name : o.k;
    lines.push(`F @${o.x},${o.y} ${o.w}x${o.h} [${label}] ${o.fill}${o.r?' r='+o.r:''}${o.border?' b='+o.border:''}`);
  }
}
fs.writeFileSync('.scratch/frame_geo.txt', lines.join('\n'));
console.log('nodes dumped:', out.length, 'lines:', lines.length);
