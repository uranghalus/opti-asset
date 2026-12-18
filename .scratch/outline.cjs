const fs=require('fs');
const doc=JSON.parse(fs.readFileSync('.scratch/figcraft_extract/document.json','utf8'));
const nodes=doc.nodes;
const page=nodes[doc.pages[0]];
const ANON=new Set(['Container','Frame','Background','SVG','Vector','Icon','Group','Text']);
function rgba(c){ if(!c) return ''; const to=s=>Math.round((s||0)*255); return `rgb(${to(c.r)},${to(c.g)},${to(c.b)})`; }
function fillStr(fills){ if(!fills||!fills.length) return ''; return fills.filter(f=>f.visible!==false).map(f=> f.type==='solid'?rgba(f.color):f.type).join(','); }
// Only emit: text nodes (all), and named non-anon frames. Collapse anonymous containers.
function dump(id, depth, out){
  const n=nodes[id]; if(!n||n.type==='vector') return;
  if(n.type==='text'){
    const s=n.style||{};
    const ind='  '.repeat(depth);
    out.push(ind+`» "${(n.characters||'').replace(/\n/g,' / ')}"  (${s.font_size||''}/${s.font_style||''}) ${fillStr(n.fills)}`);
    return;
  }
  const named = n.name && !ANON.has(n.name);
  let nd=depth;
  if(named){
    const ind='  '.repeat(depth);
    let parts=[`▸ "${n.name}"`];
    if(n.width||n.height) parts.push(`${Math.round(n.width||0)}x${Math.round(n.height||0)}`);
    const fill=fillStr(n.fills); if(fill) parts.push(fill);
    out.push(ind+parts.join(' '));
    nd=depth+1;
  }
  if(n.children) for(const c of n.children) dump(c, nd, out);
}
const dir='.scratch/design_outline'; if(!fs.existsSync(dir)) fs.mkdirSync(dir);
page.children.forEach((cid,i)=>{
  const n=nodes[cid]; const out=[]; dump(cid,0,out);
  const safe=(n.name||('frame'+cid)).replace(/[^a-zA-Z0-9]+/g,'_').slice(0,50);
  const fname=String(i+1).padStart(2,'0')+'_'+safe+'.txt';
  fs.writeFileSync(dir+'/'+fname, out.join('\n'));
  console.log(`${i+1}. ${n.name} -> ${fname} (${out.length})`);
});
