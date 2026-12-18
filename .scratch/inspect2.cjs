const fs = require('fs');
const doc = JSON.parse(fs.readFileSync('.scratch/figcraft_extract/document.json','utf8'));
const nodes = doc.nodes;
const pageId = doc.pages[0];
console.log('page id:', pageId);
const page = nodes[pageId];
console.log('page node keys:', Object.keys(page));
console.log('page children count:', (page.children||[]).length);
console.log('page raw:', JSON.stringify(page).slice(0,400));
// sample a child node
const firstChild = nodes[page.children[0]];
console.log('first child:', JSON.stringify(firstChild).slice(0,600));
