const fs=require('fs'); const path=require('path');
function walk(dir, base){ let out=[]; for(const e of fs.readdirSync(dir,{withFileTypes:true})){ const p=path.join(dir,e.name); if(e.isDirectory()) out=out.concat(walk(p,base)); else out.push(path.relative(base,p)); } return out; }
const base='resources/js/pages';
const files=walk(base,base).filter(f=>f.endsWith('.tsx')||f.endsWith('.ts'));
console.log('TOTAL page files:', files.length);
files.forEach(f=>console.log(f));
