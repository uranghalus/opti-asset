const fs = require('fs');

function edit(path, repls) {
  let t = fs.readFileSync(path, 'utf8');
  const before = t;
  for (const [from, to] of repls) {
    if (!t.includes(from)) throw new Error('MISSING in ' + path + ': ' + JSON.stringify(from.slice(0, 70)));
    t = t.split(from).join(to);
  }
  fs.writeFileSync(path, t, 'utf8');
  console.log('OK ' + path + ' (' + before.length + ' -> ' + t.length + ')');
}

// ---- Input ----
edit('resources/js/components/ui/input.tsx', [
  ['border-input file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground flex h-9 w-full min-w-0 rounded-md border bg-card px-3 py-1 text-base transition-[color,box-shadow]',
   'border-fc-border file:text-fc-ink placeholder:text-fc-ink-muted selection:bg-fc-primary selection:text-white flex h-9 w-full min-w-0 rounded-lg border bg-fc-canvas px-3 py-1 text-base text-fc-ink transition-[color,box-shadow]'],
  ['focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40',
   'focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/30'],
]);

// ---- Textarea ----
edit('resources/js/components/ui/textarea.tsx', [
  ['flex field-sizing-content min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
   'flex field-sizing-content min-h-16 w-full rounded-lg border border-fc-border bg-fc-canvas px-3 py-2 text-base text-fc-ink shadow-xs transition-[color,box-shadow] outline-none placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-[3px] focus-visible:ring-fc-primary/30'],
]);

// ---- Select trigger ----
edit('resources/js/components/ui/select.tsx', [
  ["border-input data-[placeholder]:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50",
   "border-fc-border data-[placeholder]:text-fc-ink-muted [&_svg:not([class*='text-'])]:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30"],
  ['flex w-fit items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs',
   'flex w-fit items-center justify-between gap-2 rounded-lg border bg-fc-canvas px-3 py-2 text-sm text-fc-ink whitespace-nowrap shadow-xs'],
]);
