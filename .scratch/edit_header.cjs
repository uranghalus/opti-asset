const fs = require('fs');
const p = 'resources/js/pages/assets/Browse.tsx';
let t = fs.readFileSync(p, 'utf8');
const orig = t;

function mustReplace(from, to) {
  if (!t.includes(from)) { throw new Error('NOT FOUND: ' + JSON.stringify(from.slice(0, 80))); }
  const parts = t.split(from);
  if (parts.length !== 2) { throw new Error('MULTIPLE (' + (parts.length - 1) + '): ' + JSON.stringify(from.slice(0, 60))); }
  t = parts.join(to);
}

// 1) imports
mustReplace(
  "import { router, usePage } from '@inertiajs/react';",
  "import { Link, router, usePage } from '@inertiajs/react';"
);
mustReplace(
  "import { Search, SlidersHorizontal, X } from 'lucide-react';",
  "import { Plus, Search, SlidersHorizontal, X } from 'lucide-react';"
);
mustReplace(
  "import { useIsProcessing } from '@/hooks/use-is-processing';",
  "import { useCan } from '@/hooks/use-can';\nimport { useIsProcessing } from '@/hooks/use-is-processing';"
);
mustReplace(
  "import { index } from '@/routes/tenant/assets';",
  "import { create, index } from '@/routes/tenant/assets';"
);

// 2) canCreate hook (after tenantCode assignment block)
mustReplace(
  "    ).tenant?.code as string | number;\n",
  "    ).tenant?.code as string | number;\n\n    const { can } = useCan();\n    const canCreate = can('asset.create');\n"
);

// 3) header + primary CTA, inserted at top of desktop column
const headerBlock =
`            <div className="hidden flex-col gap-5 lg:flex">
                <header className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                        <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink lg:text-[22px] lg:leading-7 lg:tracking-[-0.5px]">
                            Data Aset &amp; Filter Lanjutan
                        </h1>
                        <p className="mt-0.5 text-[13px] leading-[18px] text-fc-ink-muted">
                            Inventaris lengkap unit aset, klasifikasi bertingkat, status siklus hidup, dan kondisi fisik
                        </p>
                    </div>
                    {canCreate && (
                        <Button
                            asChild
                            className="h-[34px] shrink-0 gap-1.5 rounded-lg bg-fc-primary px-4 text-[13px] font-semibold text-white shadow-fc hover:bg-fc-primary-hover"
                        >
                            <Link href={create.url({ tenant: String(tenantCode) })}>
                                <Plus className="size-[18px]" aria-hidden="true" />
                                Tambah Aset
                            </Link>
                        </Button>
                    )}
                </header>
`;
mustReplace(
  '            <div className="hidden flex-col gap-5 lg:flex">\n',
  headerBlock
);

fs.writeFileSync(p, t, 'utf8');
console.log('OK. bytes before', orig.length, 'after', t.length);
