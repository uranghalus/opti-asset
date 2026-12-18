const fs = require('fs');
const d = '.scratch/fig_images';
const files = fs.readdirSync(d).filter(f => f.endsWith('.png') && !/^\d\d_/.test(f));
const f = files.find(x => x.includes('Dashboard') && x.includes('1440'));
console.log('test file:', JSON.stringify(f));
console.log('includes DashboardDesktop:', f.includes('DashboardDesktop'));
console.log('includes 1440:', f.includes('1440'));
// print code units
console.log([...f].map(c => c.charCodeAt(0).toString(16)).join(' '));
