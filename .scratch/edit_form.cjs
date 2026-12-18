const fs = require('fs');
const path = 'resources/js/components/assets/asset-form.tsx';
let t = fs.readFileSync(path, 'utf8');
const before = t.length;

// ordered, longest/most-specific first to avoid substring collisions
const repls = [
  ['text-primary-foreground', 'text-white'],
  ['dark:bg-muted/40', 'dark:bg-fc-track/40'],
  ['dark:text-muted-foreground', 'dark:text-fc-ink-muted'],
  ['dark:bg-muted', 'dark:bg-fc-track'],
  ['bg-primary-muted/50', 'bg-fc-primary-tint/60'],
  ['bg-primary-muted', 'bg-fc-primary-tint'],
  ['border-primary-muted-border', 'border-fc-border'],
  ['bg-surface-sunken/50', 'bg-fc-track/60'],
  ['bg-surface-sunken', 'bg-fc-track'],
  ['border-primary/20', 'border-fc-primary/20'],
  ['border-primary/30', 'border-fc-primary/30'],
  ['bg-primary/10', 'bg-fc-primary/10'],
  ['bg-primary/15', 'bg-fc-primary/15'],
  ['text-destructive', 'text-fc-red-ink'],
  ['border-destructive', 'border-fc-red'],
  ['text-muted-foreground', 'text-fc-ink-muted'],
  ['text-foreground', 'text-fc-ink'],
  ['text-primary', 'text-fc-primary'],
  ['border-border', 'border-fc-border'],
  ['border-input', 'border-fc-border'],
  ['bg-card', 'bg-fc-panel'],
  ['bg-muted', 'bg-fc-track'],
  ['shadow-sm', 'shadow-fc'],
];

for (const [from, to] of repls) {
  const n = t.split(from).length - 1;
  if (n) { t = t.split(from).join(to); console.log(String(n).padStart(3) + '  ' + from + '  ->  ' + to); }
}

fs.writeFileSync(path, t, 'utf8');

// verify no legacy tokens remain
const legacy = ['text-foreground','text-muted-foreground','border-border','bg-card','bg-background','text-primary','bg-primary','border-primary','bg-surface-sunken','text-destructive','border-destructive','border-input','bg-muted','shadow-sm','ring-ring','bg-accent','text-accent'];
console.log('--- leftover legacy tokens ---');
let any = false;
for (const k of legacy) {
  const n = t.split(k).length - 1;
  if (n) { console.log('LEFTOVER ' + n + '  ' + k); any = true; }
}
if (!any) console.log('none');
console.log('bytes', before, '->', t.length);
