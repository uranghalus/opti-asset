import { Boxes } from 'lucide-react';

import type { GroupSection } from './asset-browse-types';
import { numId } from './figma-tokens';

/**
 * Judul grup inventaris (frame FigCraft `1087`): ikon grup, nama, badge jumlah
 * + persentase, dan meta klaster di kanan.
 */
export function GroupHeading({ section }: { section: GroupSection }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fc-border-soft pb-2">
            <div className="flex min-w-0 items-center gap-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-fc-primary-tint text-fc-primary">
                    <Boxes className="size-[17px]" aria-hidden="true" />
                </span>
                <h3 className="min-w-0 truncate font-jakarta text-[16px] leading-[22px] font-semibold text-fc-ink">
                    {section.name}
                </h3>
                <span className="inline-flex h-6 shrink-0 items-center rounded-md bg-fc-primary-tint px-2 text-[12px] font-medium text-fc-indigo-ink tabular-nums">
                    {numId(section.count)} Unit (
                    {section.percent.toLocaleString('id-ID', {
                        maximumFractionDigits: 1,
                    })}
                    %)
                </span>
            </div>

            {section.meta && (
                <p className="min-w-0 truncate text-[12px] leading-[16px] font-medium text-fc-ink-muted">
                    Klaster: {section.meta}
                </p>
            )}
        </div>
    );
}
