const fs = require('fs');
const t = fs.readFileSync('resources/js/components/assets/asset-form.tsx', 'utf8');
const toks = ['text-foreground','text-muted-foreground','border-border','bg-card','bg-background','text-primary','bg-primary/10','border-primary/20','bg-primary','hover:bg-primary/90','shadow-sm','bg-surface-sunken','text-destructive','border-destructive','ring-ring','border-input','text-primary-foreground','bg-primary-muted','text-primary-muted','rounded-md','rounded-xl'];
for (const k of toks) {
  const n = t.split(k).length - 1;
  if (n) console.log(String(n).padStart(3) + '  ' + k);
}
console.log('--- sections ---');
const L = t.split('\n');
L.forEach((l, i) => { if (l.includes('<section')) console.log((i + 1) + '| ' + l.trim()); });
console.log('--- form / submit ---');
L.forEach((l, i) => { if (l.includes('<form') || l.includes('onSubmit') || l.includes('type="submit"')) console.log((i + 1) + '| ' + l.trim().slice(0, 150)); });
