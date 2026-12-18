import { Info, Loader2, Network, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';
import { numId } from '@/pages/assets/components/figma-tokens';
import type {
    ClassificationLevel,
    ClassificationNode,
} from '@/types/classification';
import { LEVEL_LABELS } from '@/types/classification';
import {
    LEVEL_ORDER,
    PAGE_LEVEL_LABELS,
    descendantBreakdown,
    findInfo,
    pathLabelOf,
} from './classification-utils';

export type DeleteState = {
    level: ClassificationLevel;
    item: ClassificationNode;
};

export function ClassificationDeleteDialog({
    deleteState,
    groups,
    deleting,
    onClose,
    onConfirm,
}: {
    deleteState: DeleteState | null;
    groups: ClassificationNode[];
    deleting: boolean;
    onClose: () => void;
    onConfirm: () => void;
}) {
    const deleteBreakdown = deleteState
        ? descendantBreakdown(
              findInfo(groups, deleteState.item.id)?.node ?? deleteState.item,
          )
        : null;

    const affectedParts =
        deleteState && deleteBreakdown
            ? (
                  Object.entries(deleteBreakdown) as [
                      Exclude<ClassificationLevel, 'group'>,
                      number,
                  ][]
              )
                  .filter(([, count]) => count > 0)
                  .map(
                      ([levelKey, count]) =>
                          `${numId(count)} ${LEVEL_LABELS[levelKey]}`,
                  )
            : [];

    const deleteParent = deleteState
        ? (findInfo(groups, deleteState.item.id)?.parent ?? null)
        : null;
    const deletePath = deleteParent ? pathLabelOf(groups, deleteParent.id) : null;

    return (
        <Dialog
            open={deleteState !== null}
            onOpenChange={(open) => !open && !deleting && onClose()}
        >
            <DialogContent className="max-w-lg gap-0 overflow-hidden border-fc-border bg-fc-canvas p-0">
                {deleteState && (
                    <>
                        <div className="flex items-start gap-3.5 border-b border-fc-border-soft bg-fc-panel px-6 py-4">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-fc-red-tint text-fc-red-deep">
                                <TriangleAlert
                                    className="size-5"
                                    aria-hidden="true"
                                />
                            </div>
                            <div className="min-w-0 pr-8">
                                <DialogTitle className="font-jakarta text-[16px] font-bold text-fc-ink">
                                    Hapus Klasifikasi
                                </DialogTitle>
                                <DialogDescription className="mt-0.5 text-[13px] text-fc-ink-muted">
                                    Tindakan ini akan menghapus simpul
                                    klasifikasi dari struktur hierarki aset.
                                </DialogDescription>
                            </div>
                        </div>

                        <div className="space-y-4 px-6 py-5">
                            <div className="space-y-2 rounded-[10px] border border-fc-border-soft bg-fc-panel p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex min-w-0 items-center gap-2">
                                        {deleteState.item.code && (
                                            <span className="shrink-0 rounded border border-fc-border bg-fc-canvas px-2 py-0.5 font-mono text-[11px] font-semibold text-fc-ink">
                                                {deleteState.item.code}
                                            </span>
                                        )}
                                        <span className="truncate text-[14px] font-semibold text-fc-ink">
                                            {deleteState.item.name}
                                        </span>
                                    </div>
                                    <span className="shrink-0 rounded-md bg-fc-primary-tint px-2 py-0.5 text-[11px] font-semibold text-fc-indigo-ink">
                                        {PAGE_LEVEL_LABELS[deleteState.level]}{' '}
                                        (Level{' '}
                                        {LEVEL_ORDER.indexOf(deleteState.level) +
                                            1}
                                        )
                                    </span>
                                </div>
                                {deletePath && (
                                    <div className="flex items-center gap-1.5 text-[12px] text-fc-ink-muted">
                                        <Network
                                            className="size-3.5 shrink-0"
                                            aria-hidden="true"
                                        />
                                        <span className="truncate">
                                            {deletePath}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-start gap-2.5 rounded-[10px] border border-fc-red/20 bg-fc-red-tint p-3.5">
                                <Info
                                    className="mt-0.5 size-4 shrink-0 text-fc-red-deep"
                                    aria-hidden="true"
                                />
                                <p className="text-[13px] leading-relaxed text-fc-ink">
                                    Klasifikasi ini terhubung dengan{' '}
                                    <strong className="font-semibold tabular-nums">
                                        {numId(deleteState.item.asset_count)}{' '}
                                        unit aset
                                    </strong>
                                    . Menghapus klasifikasi akan melepas relasi
                                    ruas ini, mencatat aktivitas di{' '}
                                    <strong className="font-semibold">
                                        Audit Trail
                                    </strong>
                                    ,{' '}
                                    {deleteState.level === 'group' ? (
                                        <>
                                            dan memindahkan aset terkait ke
                                            status{' '}
                                            <em className="italic">
                                                Belum Terklasifikasi
                                            </em>{' '}
                                            (FR-02.5).
                                        </>
                                    ) : (
                                        <>
                                            dan aset tetap terklasifikasi pada
                                            tingkat induk di atasnya.
                                        </>
                                    )}
                                    {affectedParts.length > 0 && (
                                        <>
                                            {' '}
                                            Turunan yang ikut terhapus:{' '}
                                            <strong>
                                                {affectedParts.join(', ')}
                                            </strong>
                                            .
                                        </>
                                    )}
                                </p>
                            </div>
                        </div>

                        <DialogFooter className="border-t border-fc-border-soft bg-fc-panel px-6 py-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClose}
                                disabled={deleting}
                                className="h-9 rounded-lg border-fc-border bg-fc-canvas text-[13px] font-semibold text-fc-ink hover:bg-fc-track"
                            >
                                Batal
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                onClick={onConfirm}
                                disabled={deleting}
                                className="h-9 rounded-lg text-[13px] font-semibold"
                            >
                                {deleting ? (
                                    <>
                                        <Loader2 className="mr-1.5 size-4 animate-spin" />
                                        Menghapus...
                                    </>
                                ) : (
                                    'Hapus Klasifikasi'
                                )}
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

export function ClassificationBulkDeleteDialog({
    open,
    level,
    selectedItems,
    deleting,
    onClose,
    onConfirm,
}: {
    open: boolean;
    level: ClassificationLevel;
    selectedItems: ClassificationNode[];
    deleting: boolean;
    onClose: () => void;
    onConfirm: () => void;
}) {
    const totalLinkedAssets = selectedItems.reduce(
        (sum, item) => sum + item.asset_count,
        0,
    );

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => !next && !deleting && onClose()}
        >
            <DialogContent className="max-w-lg gap-0 overflow-hidden border-fc-border bg-fc-canvas p-0">
                <div className="flex items-start gap-3.5 border-b border-fc-border-soft bg-fc-panel px-6 py-4">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-fc-red-tint text-fc-red-deep">
                        <TriangleAlert
                            className="size-5"
                            aria-hidden="true"
                        />
                    </div>
                    <div className="min-w-0 pr-8">
                        <DialogTitle className="font-jakarta text-[16px] font-bold text-fc-ink">
                            Hapus {numId(selectedItems.length)}{' '}
                            {PAGE_LEVEL_LABELS[level]}?
                        </DialogTitle>
                        <DialogDescription className="mt-0.5 text-[13px] text-fc-ink-muted">
                            Seluruh simpul terpilih beserta turunannya akan
                            dihapus secara atomik dan dicatat ke Audit Trail.
                        </DialogDescription>
                    </div>
                </div>

                <div className="space-y-4 px-6 py-5">
                    <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-[10px] border border-fc-border-soft bg-fc-panel p-3">
                        {selectedItems.map((item) => (
                            <div
                                key={item.id}
                                className="flex items-center justify-between gap-2 text-[13px]"
                            >
                                <div className="flex min-w-0 items-center gap-2">
                                    {item.code && (
                                        <span className="shrink-0 rounded border border-fc-border bg-fc-canvas px-1.5 py-0.5 font-mono text-[11px] font-semibold text-fc-ink-muted">
                                            {item.code}
                                        </span>
                                    )}
                                    <span className="truncate font-medium text-fc-ink">
                                        {item.name}
                                    </span>
                                </div>
                                <span className="shrink-0 text-[12px] text-fc-ink-muted tabular-nums">
                                    {numId(item.asset_count)} unit
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="flex items-start gap-2.5 rounded-[10px] border border-fc-red/20 bg-fc-red-tint p-3.5 text-[13px] text-fc-ink">
                        <Info
                            className="mt-0.5 size-4 shrink-0 text-fc-red-deep"
                            aria-hidden="true"
                        />
                        <p className="leading-relaxed">
                            Terdapat total{' '}
                            <strong className="font-semibold tabular-nums">
                                {numId(totalLinkedAssets)} unit aset
                            </strong>{' '}
                            pada simpul terpilih. Tindakan ini tidak dapat
                            dibatalkan.
                        </p>
                    </div>
                </div>

                <DialogFooter className="border-t border-fc-border-soft bg-fc-panel px-6 py-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={deleting}
                        className="h-9 rounded-lg border-fc-border bg-fc-canvas text-[13px] font-semibold text-fc-ink hover:bg-fc-track"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={onConfirm}
                        disabled={deleting || selectedItems.length === 0}
                        className="h-9 rounded-lg text-[13px] font-semibold"
                    >
                        {deleting ? (
                            <>
                                <Loader2 className="mr-1.5 size-4 animate-spin" />
                                Menghapus...
                            </>
                        ) : (
                            `Hapus ${numId(selectedItems.length)} Item`
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
