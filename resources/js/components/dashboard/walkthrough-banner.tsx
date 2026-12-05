import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import {
    ArrowRight,
    BookOpen,
    Check,
    Printer,
    ScanLine,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { num } from './register-types';

type StepDef = {
    key: string;
    title: string;
    description: string;
    icon: LucideIcon;
    href: string | null;
    cta: string;
};

function StepCard({
    step,
    index,
    state,
}: {
    step: StepDef;
    index: number;
    state: 'done' | 'active' | 'next';
}) {
    const Icon = step.icon;

    return (
        <div
            className={cn(
                'flex flex-col justify-between gap-3 rounded-lg border p-4',
                state === 'done' && 'border-border bg-card',
                state === 'active' &&
                    'border-2 border-accent-brand bg-accent-brand/5',
                state === 'next' && 'border-border bg-muted/40',
            )}
        >
            <div className="flex items-center justify-between gap-2">
                <span
                    aria-hidden="true"
                    className={cn(
                        'flex size-6 items-center justify-center rounded-full text-xs font-bold tabular-nums',
                        state === 'done' && 'bg-success/10 text-success',
                        state === 'active' &&
                            'bg-accent-brand text-accent-brand-ink',
                        state === 'next' && 'bg-muted text-muted-foreground',
                    )}
                >
                    {state === 'done' ? (
                        <Check className="size-3.5" strokeWidth={3} />
                    ) : (
                        index
                    )}
                </span>

                <span
                    className={cn(
                        'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                        state === 'done' && 'bg-success/10 text-success',
                        state === 'active' &&
                            'bg-accent-brand/15 text-foreground',
                        state === 'next' && 'bg-muted text-muted-foreground',
                    )}
                >
                    {state === 'done'
                        ? 'Selesai'
                        : state === 'active'
                          ? 'Langkah Aktif'
                          : 'Berikutnya'}
                </span>
            </div>

            <div>
                <p className="text-sm font-semibold text-foreground">
                    {index}. {step.title}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                    {step.description}
                </p>
            </div>

            {state === 'active' && step.href ? (
                <Button
                    asChild
                    size="sm"
                    className="w-fit gap-1.5 bg-accent-brand font-semibold text-accent-brand-ink hover:bg-accent-brand-hover"
                >
                    <Link href={step.href}>
                        <Icon aria-hidden="true" className="size-4" />
                        {step.cta}
                        <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                </Button>
            ) : null}
        </div>
    );
}

/**
 * Banner onboarding "Panduan Mulai Cepat" — mengikuti blok walkthrough pada
 * screen Stitch *Dashboard Operasional Aset*: badge progres, judul, bar
 * progres, tombol dokumentasi/tutup, lalu empat kartu langkah.
 *
 * Status tiap langkah dihitung dari data nyata: langkah 1 selesai ketika
 * tenant sudah punya aset terklasifikasi. Cetak label, mutasi/servis, dan
 * stock opname belum punya pelacakan progres di backend, sehingga langkah
 * berikutnya berstatus aktif/berikutnya apa adanya — tidak ada centang palsu.
 */
export function WalkthroughBanner({
    totalAssets,
    integrityScore,
    hrefs,
}: {
    totalAssets: number;
    integrityScore: number;
    hrefs: {
        assets: string | null;
        labels: string | null;
        transfers: string | null;
        auditLogs: string | null;
    };
}) {
    const [dismissed, setDismissed] = useState(false);

    const steps: StepDef[] = [
        {
            key: 'import',
            title: 'Impor & Klasifikasi',
            description:
                totalAssets > 0
                    ? `${num(totalAssets)} aset telah terklasifikasi.`
                    : 'Impor data aset dan kelompokkan sesuai struktur klasifikasi.',
            icon: SlidersHorizontal,
            href: hrefs.assets,
            cta: 'Impor Aset',
        },
        {
            key: 'labels',
            title: 'Cetak Label & Barcode',
            description:
                'Cetak label kode unik agar aset siap dipindai di lapangan.',
            icon: Printer,
            href: hrefs.labels,
            cta: 'Mulai Cetak Label',
        },
        {
            key: 'mutation',
            title: 'Mutasi & Servis',
            description:
                'Kelola perpindahan lokasi, peminjaman, & jadwal servis.',
            icon: ScanLine,
            href: hrefs.transfers,
            cta: 'Kelola Mutasi',
        },
        {
            key: 'opname',
            title: 'Stock Opname',
            description: 'Audit kesesuaian fisik aset secara real-time.',
            icon: BookOpen,
            href: hrefs.auditLogs,
            cta: 'Lihat Audit',
        },
    ];

    const completed = totalAssets > 0 && integrityScore > 0 ? 1 : 0;
    const activeIndex = completed;
    const progress = Math.round((completed / steps.length) * 100);

    if (dismissed) {
        return null;
    }

    return (
        <section
            aria-labelledby="walkthrough-title"
            className="flex w-full flex-col gap-4 rounded-lg border border-border bg-card p-5 print:hidden"
        >
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-2 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold tracking-wider text-primary-foreground uppercase tabular-nums">
                        <span
                            aria-hidden="true"
                            className="size-2 rounded-full bg-accent-brand"
                        />
                        Panduan Mulai Cepat • {activeIndex + 1}/{steps.length}
                    </div>
                    <h2
                        id="walkthrough-title"
                        className="text-lg font-semibold text-foreground"
                    >
                        Siapkan Sistem Manajemen Aset Anda
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Selesaikan 4 langkah inti untuk mengaktifkan pelacakan
                        barcode &amp; audit fisik.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                        <Progress
                            value={progress}
                            aria-label={`Progres panduan ${progress} persen`}
                            className="h-2 w-32 bg-muted [&_[data-slot=progress-indicator]]:bg-accent-brand"
                        />
                        <span className="text-xs font-semibold text-foreground tabular-nums">
                            {progress}% Selesai
                        </span>
                    </div>

                    {hrefs.assets ? (
                        <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="gap-1.5"
                        >
                            <Link href={hrefs.assets}>
                                <BookOpen
                                    aria-hidden="true"
                                    className="size-4"
                                />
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
                        variant="outline"
                        size="sm"
                        onClick={() => setDismissed(true)}
                        className="gap-1.5"
                    >
                        Tutup Panduan
                        <X aria-hidden="true" className="size-3.5" />
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {steps.map((step, i) => {
                    const state =
                        i < completed
                            ? 'done'
                            : i === activeIndex
                              ? 'active'
                              : 'next';

                    return (
                        <StepCard
                            key={step.key}
                            step={step}
                            index={i + 1}
                            state={state}
                        />
                    );
                })}
            </div>
        </section>
    );
}
