const fs=require('fs'),path=require('path');
function desc(dir){
  for(const e of fs.readdirSync(dir,{withFileTypes:true})){
    if(!e.isDirectory())continue;
    const sk=path.join(dir,e.name,'SKILL.md');
    if(fs.existsSync(sk)){
      const t=fs.readFileSync(sk,'utf8');
      let d='';
      if(t.startsWith('---')){
        const parts=t.split('---');
        const fm=parts[1]||'';
        const m=fm.match(/description:\s*([\s\S]*?)\n[a-z_]+:/i);
        d=(m?m[1]:'').replace(/["\s]+/g,' ').trim().slice(0,160);
      }
      console.log(e.name+' :: '+d);
    }
  }
}
desc('skills');
