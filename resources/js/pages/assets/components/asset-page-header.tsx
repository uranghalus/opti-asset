import { Link, usePage } from '@inertiajs/react';
import { Plus, QrCode, UploadCloud } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useCan } from '@/hooks/use-can';
import { withReturnTo } from '@/lib/asset-return';
import { LEVEL_SHORT } from '@/lib/classification-levels';
import { create, labelsBatch } from '@/routes/tenant/assets';
import type { ClassificationLevel } from '@/types/classification';

/**
 * Kepala halaman Aset (gaya Stitch "Data Aset"): eyebrow seksi + judul 24px,
 * baris hitungan sebaris, dan aksi utama kanan (Impor Spreadsheet, Cetak
 * Label Massal, Tambah Aset). Navigasi drill-down tetap lewat breadcrumb.
 */
export function AssetsPageHeader({
    selectedCount,
    total,
    activeFilterCount,
    scopeNode,
    descendantFallback,
    onToggleDrawer,
    onOpenImport,
}: {
    selectedCount: number;
    selectedIds: string[];
    total: number;
    activeFilterCount: number;
    breadcrumb: Array<{
        id: string;
        level: ClassificationLevel;
        code: string | null;
        name: string;
    }>;
    scopeNode: {
        level: ClassificationLevel;
        name: string;
        code: string | null;
    } | null;
    descendantFallback: boolean;
    onToggleDrawer: () => void;
    onOpenImport: () => void;
}) {
    const { can } = useCan();
    const page = usePage().props as {
        tenant?: { code: string; name?: string } | null;
    };
    const tenantCode = page.tenant?.code;
    const tenantName = page.tenant?.name ?? null;
    const canCreate = can('asset.create');
    const scopeCode = scopeNode?.code ?? null;
    const scopeLevelLabel = scopeNode ? LEVEL_SHORT[scopeNode.level] : null;

    return (
        <header
            aria-label="Kendali aset"
            className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center print:break-inside-avoid"
        >
            <div className="flex min-w-0 flex-col gap-1">
                <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold tracking-wider text-accent-brand uppercase">
                        01 / Inventaris Fisik
                    </span>
                    <span aria-hidden className="text-subtle">
                        •
                    </span>
                    <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase tabular-nums">
                        Sync: Real-time
                    </span>
                </div>

                <div className="flex min-w-0 flex-wrap items-baseline gap-3">
                    <h1 className="flex min-w-0 items-baseline gap-2 text-2xl leading-[30px] font-bold tracking-tight text-foreground">
                        <span className="truncate">
                            {scopeNode?.name ?? 'Data Aset'}
                        </span>
                        {scopeCode && (
                            <span className="shrink-0 rounded-md bg-surface-sunken px-1.5 py-0.5 font-mono text-xs font-semibold text-muted-foreground">
                                {scopeCode}
                            </span>
                        )}
                        {scopeLevelLabel && (
                            <span className="shrink-0 text-xs font-medium text-muted-foreground">
                                {scopeLevelLabel}
                            </span>
                        )}
                    </h1>

                    <p
                        aria-live="polite"
                        className="min-w-0 text-[13px] text-muted-foreground"
                    >
                        <span className="font-semibold text-foreground tabular-nums">
                            {total}
                        </span>{' '}
                        unit aset terkelola
                        {tenantName ? (
                            <>
                                {' '}
                                di{' '}
                                <span className="font-medium text-foreground">
                                    {tenantName}
                                </span>
                            </>
                        ) : (
                            '.'
                        )}
                        {descendantFallback && (
                            <span className="ml-2 rounded-sm bg-surface-sunken px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                termasuk aset sub-scope
                            </span>
                        )}
                        {activeFilterCount > 0 &&
                            ` · ${activeFilterCount} filter aktif`}
                        {selectedCount > 0 && ` · ${selectedCount} dipilih`}
                    </p>
                </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 print:hidden">
                <Button
                    variant="outline"
                    onClick={onToggleDrawer}
                    className="h-9 rounded-lg border-border bg-card px-3.5 text-[13px] font-medium text-foreground hover:bg-background xl:hidden"
                >
                    Indeks klasifikasi
                </Button>

                {canCreate && (
                    <>
                        <Button
                            variant="outline"
                            onClick={onOpenImport}
                            className="h-9 gap-1.5 rounded-lg border-border bg-card px-3.5 text-[13px] font-medium text-foreground hover:bg-background"
                        >
                            <UploadCloud className="size-[17px] text-muted-foreground" />
                            Impor Spreadsheet
                        </Button>

                        {tenantCode && (
                            <Link
                                href={labelsBatch.url({ tenant: tenantCode })}
                            >
                                <Button
                                    variant="outline"
                                    className="h-9 gap-1.5 rounded-lg border-border bg-card px-3.5 text-[13px] font-medium text-foreground hover:bg-background"
                                >
                                    <QrCode className="size-[17px] text-muted-foreground" />
                                    Cetak Label Massal
                                </Button>
                            </Link>
                        )}

                        <Link
                            href={withReturnTo(
                                create.url({ tenant: tenantCode as string }),
                            )}
                        >
                            <Button className="h-9 gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover">
                                <Plus className="size-[17px]" />
                                Tambah Aset
                            </Button>
                        </Link>
                    </>
                )}
            </div>
        </header>
    );
}
