const fs=require('fs');
const doc=JSON.parse(fs.readFileSync('.scratch/figcraft_extract/document.json','utf8'));
const nodes=doc.nodes;
const page=nodes[doc.pages[0]];

const ANON = new Set(['Container','Frame','Background','SVG','Vector','Icon','Group']);
function rgba(c){ if(!c) return ''; const to=s=>Math.round((s||0)*255); return `rgba(${to(c.r)},${to(c.g)},${to(c.b)},${(c.a==null?1:c.a).toFixed(2)})`; }
function fillStr(fills){ if(!fills||!fills.length) return ''; return fills.filter(f=>f.visible!==false).map(f=> f.type==='solid'?rgba(f.color):f.type).join(','); }

function isAnon(n){ return ANON.has(n.name) || n.name==='Text'; }

function dump(id, depth, out){
  const n=nodes[id]; if(!n) return;
  if(n.type==='vector') return; // skip decoration
  const ind='  '.repeat(depth);
  const parts=[];
  parts.push(`[${n.type}]`);
  if(n.name && n.name!=='Text' && n.name!=='Frame') parts.push('"'+n.name+'"');
  if(n.width||n.height) parts.push(`${Math.round(n.width||0)}x${Math.round(n.height||0)}`);
  const fill=fillStr(n.fills); if(fill) parts.push('fill='+fill);
  if(n.layout && n.layout.mode && n.layout.mode!=='none'){
    const L=n.layout; let s='layout='+L.mode;
    if(L.gap) s+=` gap=${Math.round(L.gap)}`;
    if(L.padding && L.padding.some(p=>p)) s+=` pad=[${L.padding.map(p=>Math.round(p))}]`;
    if(L.main_align && L.main_align!=='min') s+=` align=${L.main_align}`;
    parts.push(s);
  }
  if(n.corners && n.corners.radii && n.corners.radii.some(r=>r)) parts.push('r='+Math.round(n.corners.radii[0]));
  if(n.stroke && n.stroke.weight && fillStr(n.stroke.fills)) parts.push('stroke='+fillStr(n.stroke.fills));
  if(n.type==='text'){
    const s=n.style||{};
    out.push(ind+`TXT "${(n.characters||'').replace(/\n/g,'\\n')}" ${s.font_size||''}px ${s.font_style||''} ${fillStr(n.fills)}`);
    return;
  }
  out.push(ind+parts.join(' '));
  if(n.children){ for(const c of n.children) dump(c, depth+1, out); }
}

const dir='.scratch/design_condensed'; if(!fs.existsSync(dir)) fs.mkdirSync(dir);
const summary=[];
page.children.forEach((cid,i)=>{
  const n=nodes[cid];
  const out=[];
  dump(cid,0,out);
  const safe=(n.name||('frame'+cid)).replace(/[^a-zA-Z0-9]+/g,'_').slice(0,60);
  const fname=String(i+1).padStart(2,'0')+'_'+safe+'.txt';
  fs.writeFileSync(dir+'/'+fname, out.join('\n'));
  summary.push(`${i+1}. ${n.name} -> ${fname} (${out.length} lines)`);
});
console.log(summary.join('\n'));
