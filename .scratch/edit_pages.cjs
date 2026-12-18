const fs = require('fs');

function migrate(path, extra = []) {
  let t = fs.readFileSync(path, 'utf8');
  const before = t.length;
  const repls = [
    ['border-primary-muted-border', 'border-fc-border'],
    ['bg-primary-muted', 'bg-fc-primary-tint'],
    ['bg-surface-sunken', 'bg-fc-track'],
    ['text-muted-foreground', 'text-fc-ink-muted'],
    ['text-foreground', 'text-fc-ink'],
    ['text-primary', 'text-fc-indigo-ink'],
    ['border-border', 'border-fc-border'],
    ['bg-card', 'bg-fc-panel'],
    ['bg-background', 'bg-fc-canvas'],
    ...extra,
  ];
  for (const [from, to] of repls) {
    const n = t.split(from).length - 1;
    if (n) { t = t.split(from).join(to); }
  }
  fs.writeFileSync(path, t, 'utf8');
  // leftover check
  const legacy = ['text-foreground','text-muted-foreground','border-border','bg-card','bg-background','bg-surface-sunken','bg-primary-muted','text-primary'];
  const left = legacy.filter(k => t.split(k).length - 1 > 0);
  console.log('OK ' + path + ' (' + before + '->' + t.length + ') leftover: ' + (left.join(',') || 'none'));
}

migrate('resources/js/pages/assets/Create.tsx', [
  ['<h1 className="text-2xl font-bold tracking-[-0.02em] text-fc-ink">',
   '<h1 className="font-jakarta text-2xl font-bold tracking-[-0.02em] text-fc-ink">'],
]);

migrate('resources/js/pages/assets/Edit.tsx', [
  ['<h1 className="text-2xl font-bold tracking-[-0.02em] text-fc-ink">',
   '<h1 className="font-jakarta text-2xl font-bold tracking-[-0.02em] text-fc-ink">'],
]);
