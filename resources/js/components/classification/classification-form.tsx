import { useForm, usePage } from '@inertiajs/react';
import { Info, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    storeCategory,
    storeCluster,
    storeGroup,
    storeSubCluster,
    updateCategory,
    updateCluster,
    updateGroup,
    updateSubCluster,
} from '@/actions/App/Http/Controllers/AssetClassificationController';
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
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type {
    ClassificationFormValues,
    ClassificationLevel,
    ClassificationNode,
    ClassificationParentOption,
} from '@/types/classification';
import { LEVEL_LABELS, TIPE_LABELS } from '@/types/classification';

type RouteFn = (args?: any) => { url: string; method: string };

const STORE: Record<ClassificationLevel, RouteFn> = {
    group: storeGroup,
    category: storeCategory,
    cluster: storeCluster,
    'sub-cluster': storeSubCluster,
};

const UPDATE: Record<ClassificationLevel, RouteFn> = {
    group: updateGroup,
    category: updateCategory,
    cluster: updateCluster,
    'sub-cluster': updateSubCluster,
};

const ROUTE_PARAM: Record<ClassificationLevel, string> = {
    group: 'group',
    category: 'category',
    cluster: 'cluster',
    'sub-cluster': 'subCluster',
};

const PARENT_FIELD: Partial<Record<ClassificationLevel, string>> = {
    category: 'asset_group_id',
    cluster: 'asset_category_id',
    'sub-cluster': 'asset_cluster_id',
};

const TIPE_OPTIONS = ['peralatan', 'aktiva_tetap'] as const;

const LEVEL_OPTIONS: { value: ClassificationLevel; label: string }[] = [
    { value: 'group', label: 'Group (Level 1)' },
    { value: 'category', label: 'Category (Level 2)' },
    { value: 'cluster', label: 'Cluster (Level 3)' },
    { value: 'sub-cluster', label: 'Sub-cluster (Level 4)' },
];

const STATUS_OPTIONS = [
    { value: true, label: 'Aktif' },
    { value: false, label: 'Nonaktif' },
] as const;

const FIELD_CLASS =
    'h-10 rounded-[10px] border-fc-border bg-fc-canvas text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30';

const SELECT_CLASS =
    'h-10 w-full rounded-[10px] border border-fc-border bg-fc-canvas px-3 text-[13px] text-fc-ink focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-55';

type FormProps = {
    level: ClassificationLevel;
    parentId: string | null;
    parentType: string | null;
    parentOptionsByLevel: Record<
        ClassificationLevel,
        ClassificationParentOption[]
    >;
    currentParentLabel: string | null;
    item: ClassificationNode | null;
    onClose: () => void;
};

