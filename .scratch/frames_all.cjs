const fs = require('fs');
const doc = JSON.parse(fs.readFileSync('.scratch/figcraft_extract/document.json','utf8'));
const nodes = doc.nodes;
const page = nodes[doc.pages[0]];
console.log('=== ALL ' + page.children.length + ' TOP-LEVEL FRAMES ===');
page.children.forEach((cid, i) => {
  const n = nodes[cid];
  const t = n.transform || [1,0,0,1,0,0];
  console.log(`${i+1}. [id ${cid}] "${n.name}" ${n.width}x${n.height} @ (${Math.round(t[4])},${Math.round(t[5])}) children=${(n.children||[]).length}`);
});
