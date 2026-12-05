import { Link, usePage } from '@inertiajs/react';
import { QrCode, Trash2, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { labels } from '@/routes/tenant/assets';

/**
 * Slip pilihan kaca — struk melayang saat ada pos terpilih,
 * berisi cap hitungan dan aksi: cetak label massal, batalkan, atau hapus
 * massal.
 */
export function AssetBulkToolbar({
    selectedCount,
    selectedIds,
    onClear,
    onBulkDelete,
}: {
    selectedCount: number;
    selectedIds: string[];
    onClear: () => void;
    onBulkDelete: () => void;
}) {
    const page = usePage().props as { tenant?: { code: string } | null };
    const tenantCode = page.tenant?.code;

    if (selectedCount === 0) {
        return null;
    }

    return (
        <div
            role="toolbar"
            aria-label="Aksi pilihan massal"
            className={cn(
                'stamp-slam fixed inset-x-3 z-40 flex items-center justify-between gap-3',
                'rounded-xl border border-border bg-card p-2.5 pl-4',
                'shadow-[var(--shadow-overlay)]',
                'bottom-[calc(72px+env(safe-area-inset-bottom))]',
                'lg:sticky lg:bottom-6 lg:mx-auto lg:w-fit lg:min-w-[420px]',
            )}
        >
            <span className="flex min-w-0 items-center gap-2.5 text-sm font-semibold text-foreground">
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary text-sm font-semibold text-primary-foreground tabular-nums">
                    {selectedCount}
                </span>
                <span className="truncate">aset dipilih</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={onClear}
                    aria-label="Batalkan pilihan"
                    className="size-10 rounded-md hover:bg-muted"
                >
                    <X className="size-4" />
                </Button>
                {tenantCode && (
                    <Button
                        asChild
                        variant="outline"
                        className="h-10 gap-2 px-3 font-medium"
                    >
                        <Link
                            href={labels.url(
                                { tenant: tenantCode },
                                { query: { ids: selectedIds } },
                            )}
                        >
                            <QrCode className="size-4" />
                            Cetak Label
                        </Link>
                    </Button>
                )}
                <Button
                    type="button"
                    variant="destructive"
                    onClick={onBulkDelete}
                    aria-label="Hapus semua yang dipilih"
                    className="h-10 gap-2 px-4 font-semibold"
                >
                    <Trash2 className="size-4" />
                    Hapus
                </Button>
            </span>
        </div>
    );
}
