import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { ASSET_REPORT_COLUMNS } from '@/lib/asset-report-columns';
import type { AssetRow } from '@/lib/asset-report-columns';
import { StatusBadge } from '@/lib/asset-status';
import { CopyButton } from './copy-button';

type Props = {
    asset: AssetRow | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

/**
 * Detail aset dalam Sheet: seluruh field laporan (urutan kanonik kolom
 * exporter) apa adanya dari props halaman. Tutup dengan Esc dan manajemen
 * fokus ditangani Radix; tidak ada data tambahan yang diminta ke server.
 */
export function AssetDetailSheet({ asset, open, onOpenChange }: Props) {
    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            {asset && (
                <SheetContent
                    side="right"
                    className="flex w-full flex-col gap-0 sm:max-w-md"
                >
                    <SheetHeader className="border-b border-border pb-4">
                        <SheetTitle className="flex flex-wrap items-center gap-2 font-mono text-base tabular-nums">
                            {asset.kode_asset ?? 'Tanpa kode'}
                            <StatusBadge value={asset.status} />
                        </SheetTitle>
                        <SheetDescription>
                            {asset.item
                                ? `${asset.item.code ? `${asset.item.code} - ` : ''}${asset.item.name}`
                                : 'Item tidak tercatat'}
                            {' — seluruh field laporan untuk aset ini.'}
                        </SheetDescription>
                        {asset.kode_asset && (
                            <CopyButton
                                value={asset.kode_asset}
                                showText
                                className="mt-1 w-fit text-foreground"
                            />
                        )}
                    </SheetHeader>

                    <div className="-mt-2 min-h-0 flex-1 overflow-y-auto px-4 pb-6">
                        <dl className="divide-y divide-border">
                            {ASSET_REPORT_COLUMNS.map((col) => (
                                <div
                                    key={col.key}
                                    className="grid grid-cols-3 items-start gap-3 py-2.5"
                                >
                                    <dt className="text-xs font-medium text-muted-foreground">
                                        {col.label}
                                    </dt>
                                    <dd className="col-span-2 min-w-0 text-sm text-foreground">
                                        {col.render(asset)}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </SheetContent>
            )}
        </Sheet>
    );
}
