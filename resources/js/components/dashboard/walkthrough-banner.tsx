import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import {
    ArrowRight,
    ClipboardCheck,
    ScanBarcode,
    Shapes,
    Tags,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { num } from './register-types';

type StepTone = 'indigo' | 'teal' | 'amber' | 'violet';

type StepDef = {
    key: string;
    title: string;
    description: string;
    icon: LucideIcon;
    href: string | null;
    tone: StepTone;
};

const TONE_STYLES: Record<
    StepTone,
    { card: string; ink: string; number: string }
> = {
    indigo: {
        card: 'border-fc-primary/15 bg-fc-primary-tint',
        ink: 'text-fc-primary',
        number: 'bg-fc-primary/10 text-fc-primary',
    },
    teal: {
        card: 'border-fc-teal/15 bg-fc-teal-tint',
        ink: 'text-fc-teal-ink',
        number: 'bg-fc-teal/10 text-fc-teal-ink',
    },
    amber: {
        card: 'border-fc-amber/15 bg-fc-amber-tint',
        ink: 'text-fc-amber',
        number: 'bg-fc-amber/10 text-fc-amber',
    },
    violet: {
        card: 'border-fc-violet/15 bg-fc-violet-tint',
        ink: 'text-fc-violet',
        number: 'bg-fc-violet/10 text-fc-violet',
    },
};

function StepCard({
    step,
    index,
    className,
}: {
    step: StepDef;
    index: number;
    className?: string;
}) {
    const Icon = step.icon;
    const tone = TONE_STYLES[step.tone];

    const body = (
        <>
            <div className="flex items-center justify-between gap-2">
                <span
                    aria-hidden="true"
                    className={cn(
                        'flex size-7 items-center justify-center rounded-full font-jakarta text-[11px] font-bold tabular-nums',
                        tone.number,
                    )}
                >
                    {String(index).padStart(2, '0')}
                </span>
                <Icon
                    aria-hidden="true"
                    className={cn('size-4 shrink-0', tone.ink)}
                    strokeWidth={2}
                />
            </div>
            <div className="min-w-0">
                <p className="text-[13px] font-semibold text-fc-ink">
                    {step.title}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-fc-ink-muted">
                    {step.description}
                </p>
            </div>
            {step.href ? (
                <span
                    className={cn(
                        'mt-auto inline-flex items-center gap-1 text-[11px] font-semibold',
                        tone.ink,
                    )}
                >
                    Buka
                    <ArrowRight
                        aria-hidden="true"
                        className="size-3 transition-transform duration-150 group-hover:translate-x-0.5"
                    />
                </span>
            ) : null}
        </>
    );

    const shell = cn(
        'group flex h-full flex-col gap-3 rounded-lg border p-3.5 text-left transition-colors',
        tone.card,
        step.href && 'hover:brightness-[0.985]',
        className,
    );

    if (step.href) {
        return (
            <Link href={step.href} className={shell}>
                {body}
            </Link>
        );
    }

    return <div className={shell}>{body}</div>;
}

/**
 * Banner panduan penggunaan gaya Figcraft — kartu panel dengan 4 langkah
 * bertinta aksen (indigo, teal, amber, violet). Di mobile hanya langkah
 * pertama yang terlihat; sisanya dapat dibuka lewat tombol ringkas.
 *
 * Ini panduan statis (bukan metrik), jadi tidak ada angka contoh: jumlah
 * langkah tetap, sedangkan data nyata hanya dipakai untuk menyebut populasi
 * aset yang sudah tercatat.
 */
export function WalkthroughBanner({
    totalAssets,
    hrefs,
    tenantCode,
}: {
    totalAssets: number;
    hrefs: {
        assets: string | null;
        labels: string | null;
        transfers: string | null;
        auditLogs: string | null;
    };
    tenantCode: string | null;
}) {
    const storageKey = `opti-asset.dashboard.guide.dismissed:${tenantCode ?? 'global'}`;

    const [dismissed, setDismissed] = useState(() => {
        if (typeof window === 'undefined') {
            return false;
        }

        try {
            return window.localStorage.getItem(storageKey) === '1';
        } catch {
            return false;
        }
    });
    const [expanded, setExpanded] = useState(false);

    const dismiss = () => {
        try {
            window.localStorage.setItem(storageKey, '1');
        } catch {
            // Penyimpanan bisa diblokir (mode privat); banner tetap ditutup.
        }

        setDismissed(true);
    };

    const steps: StepDef[] = [
        {
            key: 'intake',
            title: 'Pendataan & Klasifikasi',
            description:
                totalAssets > 0
                    ? `${num(totalAssets)} unit tercatat. Tambah unit atau impor spreadsheet ke Group/Kategori.`
                    : 'Input unit baru atau impor spreadsheet ke Group/Kategori.',
            icon: Shapes,
            href: hrefs.assets,
            tone: 'indigo',
        },
        {
            key: 'label',
            title: 'Cetak Label & Scan',
            description:
                'Buat barcode unik untuk identifikasi cepat via kamera/scanner.',
            icon: ScanBarcode,
            href: hrefs.labels,
            tone: 'teal',
        },
        {
            key: 'flow',
            title: 'Mutasi, Pinjam & Servis',
            description:
                'Catat perpindahan lokasi, peminjaman unit, dan jadwal servis berkala.',
            icon: Tags,
            href: hrefs.transfers,
            tone: 'amber',
        },
        {
            key: 'audit',
            title: 'Stock Opname & Audit',
            description:
                'Cocokkan fisik aset di lapangan dan pantau riwayat audit trail.',
            icon: ClipboardCheck,
            href: hrefs.auditLogs,
            tone: 'violet',
        },
    ];

    if (dismissed) {
        return null;
    }

    return (
        <section
            aria-labelledby="walkthrough-title"
            className="flex w-full flex-col gap-4 rounded-xl border border-fc-border bg-fc-panel p-4 shadow-fc sm:p-5 print:hidden"
        >
            <div className="flex flex-row items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-fc-primary/15 bg-fc-primary-tint px-2.5 py-1 text-[11px] font-semibold tracking-wide text-fc-primary uppercase">
                        <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-fc-primary"
                        />
                        4 Langkah Utama
                    </div>
                    <h2
                        id="walkthrough-title"
                        className="font-jakarta text-[15px] font-bold tracking-tight text-fc-ink sm:text-base"
                    >
                        Panduan Penggunaan Aplikasi
                    </h2>
                    <p className="max-w-xl text-[12px] leading-snug text-fc-ink-muted">
                        Ikuti alur inti pengelolaan aset: dari pendataan,
                        pelabelan, perpindahan, hingga audit fisik.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {hrefs.assets ? (
                        <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            className="hidden h-8 gap-1.5 px-2.5 text-[12px] font-semibold text-fc-primary hover:bg-fc-primary-tint hover:text-fc-primary sm:inline-flex"
                        >
                            <Link href={hrefs.assets}>
                                Buka Data Aset
                                <ArrowRight
                                    aria-hidden="true"
                                    className="size-3.5"
                                />
                            </Link>
                        </Button>
                    ) : null}
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={dismiss}
                        aria-label="Tutup panduan"
                        className="size-8 text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink"
                    >
                        <X aria-hidden="true" className="size-4" />
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {steps.map((step, index) => (
                    <StepCard
                        key={step.key}
                        step={step}
                        index={index + 1}
                        className={cn(
                            index > 0 && !expanded && 'hidden sm:flex',
                        )}
                    />
                ))}
            </div>

            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setExpanded((value) => !value)}
                className="h-8 w-full gap-1.5 border-fc-border text-[12px] font-semibold text-fc-ink sm:hidden"
            >
                {expanded
                    ? 'Ringkas panduan'
                    : `Lihat ${steps.length - 1} langkah lainnya`}
            </Button>
        </section>
    );
}
