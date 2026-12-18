const fs = require('fs');
const t = fs.readFileSync('resources/js/components/assets/asset-form.tsx', 'utf8');
const toks = [
  'text-foreground','text-muted-foreground','border-border','bg-card','bg-background',
  'text-primary','text-primary-foreground','bg-primary/10','bg-primary/15','bg-primary/30','bg-primary/90','bg-primary ',
  'border-primary/20','border-primary/30','border-primary-muted-border','bg-primary-muted/50','bg-primary-muted',
  'bg-surface-sunken/50','bg-surface-sunken','dark:bg-muted/40','dark:bg-muted','dark:text-muted-foreground',
  'text-destructive','border-destructive','shadow-sm','ring-ring','bg-accent','text-accent','border-input',
  'hover:bg-primary/90','focus-visible:ring-ring','bg-muted','text-secondary-foreground'
];
for (const k of toks) {
  const n = t.split(k).length - 1;
  if (n) console.log(String(n).padStart(3) + '  ' + JSON.stringify(k));
}