export function ClassificationForm({
    level,
    parentId,
    parentType,
    parentOptionsByLevel,
    currentParentLabel,
    item,
    onClose,
}: FormProps) {
    const page = usePage().props as { tenant?: { code: string } | null };
    const tenantCode = page.tenant?.code;
    const isEditing = item !== null;

    const [selectedLevel, setSelectedLevel] =
        useState<ClassificationLevel>(level);
    const [selectedParentId, setSelectedParentId] = useState<string | null>(
        () => {
            if (!parentId) {
                return parentOptionsByLevel[level]?.[0]?.id ?? null;
            }

            return parentOptionsByLevel[level]?.some(
                (option) => option.id === parentId,
            )
                ? parentId
                : null;
        },
    );

    const form = useForm<ClassificationFormValues>({
        code: item?.code ?? '',
        name: item?.name ?? '',
        description: item?.description ?? '',
        notes: item?.notes ?? '',
        classification_type:
            level === 'group'
                ? (item?.classification_type ?? '')
                : (parentType ?? ''),
        is_active: item?.is_active ?? true,
        asset_code_prefix: item?.asset_code_prefix ?? '',
    });

    const handleLevelChange = (next: ClassificationLevel) => {
        setSelectedLevel(next);
        setSelectedParentId(parentOptionsByLevel[next]?.[0]?.id ?? null);
    };

    const selectedParentOption = parentOptionsByLevel[selectedLevel]?.find(
        (option) => option.id === selectedParentId,
    );
    const effectiveParentType = selectedParentOption
        ? selectedParentOption.classificationType
        : parentType;

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!tenantCode) {
            return;
        }

        const parentField = PARENT_FIELD[selectedLevel];

        const options = {
            only: ['groups', 'classification_stats'],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                toast.success(
                    isEditing
                        ? `${LEVEL_LABELS[selectedLevel]} berhasil diperbarui.`
                        : `${LEVEL_LABELS[selectedLevel]} berhasil ditambahkan.`,
                );
            },
        };

        form.transform((data) => {
            const base = {
                code: data.code || null,
                name: data.name,
                description: data.description || null,
                asset_code_prefix: data.asset_code_prefix || null,
                is_active: data.is_active,
                ...(selectedLevel === 'sub-cluster'
                    ? { notes: data.notes || null }
                    : {}),
            };

            if (isEditing) {
                return base;
            }

            return {
                ...base,
                classification_type:
                    selectedLevel === 'group'
                        ? data.classification_type || null
                        : effectiveParentType || null,
                ...(parentField ? { [parentField]: selectedParentId } : {}),
            };
        });

        if (isEditing) {
            form.patch(
                UPDATE[selectedLevel]({
                    tenant: tenantCode,
                    [ROUTE_PARAM[selectedLevel]]: item.id,
                }).url,
                options,
            );
        } else {
            form.post(
                STORE[selectedLevel]({ tenant: tenantCode }).url,
                options,
            );
        }
    };

    const submitDisabled =
        form.processing ||
        (!isEditing && selectedLevel !== 'group' && selectedParentId === null);

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[92dvh] max-w-lg gap-0 overflow-hidden border-fc-border bg-fc-canvas p-0">
                <DialogHeader className="border-b border-fc-border-soft bg-fc-panel px-6 py-4">
                    <DialogTitle className="font-jakarta text-[16px] font-bold text-fc-ink">
                        {isEditing
                            ? 'Edit Klasifikasi'
                            : 'Tambah Klasifikasi Baru'}
                    </DialogTitle>
                    <DialogDescription className="text-[13px] text-fc-ink-muted">
                        {isEditing
                            ? 'Perbarui informasi, kode, prefix aset, atau status klasifikasi yang dipilih.'
                            : 'Buat Group, Category, Cluster, atau Sub-cluster dalam struktur hierarki aset.'}
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={handleSubmit}
                    className="flex max-h-[calc(92dvh-84px)] flex-col overflow-hidden"
                >
                    <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                        <div className="grid gap-2">
                            <Label className="text-[13px] font-semibold text-fc-ink">
                                Tingkat Klasifikasi
                            </Label>
                            <div
                                role="radiogroup"
                                aria-label="Tingkat Klasifikasi"
                                className="grid grid-cols-2 gap-2"
                            >
                                {LEVEL_OPTIONS.map((option) => {
                                    const selected =
                                        selectedLevel === option.value;

                                    return (
                                        <button
                                            key={option.value}
                                            type="button"
                                            role="radio"
                                            aria-checked={selected}
                                            disabled={isEditing}
                                            onClick={() =>
                                                handleLevelChange(option.value)
                                            }
                                            className={cn(
                                                'flex h-10 items-center justify-center rounded-lg border px-2 text-[13px] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60',
                                                selected
                                                    ? 'border-fc-primary/35 bg-fc-primary-tint font-semibold text-fc-indigo-ink'
                                                    : 'border-fc-border bg-fc-panel text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
                                            )}
                                        >
                                            {option.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {selectedLevel !== 'group' && (
                            <div className="grid gap-2">
                                <Label
                                    htmlFor="classification-parent"
                                    className="text-[13px] font-semibold text-fc-ink"
                                >
                                    Induk Klasifikasi
                                </Label>
                                {isEditing ? (
                                    <select
                                        id="classification-parent"
                                        className={SELECT_CLASS}
                                        value={currentParentLabel ?? ''}
                                        disabled
                                    >
                                        <option
                                            value={currentParentLabel ?? ''}
                                        >
                                            {currentParentLabel ?? ''}
                                        </option>
                                    </select>
                                ) : (
                                    <select
                                        id="classification-parent"
                                        className={SELECT_CLASS}
                                        value={selectedParentId ?? ''}
                                        onChange={(event) =>
                                            setSelectedParentId(
                                                event.target.value || null,
                                            )
                                        }
                                    >
                                        {selectedParentId === null && (
                                            <option value="" disabled>
                                                Pilih induk aktif
                                            </option>
                                        )}
                                        {parentOptionsByLevel[
                                            selectedLevel
                                        ].map((option) => (
                                            <option
                                                key={option.id}
                                                value={option.id}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>
                        )}

                        {!isEditing && selectedLevel === 'group' && (
                            <div className="grid gap-2">
                                <Label className="text-[13px] font-semibold text-fc-ink">
                                    Tipe Klasifikasi
                                </Label>
                                <div
                                    role="radiogroup"
                                    aria-label="Tipe Klasifikasi"
                                    className="grid grid-cols-2 gap-2"
                                >
                                    {TIPE_OPTIONS.map((tipe) => {
                                        const selected =
                                            form.data.classification_type ===
                                            tipe;

                                        return (
                                            <button
                                                key={tipe}
                                                type="button"
                                                role="radio"
                                                aria-checked={selected}
                                                onClick={() =>
                                                    form.setData(
                                                        'classification_type',
                                                        tipe,
                                                    )
                                                }
                                                className={cn(
                                                    'flex h-10 items-center justify-center rounded-lg border text-[13px] font-medium transition-colors duration-150',
                                                    selected
                                                        ? 'border-fc-primary/35 bg-fc-primary-tint font-semibold text-fc-indigo-ink'
                                                        : 'border-fc-border bg-fc-panel text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
                                                )}
                                            >
                                                {TIPE_LABELS[tipe]}
                                            </button>
                                        );
                                    })}
                                </div>
                                <p className="text-[12px] text-fc-ink-muted">
                                    Penanda struktur pohon; Tipe Aset per unit
                                    tetap ditentukan otomatis oleh ambang batas
                                    kapitalisasi (FR-13.1).
                                </p>
                                {form.errors.classification_type && (
                                    <p className="text-xs text-fc-red-deep">
                                        {form.errors.classification_type}
                                    </p>
                                )}
                            </div>
                        )}

                        {!isEditing && selectedLevel !== 'group' && (
                            <div className="grid gap-2">
                                <Label className="text-[13px] font-semibold text-fc-ink">
                                    Tipe Klasifikasi
                                </Label>
                                <Input
                                    className={FIELD_CLASS}
                                    value={
                                        effectiveParentType
                                            ? (TIPE_LABELS[
                                                  effectiveParentType
                                              ] ?? effectiveParentType)
                                            : ''
                                    }
                                    disabled
                                />
                                <p className="text-[12px] text-fc-ink-muted">
                                    Tipe mengikuti induk — simpul baru berada di
                                    dalam pohon yang sama.
                                </p>
                                {form.errors.classification_type && (
                                    <p className="text-xs text-fc-red-deep">
                                        {form.errors.classification_type}
                                    </p>
                                )}
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label
                                    htmlFor="classification-code"
                                    className="text-[13px] font-semibold text-fc-ink"
                                >
                                    Kode Klasifikasi
                                </Label>
                                <Input
                                    id="classification-code"
                                    className={cn(FIELD_CLASS, 'font-mono')}
                                    value={form.data.code}
                                    onChange={(event) =>
                                        form.setData('code', event.target.value)
                                    }
                                    placeholder="Contoh: 01.02"
                                    maxLength={20}
                                />
                                {form.errors.code && (
                                    <p className="text-xs text-fc-red-deep">
                                        {form.errors.code}
                                    </p>
                                )}
                                <p className="text-[12px] text-fc-ink-muted">
                                    Otomatis / Unik per induk
                                </p>
                            </div>

                            <div className="grid gap-2">
                                <Label
                                    htmlFor="classification-asset-code-prefix"
                                    className="text-[13px] font-semibold text-fc-ink"
                                >
                                    Prefix Kode Aset
                                </Label>
                                <Input
                                    id="classification-asset-code-prefix"
                                    className={cn(FIELD_CLASS, 'font-mono')}
                                    value={form.data.asset_code_prefix}
                                    onChange={(event) =>
                                        form.setData(
                                            'asset_code_prefix',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Contoh: LPT-"
                                    maxLength={20}
                                />
                                {form.errors.asset_code_prefix && (
                                    <p className="text-xs text-fc-red-deep">
                                        {form.errors.asset_code_prefix}
                                    </p>
                                )}
                                <p className="text-[12px] text-fc-ink-muted">
                                    Penomoran otomatis unit
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label
                                htmlFor="classification-name"
                                className="text-[13px] font-semibold text-fc-ink"
                            >
                                Nama Klasifikasi *
                            </Label>
                            <Input
                                id="classification-name"
                                className={FIELD_CLASS}
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="Contoh: Perangkat Audio Visual"
                                required
                            />
                            {form.errors.name && (
                                <p className="text-xs text-fc-red-deep">
                                    {form.errors.name}
                                </p>
                            )}
                        </div>

                        <div className="grid gap-2">
                            <Label
                                htmlFor="classification-description"
                                className="text-[13px] font-semibold text-fc-ink"
                            >
                                Deskripsi
                            </Label>
                            <Textarea
                                id="classification-description"
                                className="min-h-20 rounded-[10px] border-fc-border bg-fc-canvas text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30"
                                value={form.data.description}
                                onChange={(event) =>
                                    form.setData(
                                        'description',
                                        event.target.value,
                                    )
                                }
                                placeholder="Jelaskan cakupan jenis aset dalam klasifikasi ini..."
                            />
                            {form.errors.description && (
                                <p className="text-xs text-fc-red-deep">
                                    {form.errors.description}
                                </p>
                            )}
                        </div>

                        {selectedLevel === 'sub-cluster' && (
                            <div className="grid gap-2">
                                <Label
                                    htmlFor="classification-notes"
                                    className="text-[13px] font-semibold text-fc-ink"
                                >
                                    Catatan Sub-cluster
                                </Label>
                                <Textarea
                                    id="classification-notes"
                                    className="min-h-16 rounded-[10px] border-fc-border bg-fc-canvas text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30"
                                    value={form.data.notes}
                                    onChange={(event) =>
                                        form.setData(
                                            'notes',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Catatan operasional atau kriteria tambahan (opsional)..."
                                />
                                {form.errors.notes && (
                                    <p className="text-xs text-fc-red-deep">
                                        {form.errors.notes}
                                    </p>
                                )}
                            </div>
                        )}

                        <div className="grid gap-2">
                            <Label className="text-[13px] font-semibold text-fc-ink">
                                Status Klasifikasi
                            </Label>
                            <div
                                role="radiogroup"
                                aria-label="Status Klasifikasi"
                                className="grid grid-cols-2 gap-2"
                            >
                                {STATUS_OPTIONS.map((option) => {
                                    const selected =
                                        form.data.is_active === option.value;

                                    return (
                                        <button
                                            key={option.label}
                                            type="button"
                                            role="radio"
                                            aria-checked={selected}
                                            onClick={() =>
                                                form.setData(
                                                    'is_active',
                                                    option.value,
                                                )
                                            }
                                            className={cn(
                                                'flex h-10 items-center justify-center rounded-lg border text-[13px] font-medium transition-colors duration-150',
                                                selected
                                                    ? 'border-fc-primary/35 bg-fc-primary-tint font-semibold text-fc-indigo-ink'
                                                    : 'border-fc-border bg-fc-panel text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
                                            )}
                                        >
                                            {option.label}
                                        </button>
                                    );
                                })}
                            </div>
                            {form.errors.is_active && (
                                <p className="text-xs text-fc-red-deep">
                                    {form.errors.is_active}
                                </p>
                            )}
                        </div>

                        <div className="flex gap-2.5 rounded-[10px] border border-fc-border-soft bg-fc-panel px-3.5 py-2.5 text-[12px] text-fc-ink-muted">
                            <Info
                                className="mt-0.5 size-4 shrink-0 text-fc-primary"
                                aria-hidden="true"
                            />
                            <p className="leading-relaxed">
                                {isEditing
                                    ? `Perubahan akan langsung berlaku pada ${item.asset_count.toLocaleString('id-ID')} unit aset terkait dan tercatat di Audit Trail.`
                                    : 'Klasifikasi baru akan langsung tersedia untuk pengelompokan aset dan tercatat di Audit Trail.'}
                            </p>
                        </div>
                    </div>

                    <DialogFooter className="border-t border-fc-border-soft bg-fc-panel px-6 py-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            className="h-9 rounded-lg border-fc-border bg-fc-canvas text-[13px] font-semibold text-fc-ink hover:bg-fc-track"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={submitDisabled}
                            className="h-9 rounded-lg bg-fc-primary px-4 text-[13px] font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                        >
                            {form.processing ? (
                                <Loader2 className="mr-1.5 size-4 animate-spin" />
                            ) : null}
                            {isEditing
                                ? 'Simpan Perubahan'
                                : 'Simpan Klasifikasi'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
