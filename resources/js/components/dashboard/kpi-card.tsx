import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import { Info } from 'lucide-react';
import type { ReactNode } from 'react';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export type KpiTone = 'teal' | 'indigo' | 'sky' | 'red';

const TONE_STYLES: Record<
    KpiTone,
    { card: string; label: string; icon: string }
> = {
    teal: {
        card: 'border-fc-teal/15 bg-fc-teal-tint',
        label: 'text-fc-teal-ink',
        icon: 'text-fc-teal',
    },
    indigo: {
        card: 'border-fc-primary/15 bg-fc-primary-tint',
        label: 'text-fc-primary',
        icon: 'text-fc-primary',
    },
    sky: {
        card: 'border-fc-sky/15 bg-fc-sky-tint',
        label: 'text-fc-sky-ink',
        icon: 'text-fc-sky',
    },
    red: {
        card: 'border-fc-red/20 bg-fc-red-tint',
        label: 'text-fc-red-ink',
        icon: 'text-fc-red',
    },
};

/**
 * Kartu KPI gaya Figcraft — label bertinta aksen, angka besar tabular,
 * sub-teks kontekstual, dan ikon informasi opsional. Tint latar per kartu
 * mengikuti warna semantiknya (bukan dekorasi). Bila `href` diisi, seluruh
 * kartu menjadi tautan ke daftar aset yang sudah terfilter.
 */
export function KpiCard({
    label,
    value,
    unit,
    sub,
    icon: Icon,
    tone,
    tooltip,
    href,
}: {
    label: string;
    value: string;
    unit?: string;
    sub?: ReactNode;
    icon: LucideIcon;
    tone: KpiTone;
    tooltip?: string;
    href?: string | null;
}) {
    const colors = TONE_STYLES[tone];

    const card = (
        <div
            className={cn(
                'flex h-full flex-col gap-2.5 rounded-xl border p-4 shadow-fc sm:gap-3 sm:p-5',
                colors.card,
            )}
        >
            <div className="flex items-start justify-between gap-2">
                <div
                    className={cn(
                        'flex min-w-0 items-start gap-1.5 text-[11px] leading-snug font-semibold tracking-wide sm:text-xs',
                        colors.label,
                    )}
                >
                    <Icon
                        aria-hidden="true"
                        className={cn('mt-px size-3.5 shrink-0', colors.icon)}
                        strokeWidth={2}
                    />
                    <span className="min-w-0 break-words">{label}</span>
                </div>
                {tooltip ? (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                type="button"
                                aria-label={`Info: ${label}`}
                                className="-m-1.5 shrink-0 rounded-full p-1.5 text-fc-ink-muted transition-colors outline-none hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/50"
                            >
                                <Info
                                    aria-hidden="true"
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                            </button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-64 text-xs leading-relaxed">
                            {tooltip}
                        </TooltipContent>
                    </Tooltip>
                ) : null}
            </div>

            <div className="flex items-baseline gap-1.5">
                <span className="font-jakarta text-[26px] leading-none font-bold tracking-tight text-fc-ink tabular-nums sm:text-[32px]">
                    {value}
                </span>
                {unit ? (
                    <span className="text-xs font-medium text-fc-ink-muted sm:text-sm">
                        {unit}
                    </span>
                ) : null}
            </div>

            {sub ? (
                <div className="text-[11px] leading-snug text-fc-ink-muted sm:text-xs">
                    {sub}
                </div>
            ) : null}
        </div>
    );

    if (!href) {
        return card;
    }

    return (
        <Link
            href={href}
            aria-label={`${label}: ${value} ${unit ?? ''} — buka daftar aset`}
            className="block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-fc-canvas"
        >
            {card}
        </Link>
    );
}
