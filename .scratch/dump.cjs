const fs=require('fs');
const doc=JSON.parse(fs.readFileSync('.scratch/figcraft_extract/document.json','utf8'));
const nodes=doc.nodes;
const page=nodes[doc.pages[0]];

function rgba(c){ if(!c) return 'none'; const to=s=>Math.round((s||0)*255); return `rgba(${to(c.r)},${to(c.g)},${to(c.b)},${(c.a==null?1:c.a).toFixed(2)})`; }
function fillStr(fills){ if(!fills||!fills.length) return ''; return fills.filter(f=>f.visible!==false).map(f=> f.type==='solid'?rgba(f.color):f.type).join(','); }

function dump(id, depth, out){
  const n=nodes[id]; if(!n) return;
  const ind='  '.repeat(depth);
  let line=ind+`[${n.type}]`;
  if(n.name && n.name!=='Text' && n.name!=='Frame') line+=' "'+n.name+'"';
  if(n.width||n.height) line+=` ${Math.round(n.width||0)}x${Math.round(n.height||0)}`;
  const fill=fillStr(n.fills); if(fill) line+=' fill='+fill;
  if(n.layout && n.layout.mode && n.layout.mode!=='none'){
    const L=n.layout; line+=` layout=${L.mode}`;
    if(L.gap) line+=` gap=${L.gap}`;
    if(L.padding && L.padding.some(p=>p)) line+=` pad=[${L.padding}]`;
  }
  out.push(line);
  if(n.type==='text'){
    const s=n.style||{};
    const fs_=s.font_size, fw=s.font_style||'';
    const color=fillStr(n.fills);
    out.push(ind+'  » "'+(n.characters||'').replace(/\n/g,'\\n')+`" ${fs_||''}px ${fw} ${color}`);
  }
  if(n.children){ for(const c of n.children) dump(c, depth+1, out); }
}

const dir='.scratch/design_frames'; if(!fs.existsSync(dir)) fs.mkdirSync(dir);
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
fs.writeFileSync('.scratch/design_frames/_summary.txt', summary.join('\n'));
console.log(summary.join('\n'));
