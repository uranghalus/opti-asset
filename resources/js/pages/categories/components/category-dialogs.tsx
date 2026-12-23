import { Sparkles, TriangleAlert } from 'lucide-react';
import { useMemo, useState  } from 'react';
import type {FormEvent} from 'react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { numId } from '@/pages/assets/components/figma-tokens';

import { LEVEL_LABELS } from './category-tokens';
import type { CategoryFormData, CategoryRecord, ClassificationLevel, ClassificationOption, GroupOption } from './types';

const NONE = '__none__';

const fieldInputClass =
    'h-11! rounded-lg border-fc-border bg-card text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30 aria-invalid:border-destructive';

const labelClass = 'text-[12px] leading-4 font-semibold tracking-[0.1px] text-fc-ink';

const selectTriggerClass =
    'h-11! w-full rounded-lg border-fc-border bg-card text-[13px] text-fc-ink focus-visible:border-fc-primary focus-visible:ring-fc-primary/30 disabled:opacity-60';

function FieldError({ message }: { message?: string }) {
    if (!message) {
        return null;
    }

    return (
        <p role="alert" className="text-[11px] leading-[14px] font-medium text-destructive">
            {message}
        </p>
    );
}

type CascadeState = {
    group: string;
    category: string;
    cluster: string;
    subCluster: string;
};

const EMPTY_CASCADE: CascadeState = { group: '', category: '', cluster: '', subCluster: '' };

function cascadeFromEditing(editing: CategoryRecord | null): CascadeState {
    if (!editing) {
        return { ...EMPTY_CASCADE };
    }

    return {
        group: editing.chain[0]?.id ?? '',
        category: editing.chain[1]?.id ?? '',
        cluster: editing.chain[2]?.id ?? '',
        subCluster: editing.chain[3]?.id ?? '',
    };
}

/**
 * Dialog tambah / ubah kategori (frame FigCraft `28080`): callout netral,
 * 4 select cascade (Golongan wajib), preview kode otomatis, Nama Kategori.
 */
