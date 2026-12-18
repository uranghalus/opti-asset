const fs = require('fs');
const doc = JSON.parse(fs.readFileSync('.scratch/figcraft_extract/document.json','utf8'));
const nodes = doc.nodes;
// collect distinct node types
const types = {};
for (const id in nodes) { const n=nodes[id]; types[n.type]=(types[n.type]||0)+1; }
console.log('NODE TYPES:', JSON.stringify(types));
// find a text node
let sampleText=null, sampleFrame=null, sampleShape=null;
for (const id in nodes){ const n=nodes[id]; if(n.type==='text'&&!sampleText) sampleText=n; if(n.type==='frame'&&!sampleFrame) sampleFrame=n; if((n.type==='rectangle'||n.type==='shape'||n.type==='ellipse')&&!sampleShape) sampleShape=n; }
console.log('--- SAMPLE TEXT ---'); console.log(JSON.stringify(sampleText,null,1).slice(0,1200));
console.log('--- SAMPLE SHAPE ---'); console.log(JSON.stringify(sampleShape,null,1).slice(0,800));
