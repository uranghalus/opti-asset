import {
    ArrowLeftRight,
    LayoutGrid,
    PackageCheck,
    Rows3,
    Tags,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';
import { labels } from '@/routes/tenant/assets';
import { numId } from './figma-tokens';

export type ViewMode = 'bento' | 'table';

/**
 * Baris atas inventaris (frame FigCraft `940`): tab mode tampilan di kiri dan
 * aksi bulk di kanan (Cetak Label Terpilih, Ajukan Mutasi, Tandai Opname).
 */
export function AssetInventoryBar({
    view,
    onViewChange,
    selectedIds,
    tenantCode,
    onRequestTransfer,
    onMarkOpname,
}: {
    view: ViewMode;
    onViewChange: (view: ViewMode) => void;
    selectedIds: string[];
    tenantCode: string;
    onRequestTransfer: () => void;
    onMarkOpname: () => void;
}) {
    const selectedCount = selectedIds.length;

    const labelsHref =
        selectedCount > 0
            ? labels.url(
                  { tenant: tenantCode },
                  { query: { ids: selectedIds } },
              )
            : null;

    return (
        <div className="flex flex-col gap-3 rounded-[10px] border border-fc-border bg-card p-3 shadow-fc lg:flex-row lg:items-center lg:justify-between">
            <div
                role="tablist"
                aria-label="Mode tampilan data aset"
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-fc-border bg-card p-1"
            >
                <ViewTab
                    active={view === 'bento'}
                    onClick={() => onViewChange('bento')}
                    icon={<LayoutGrid className="size-4" aria-hidden="true" />}
                    label="Tampilan Bento Grid"
                />
                <ViewTab
                    active={view === 'table'}
                    onClick={() => onViewChange('table')}
                    icon={<Rows3 className="size-4" aria-hidden="true" />}
                    label="Tampilan Tabel"
                />
            </div>

            <div className="flex flex-wrap items-center gap-2">
                {selectedCount > 0 && (
                    <span className="text-[12px] font-medium text-fc-ink-muted tabular-nums">
                        {numId(selectedCount)} dipilih
                    </span>
                )}

                <BulkAction
                    href={labelsHref}
                    icon={<Tags className="size-[15px]" aria-hidden="true" />}
                    label="Cetak Label Terpilih"
                    tone="indigo"
                    disabled={selectedCount === 0}
                />
                <BulkAction
                    onClick={onRequestTransfer}
                    icon={
                        <ArrowLeftRight
                            className="size-[15px]"
                            aria-hidden="true"
                        />
                    }
                    label="Ajukan Mutasi"
                    tone="sky"
                    disabled={selectedCount === 0}
                />
                <BulkAction
                    onClick={onMarkOpname}
                    icon={
                        <PackageCheck
                            className="size-[15px]"
                            aria-hidden="true"
                        />
                    }
                    label="Tandai Opname"
                    tone="green"
                    disabled={selectedCount === 0}
                />
            </div>
        </div>
    );
}

function ViewTab({
    active,
    onClick,
    icon,
    label,
}: {
    active: boolean;
    onClick: () => void;
    icon: ReactNode;
    label: string;
}) {
    return (
        <button
            type="button"
            role="tab"
            aria-selected={active}
            onClick={onClick}
            className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-[13px] font-semibold transition-colors duration-150',
                active
                    ? 'bg-fc-primary text-white'
                    : 'text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
            )}
        >
            {icon}
            {label}
        </button>
    );
}

const BULK_TONES = {
    indigo: 'text-fc-indigo-ink',
    sky: 'text-fc-sky-deep',
    green: 'text-fc-green-ink',
} as const;

function BulkAction({
    href,
    onClick,
    icon,
    label,
    tone,
    disabled = false,
}: {
    href?: string | null;
    onClick?: () => void;
    icon: ReactNode;
    label: string;
    tone: keyof typeof BULK_TONES;
    disabled?: boolean;
}) {
    const className = cn(
        'inline-flex h-[26px] items-center gap-1.5 rounded-lg border border-fc-border bg-card px-3 text-[12px] font-semibold transition-colors duration-150',
        BULK_TONES[tone],
        disabled ? 'cursor-not-allowed opacity-40' : 'hover:bg-fc-track',
    );

    if (href) {
        return (
            <a href={href} className={className} aria-disabled={disabled}>
                {icon}
                {label}
            </a>
        );
    }

    return (
        <button
            type="button"
            onClick={onClick}
            className={className}
            disabled={disabled}
        >
            {icon}
            {label}
        </button>
    );
}