export function CategoryFormDialog({
    open,
    editing,
    values,
    errors,
    processing,
    groups,
    optionCategories,
    optionClusters,
    optionSubClusters,
    onNameChange,
    onClassificationChange,
    onSubmit,
    onClose,
}: {
    open: boolean;
    editing: CategoryRecord | null;
    values: CategoryFormData;
    errors: Partial<Record<keyof CategoryFormData, string>>;
    processing: boolean;
    groups: GroupOption[];
    optionCategories: ClassificationOption[];
    optionClusters: ClassificationOption[];
    optionSubClusters: ClassificationOption[];
    onNameChange: (value: string) => void;
    onClassificationChange: (level: ClassificationLevel, id: string) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onClose: () => void;
}) {
    const [cascade, setCascade] = useState<CascadeState>(EMPTY_CASCADE);
    const [cascadeKey, setCascadeKey] = useState<string>('');

    // Sinkronkan cascade dari kategori yang diedit saat dialog dibuka
    // (pola penyesuaian state saat render seperti items/Index.tsx).
    const nextKey = open ? (editing?.id ?? 'new') : '';

    if (open && nextKey !== cascadeKey) {
        setCascadeKey(nextKey);
        setCascade(cascadeFromEditing(editing));
    }

    const cascadeCategories = useMemo(
        () => optionCategories.filter((item) => !cascade.group || item.asset_group_id === cascade.group),
        [optionCategories, cascade.group],
    );
    const cascadeClusters = useMemo(
        () => optionClusters.filter((item) => !cascade.category || item.asset_category_id === cascade.category),
        [optionClusters, cascade.category],
    );
    const cascadeSubClusters = useMemo(
        () => optionSubClusters.filter((item) => !cascade.cluster || item.asset_cluster_id === cascade.cluster),
        [optionSubClusters, cascade.cluster],
    );

    const selectedLevel: ClassificationLevel | null = cascade.subCluster
        ? 'SUBCLUSTER'
        : cascade.cluster
          ? 'CLUSTER'
          : cascade.category
            ? 'CATEGORY'
            : cascade.group
              ? 'GROUP'
              : null;

    const selectedNode: ClassificationOption | null =
        cascadeSubClusters.find((item) => item.id === cascade.subCluster) ??
        cascadeClusters.find((item) => item.id === cascade.cluster) ??
        cascadeCategories.find((item) => item.id === cascade.category) ??
        groups.find((item) => item.id === cascade.group) ??
        null;

    const previewCode = useMemo(() => {
        const codes = [
            groups.find((item) => item.id === cascade.group)?.code,
            cascadeCategories.find((item) => item.id === cascade.category)?.code,
            cascadeClusters.find((item) => item.id === cascade.cluster)?.code,
            cascadeSubClusters.find((item) => item.id === cascade.subCluster)?.code,
        ]
            .filter((code): code is string => Boolean(code))
            .join('.');

        return codes === '' ? null : codes;
    }, [cascade, groups, cascadeCategories, cascadeClusters, cascadeSubClusters]);

    const classificationError = errors.classification_type ?? errors.classification_id;

    /** Pilih node terdalam: sinkronkan cascade bawah + form classification + auto-fill nama. */
    const selectLevelNode = (state: CascadeState, level: ClassificationLevel, node: ClassificationOption | null) => {
        setCascade(state);

        if (node) {
            onClassificationChange(level, node.id);
        }
    };

    const pickGroup = (value: string) => {
        const next: CascadeState = { group: value, category: '', cluster: '', subCluster: '' };
        const group = groups.find((item) => item.id === value) ?? null;
        selectLevelNode(next, 'GROUP', group);

        if (!editing) {
            onNameChange(group?.name ?? '');
        }
    };

    const pickCategory = (value: string) => {
        const next: CascadeState = { ...cascade, category: value, cluster: '', subCluster: '' };

        if (!value) {
            setCascade(next);

            return;
        }

        selectLevelNode(next, 'CATEGORY', cascadeCategories.find((item) => item.id === value) ?? null);

        if (!editing) {
            onNameChange(cascadeCategories.find((item) => item.id === value)?.name ?? '');
        }
    };

    const pickCluster = (value: string) => {
        const next: CascadeState = { ...cascade, cluster: value, subCluster: '' };

        if (!value) {
            setCascade(next);

            return;
        }

        selectLevelNode(next, 'CLUSTER', cascadeClusters.find((item) => item.id === value) ?? null);

        if (!editing) {
            onNameChange(cascadeClusters.find((item) => item.id === value)?.name ?? '');
        }
    };

    const pickSubCluster = (value: string) => {
        const next: CascadeState = { ...cascade, subCluster: value };

        if (!value) {
            setCascade(next);

            return;
        }

        selectLevelNode(next, 'SUBCLUSTER', cascadeSubClusters.find((item) => item.id === value) ?? null);

        if (!editing) {
            onNameChange(cascadeSubClusters.find((item) => item.id === value)?.name ?? '');
        }
    };

    return (
        <Dialog open={open} onOpenChange={(next) => !next && !processing && onClose()}>
            <DialogContent className="bg-card p-6 sm:max-w-[640px]">
                <DialogHeader>
                    <DialogTitle className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.2px] text-fc-ink">
                        {editing ? 'Ubah Kategori' : 'Tambah Kategori'}
                    </DialogTitle>
                    <DialogDescription className="text-[13px] leading-[18px] text-fc-ink-muted">
                        Hubungkan kategori master dengan salah satu level struktur klasifikasi aset.
                    </DialogDescription>
                </DialogHeader>

                <div className="rounded-lg border border-fc-border bg-fc-panel px-4 py-3">
                    <p className="text-[12px] leading-4 text-fc-ink-muted">
                        Pilih node klasifikasi paling spesifik (Golongan &rarr; Kategori &rarr; Cluster &rarr; Sub
                        Cluster). Kode kategori dibuat otomatis dari kode node terpilih, dan nama terisi dari node
                        saat membuat baru.
                    </p>
                </div>

                <form onSubmit={onSubmit} className="flex flex-col gap-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="category-group" className={labelClass}>
                                Golongan <span aria-hidden="true" className="text-destructive">*</span>
                            </Label>
                            <Select
                                value={cascade.group || NONE}
                                onValueChange={(next) => pickGroup(next === NONE ? '' : next)}
                            >
                                <SelectTrigger
                                id="category-group"
                                aria-label="Pilih golongan"
                                aria-invalid={classificationError ? true : undefined}
                                aria-describedby={classificationError ? 'category-group-error' : undefined}
                                className={selectTriggerClass}
                            >
                                    <SelectValue placeholder="Pilih golongan" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NONE}>Pilih golongan</SelectItem>
                                    {groups.map((group) => (
                                        <SelectItem key={group.id} value={group.id}>
                                            {group.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <span id="category-group-error">
                                <FieldError message={classificationError} />
                            </span>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="category-classification-category" className={labelClass}>
                                Kategori
                            </Label>
                            <Select
                                value={cascade.category || NONE}
                                onValueChange={(next) => pickCategory(next === NONE ? '' : next)}
                                disabled={!cascade.group}
                            >
                                <SelectTrigger
                                    id="category-classification-category"
                                    aria-label="Pilih kategori klasifikasi"
                                    className={selectTriggerClass}
                                >
                                    <SelectValue placeholder="Tanpa kategori" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NONE}>Tanpa kategori</SelectItem>
                                    {cascadeCategories.map((option) => (
                                        <SelectItem key={option.id} value={option.id}>
                                            {option.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="category-classification-cluster" className={labelClass}>
                                Cluster
                            </Label>
                            <Select
                                value={cascade.cluster || NONE}
                                onValueChange={(next) => pickCluster(next === NONE ? '' : next)}
                                disabled={!cascade.category}
                            >
                                <SelectTrigger
                                    id="category-classification-cluster"
                                    aria-label="Pilih cluster"
                                    className={selectTriggerClass}
                                >
                                    <SelectValue placeholder="Tanpa cluster" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NONE}>Tanpa cluster</SelectItem>
                                    {cascadeClusters.map((option) => (
                                        <SelectItem key={option.id} value={option.id}>
                                            {option.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="category-classification-sub-cluster" className={labelClass}>
                                Sub Cluster
                            </Label>
                            <Select
                                value={cascade.subCluster || NONE}
                                onValueChange={(next) => pickSubCluster(next === NONE ? '' : next)}
                                disabled={!cascade.cluster}
                            >
                                <SelectTrigger
                                    id="category-classification-sub-cluster"
                                    aria-label="Pilih sub cluster"
                                    className={selectTriggerClass}
                                >
                                    <SelectValue placeholder="Tanpa sub cluster" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NONE}>Tanpa sub cluster</SelectItem>
                                    {cascadeSubClusters.map((option) => (
                                        <SelectItem key={option.id} value={option.id}>
                                            {option.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="category-name" className={labelClass}>
                            Nama Kategori <span aria-hidden="true" className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="category-name"
                            name="name"
                            value={values.name}
                            onChange={(event) => onNameChange(event.target.value)}
                            placeholder="Contoh: Laptop Operasional"
                            autoComplete="off"
                            required
                            aria-invalid={errors.name ? true : undefined}
                            aria-describedby={errors.name ? 'category-name-error' : undefined}
                            className={fieldInputClass}
                        />
                        <span id="category-name-error">
                            <FieldError message={errors.name} />
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-fc-border-soft bg-fc-panel px-3 py-2">
                        <span className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted">
                            Kode otomatis {selectedLevel ? `(${LEVEL_LABELS[selectedLevel]})` : ''}
                        </span>
                        <span
                            className={cn(
                                'font-mono text-[12px] leading-4 font-semibold text-fc-indigo-ink tabular-nums',
                                !previewCode && 'text-fc-ink-muted',
                            )}
                        >
                            {previewCode ?? '—'}
                        </span>
                    </div>

                    {!selectedLevel || !selectedNode ? (
                        <p role="alert" className="text-[12px] leading-4 font-medium text-destructive">
                            Pilih minimal satu golongan dari klasifikasi.
                        </p>
                    ) : null}

                    <DialogFooter className="mt-1 flex flex-row justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={processing}
                            className="min-h-11 rounded-lg font-semibold"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="min-h-11 rounded-lg bg-fc-primary font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                        >
                            {processing ? <Spinner className="mr-2 size-4" aria-hidden="true" /> : null}
                            {editing ? 'Simpan Perubahan' : 'Tambah Kategori'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/** Konfirmasi hapus satu kategori; menyebut jumlah item terdampak (data nyata). */
export function CategoryDeleteDialog({
    category,
    deleting,
    onConfirm,
    onClose,
}: {
    category: CategoryRecord | null;
    deleting: boolean;
    onConfirm: () => void;
    onClose: () => void;
}) {
    return (
        <Dialog open={category !== null} onOpenChange={(next) => !next && !deleting && onClose()}>
            <DialogContent className="bg-card p-6 sm:max-w-[440px]">
                <DialogHeader>
                    <span className="mb-1 inline-flex size-10 items-center justify-center rounded-lg bg-fc-red-tint text-fc-red-deep">
                        <TriangleAlert className="size-5" strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <DialogTitle className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.2px] text-fc-ink">
                        Hapus Kategori
                    </DialogTitle>
                    <DialogDescription className="text-[13px] leading-[18px] text-fc-ink-muted">
                        Yakin ingin menghapus kategori <strong className="font-semibold text-fc-ink">{category?.name}</strong>
                        {category?.code ? ` (${category.code})` : ''}?
                        {category && category.item_count > 0 ? (
                            <>
                                {' '}
                                <strong className="font-semibold text-fc-ink">
                                    {numId(category.item_count)} item
                                </strong>{' '}
                                akan kehilangan kategori ini (item tidak ikut terhapus).
                            </>
                        ) : null}{' '}
                        Tindakan ini tidak dapat dibatalkan.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="mt-2 flex flex-row justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={deleting}
                        className="min-h-11 rounded-lg font-semibold"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        onClick={onConfirm}
                        disabled={deleting}
                        className="min-h-11 rounded-lg bg-destructive font-semibold text-white hover:bg-destructive/90 dark:text-fc-canvas"
                    >
                        {deleting ? <Spinner className="mr-2 size-4" aria-hidden="true" /> : null}
                        Hapus
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/** Konfirmasi hapus massal kategori terpilih beserta dampak itemnya. */
export function CategoryBulkDeleteDialog({
    open,
    count,
    affectedItems,
    deleting,
    onConfirm,
    onClose,
}: {
    open: boolean;
    count: number;
    affectedItems: number;
    deleting: boolean;
    onConfirm: () => void;
    onClose: () => void;
}) {
    return (
        <Dialog open={open} onOpenChange={(next) => !next && !deleting && onClose()}>
            <DialogContent className="bg-card p-6 sm:max-w-[460px]">
                <DialogHeader>
                    <span className="mb-1 inline-flex size-10 items-center justify-center rounded-lg bg-fc-red-tint text-fc-red-deep">
                        <TriangleAlert className="size-5" strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <DialogTitle className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.2px] text-fc-ink">
                        Hapus Kategori Terpilih
                    </DialogTitle>
                    <DialogDescription className="text-[13px] leading-[18px] text-fc-ink-muted">
                        <strong className="font-semibold text-fc-ink tabular-nums">{numId(count)}</strong> kategori akan
                        dihapus
                        {affectedItems > 0 ? (
                            <>
                                {' '}
                                dan <strong className="font-semibold text-fc-ink tabular-nums">{numId(affectedItems)}</strong>{' '}
                                item akan kehilangan kategorinya
                            </>
                        ) : null}
                        . Tindakan ini tidak dapat dibatalkan.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="mt-2 flex flex-row justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={deleting}
                        className="min-h-11 rounded-lg font-semibold"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        onClick={onConfirm}
                        disabled={deleting}
                        className="min-h-11 rounded-lg bg-destructive font-semibold text-white hover:bg-destructive/90 dark:text-fc-canvas"
                    >
                        {deleting ? <Spinner className="mr-2 size-4" aria-hidden="true" /> : null}
                        Hapus {numId(count)} Kategori
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/** Konfirmasi "Buat dari Klasifikasi" (pengganti copy Generate). */
export function CategoryGenerateDialog({
    open,
    generating,
    categoryCount,
    onConfirm,
    onClose,
}: {
    open: boolean;
    generating: boolean;
    categoryCount: number;
    onConfirm: () => void;
    onClose: () => void;
}) {
    return (
        <Dialog open={open} onOpenChange={(next) => !next && !generating && onClose()}>
            <DialogContent className="bg-card p-6 sm:max-w-[460px]">
                <DialogHeader>
                    <span className="mb-1 inline-flex size-10 items-center justify-center rounded-lg bg-fc-primary-tint text-fc-indigo-ink">
                        <Sparkles className="size-5" strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <DialogTitle className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.2px] text-fc-ink">
                        Buat dari Klasifikasi
                    </DialogTitle>
                    <DialogDescription className="text-[13px] leading-[18px] text-fc-ink-muted">
                        Kategori baru dibuat otomatis dari node klasifikasi aset yang belum memiliki kategori{' '}
                        <strong className="font-semibold text-fc-ink tabular-nums">{numId(categoryCount)}</strong> kategori
                        ada saat ini. Kategori yang sudah ada tidak diduplikasi.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="mt-2 flex flex-row justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={generating}
                        className="min-h-11 rounded-lg font-semibold"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        onClick={onConfirm}
                        disabled={generating}
                        className="min-h-11 rounded-lg bg-fc-primary font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                    >
                        {generating ? <Spinner className="mr-2 size-4" aria-hidden="true" /> : null}
                        Buat Kategori
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
