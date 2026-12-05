import { cn } from '@/lib/utils';

type PillTone = 'success' | 'info' | 'warning' | 'neutral' | 'danger';

/**
 * Resep status Stitch "Data Aset": kapsul lembut (10% tint + dot) dengan
 * kode + label, mis. `ACT • Aktif`. Makna status tetap mengikuti lima nilai
 * terkunci; hanya bentuk visual halaman ini yang mengikuti acuan Stitch.
 */
const STATUS_PILL: Record<string, { label: string; tone: PillTone }> = {
    ACT: { label: 'Aktif', tone: 'success' },
    LOAN: { label: 'Dipinjam', tone: 'info' },
    RPR: { label: 'Perbaikan', tone: 'warning' },
    MUT: { label: 'Dimutasi', tone: 'neutral' },
    DSP: { label: 'Dihapus', tone: 'danger' },
};

const TONE: Record<PillTone, { pill: string; dot: string }> = {
    success: { pill: 'bg-success/10 text-success-ink', dot: 'bg-success' },
    info: { pill: 'bg-info/10 text-info-ink', dot: 'bg-info' },
    warning: { pill: 'bg-warning/10 text-warning-ink', dot: 'bg-warning' },
    neutral: {
        pill: 'bg-surface-sunken text-ink-body',
        dot: 'bg-subtle',
    },
    danger: {
        pill: 'bg-destructive/10 text-destructive',
        dot: 'bg-destructive',
    },
};

export function StatusPill({
    value,
    className,
}: {
    value: string | null | undefined;
    className?: string;
}) {
    const status = value ? STATUS_PILL[value] : undefined;

    if (!status) {
        return null;
    }

    const tone = TONE[status.tone];

    return (
        <span
            className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
                tone.pill,
                className,
            )}
        >
            <span
                className={cn('size-1.5 shrink-0 rounded-full', tone.dot)}
                aria-hidden="true"
            />
            {value} &bull; {status.label}
        </span>
    );
}

export function assetTypeLabel(
    value: string | null | undefined,
): string | null {
    if (value === 'fixed_asset') {
        return 'Aktiva Tetap';
    }

    if (value === 'equipment') {
        return 'Peralatan';
    }

    return null;
}
