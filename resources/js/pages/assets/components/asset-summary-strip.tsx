import { Boxes, Building2 } from 'lucide-react';

import type { AssetSummary } from './types';

function num(value: number): string {
    return value.toLocaleString('id-ID');
}

function pct(value: number): string {
    return `${value.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
}

/**
 * Strip metrik terpadu (gaya Stitch "Data Aset"): tiga sel hairline —
 * total aset, aktiva tetap, dan aset siap operasional (ACT). Angka mengikuti
 * filter aktif karena dihitung dari query yang sama dengan daftar.
 */
export function AssetSummaryStrip({ summary }: { summary?: AssetSummary }) {
    const s: AssetSummary = summary ?? {
        total: 0,
        fixed_asset: 0,
        equipment: 0,
        active: 0,
        fixed_asset_pct: 0,
        equipment_pct: 0,
    };

    return (
        <div className="mt-5 grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-3">
            <div className="flex items-center justify-between px-5 py-3.5">
                <div>
                    <div className="text-xs font-medium text-muted-foreground">
                        Total Aset
                    </div>
                    <div className="mt-0.5 text-xl font-semibold text-foreground tabular-nums">
                        {num(s.total)} Unit
                    </div>
                </div>
                <Boxes
                    aria-hidden="true"
                    className="size-5 shrink-0 text-subtle"
                />
            </div>

            <div className="flex items-center justify-between px-5 py-3.5">
                <div>
                    <div className="text-xs font-medium text-muted-foreground">
                        Aktiva Tetap
                    </div>
                    <div className="mt-0.5 flex items-baseline gap-1.5">
                        <span className="text-xl font-semibold text-foreground tabular-nums">
                            {num(s.fixed_asset)} Unit
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                            ({pct(s.fixed_asset_pct)})
                        </span>
                    </div>
                </div>
                <Building2
                    aria-hidden="true"
                    className="size-5 shrink-0 text-subtle"
                />
            </div>

            <div className="flex items-center justify-between px-5 py-3.5">
                <div>
                    <div className="text-xs font-medium text-muted-foreground">
                        Siap Operasional (ACT)
                    </div>
                    <div className="mt-0.5 text-xl font-semibold text-foreground tabular-nums">
                        {num(s.active)} Unit
                    </div>
                </div>
                <span
                    className="size-2.5 shrink-0 rounded-full bg-success ring-4 ring-success/15"
                    aria-hidden="true"
                />
            </div>
        </div>
    );
}
