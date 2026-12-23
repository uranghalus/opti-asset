import { TriangleAlert } from 'lucide-react';
import type { FormEvent } from 'react';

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
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

import { numId } from './item-tokens';
import type { Category, Department, ItemFormData, ItemRecord } from './types';

const NONE = '__none__';

const fieldInputClass =
    'h-11! rounded-lg border-fc-border bg-card text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30 aria-invalid:border-destructive';

const labelClass =
    'text-[12px] leading-4 font-semibold tracking-[0.1px] text-fc-ink';

function FieldError({ message }: { message?: string }) {
    if (!message) {
        return null;
    }

    return (
        <p
            role="alert"
            className="text-[11px] leading-[14px] font-medium text-destructive"
        >
            {message}
        </p>
    );
}

/** Dialog tambah / ubah master item. */
export function ItemFormDialog({
    open,
    editing,
    values,
    errors,
    processing,
    categories,
    departments,
    onChange,
    onSubmit,
    onClose,
}: {
    open: boolean;
    editing: ItemRecord | null;
    values: ItemFormData;
    errors: Partial<Record<keyof ItemFormData, string>>;
    processing: boolean;
    categories: Category[];
    departments: Department[];
    onChange: (field: keyof ItemFormData, value: string) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onClose: () => void;
}) {
    const selectTriggerClass =
        'h-11! w-full rounded-lg border-fc-border bg-card text-[13px] text-fc-ink focus-visible:border-fc-primary focus-visible:ring-fc-primary/30';

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!next && !processing) {
                    onClose();
                }
            }}
        >
            <DialogContent className="p-6 sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.2px] text-fc-ink">
                        {editing ? 'Ubah Item' : 'Tambah Item'}
                    </DialogTitle>
                    <DialogDescription className="text-[13px] leading-[18px] text-fc-ink-muted">
                        {editing
                            ? 'Perbarui identitas katalog, merek/model, umur ekonomis, dan klasifikasi item.'
                            : 'Lengkapi identitas standar item agar siap dipakai saat registrasi aset dan pengadaan.'}
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={onSubmit}
                    className="mt-2 flex flex-col gap-4"
                    noValidate
                >
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="item-code" className={labelClass}>
                                Kode Item{' '}
                                <span
                                    aria-hidden="true"
                                    className="text-destructive"
                                >
                                    *
                                </span>
                            </Label>
                            <Input
                                id="item-code"
                                name="code"
                                value={values.code}
                                onChange={(event) =>
                                    onChange('code', event.target.value)
                                }
                                placeholder="Contoh: ITM-IT-01"
                                autoComplete="off"
                                required
                                aria-invalid={errors.code ? true : undefined}
                                aria-describedby={
                                    errors.code ? 'item-code-error' : undefined
                                }
                                className={fieldInputClass}
                            />
                            <span id="item-code-error">
                                <FieldError message={errors.code} />
                            </span>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="item-name" className={labelClass}>
                                Nama Item{' '}
                                <span
                                    aria-hidden="true"
                                    className="text-destructive"
                                >
                                    *
                                </span>
                            </Label>
                            <Input
                                id="item-name"
                                name="name"
                                value={values.name}
                                onChange={(event) =>
                                    onChange('name', event.target.value)
                                }
                                placeholder="Contoh: MacBook Pro 14"
                                autoComplete="off"
                                required
                                aria-invalid={errors.name ? true : undefined}
                                aria-describedby={
                                    errors.name ? 'item-name-error' : undefined
                                }
                                className={fieldInputClass}
                            />
                            <span id="item-name-error">
                                <FieldError message={errors.name} />
                            </span>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="item-brand" className={labelClass}>
                                Merek
                            </Label>
                            <Input
                                id="item-brand"
                                name="brand"
                                value={values.brand}
                                onChange={(event) =>
                                    onChange('brand', event.target.value)
                                }
                                placeholder="Contoh: Apple"
                                autoComplete="off"
                                aria-invalid={errors.brand ? true : undefined}
                                className={fieldInputClass}
                            />
                            <FieldError message={errors.brand} />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="item-model" className={labelClass}>
                                Model / Tipe
                            </Label>
                            <Input
                                id="item-model"
                                name="model"
                                value={values.model}
                                onChange={(event) =>
                                    onChange('model', event.target.value)
                                }
                                placeholder="Contoh: 18GB/512GB"
                                autoComplete="off"
                                aria-invalid={errors.model ? true : undefined}
                                className={fieldInputClass}
                            />
                            <FieldError message={errors.model} />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label
                                htmlFor="item-useful-life"
                                className={labelClass}
                            >
                                Umur Ekonomis (tahun)
                            </Label>
                            <Input
                                id="item-useful-life"
                                name="useful_life_years"
                                type="number"
                                inputMode="numeric"
                                min={1}
                                max={100}
                                value={values.useful_life_years}
                                onChange={(event) =>
                                    onChange(
                                        'useful_life_years',
                                        event.target.value,
                                    )
                                }
                                placeholder="Contoh: 4"
                                aria-invalid={
                                    errors.useful_life_years ? true : undefined
                                }
                                className={cn(
                                    fieldInputClass,
                                    'tabular-nums',
                                )}
                            />
                            <FieldError message={errors.useful_life_years} />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label
                                htmlFor="item-category"
                                className={labelClass}
                            >
                                Kategori
                            </Label>
                            <Select
                                value={values.category_id || NONE}
                                onValueChange={(next) =>
                                    onChange(
                                        'category_id',
                                        next === NONE ? '' : next,
                                    )
                                }
                            >
                                <SelectTrigger
                                    id="item-category"
                                    aria-label="Kategori item"
                                    className={selectTriggerClass}
                                >
                                    <SelectValue placeholder="Tanpa kategori" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NONE}>
                                        Tanpa kategori
                                    </SelectItem>
                                    {categories.map((category) => (
                                        <SelectItem
                                            key={category.id}
                                            value={category.id}
                                        >
                                            {category.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FieldError message={errors.category_id} />
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label
                            htmlFor="item-department"
                            className={labelClass}
                        >
                            Departemen Pengguna
                        </Label>
                        <Select
                            value={values.department_id || NONE}
                            onValueChange={(next) =>
                                onChange(
                                    'department_id',
                                    next === NONE ? '' : next,
                                )
                            }
                        >
                            <SelectTrigger
                                id="item-department"
                                aria-label="Departemen pengguna item"
                                className={selectTriggerClass}
                            >
                                <SelectValue placeholder="Tanpa departemen" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={NONE}>
                                    Tanpa departemen
                                </SelectItem>
                                {departments.map((department) => (
                                    <SelectItem
                                        key={department.id_department}
                                        value={department.id_department}
                                    >
                                        {department.nama_department}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FieldError message={errors.department_id} />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label
                            htmlFor="item-description"
                            className={labelClass}
                        >
                            Deskripsi
                        </Label>
                        <Textarea
                            id="item-description"
                            name="description"
                            value={values.description}
                            onChange={(event) =>
                                onChange('description', event.target.value)
                            }
                            placeholder="Spesifikasi singkat atau catatan penggunaan item"
                            rows={3}
                            aria-invalid={
                                errors.description ? true : undefined
                            }
                            className="min-h-[88px] rounded-lg border-fc-border bg-card text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30"
                        />
                        <FieldError message={errors.description} />
                    </div>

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
                            {processing ? (
                                <Spinner className="size-4" />
                            ) : null}
                            {editing ? 'Simpan Perubahan' : 'Tambah Item'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/** Dialog konfirmasi hapus item. */
export function ItemDeleteDialog({
    item,
    deleting,
    onConfirm,
    onClose,
}: {
    item: ItemRecord | null;
    deleting: boolean;
    onConfirm: () => void;
    onClose: () => void;
}) {
    return (
        <Dialog
            open={item !== null}
            onOpenChange={(next) => {
                if (!next && !deleting) {
                    onClose();
                }
            }}
        >
            <DialogContent className="p-6 sm:max-w-[440px]">
                <DialogHeader>
                    <span className="mb-1 inline-flex size-10 items-center justify-center rounded-lg bg-fc-red-tint text-fc-red-deep">
                        <TriangleAlert
                            className="size-5"
                            strokeWidth={1.9}
                            aria-hidden="true"
                        />
                    </span>
                    <DialogTitle className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.2px] text-fc-ink">
                        Hapus Item
                    </DialogTitle>
                    <DialogDescription className="text-[13px] leading-[18px] text-fc-ink-muted">
                        Yakin ingin menghapus item{' '}
                        <strong className="font-semibold text-fc-ink">
                            {item?.name}
                        </strong>{' '}
                        ({item?.code})? Tindakan ini tidak dapat dibatalkan.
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
                        variant="destructive"
                        onClick={onConfirm}
                        disabled={deleting}
                        className="min-h-11 rounded-lg font-semibold"
                    >
                        {deleting ? <Spinner className="size-4" /> : null}
                        Hapus
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/** Dialog ubah kategori massal untuk item terpilih. */
export function ItemAssignCategoryDialog({
    open,
    count,
    categoryId,
    categories,
    assigning,
    onCategoryChange,
    onConfirm,
    onClose,
}: {
    open: boolean;
    count: number;
    categoryId: string;
    categories: Category[];
    assigning: boolean;
    onCategoryChange: (value: string) => void;
    onConfirm: () => void;
    onClose: () => void;
}) {
    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!next && !assigning) {
                    onClose();
                }
            }}
        >
            <DialogContent className="p-6 sm:max-w-[460px]">
                <DialogHeader>
                    <DialogTitle className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.2px] text-fc-ink">
                        Ubah Kategori Massal
                    </DialogTitle>
                    <DialogDescription className="text-[13px] leading-[18px] text-fc-ink-muted">
                        Terapkan kategori yang sama untuk{' '}
                        <strong className="font-semibold text-fc-ink tabular-nums">
                            {numId(count)} item
                        </strong>{' '}
                        terpilih.
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-1 flex flex-col gap-1.5">
                    <Label htmlFor="assign-category" className={labelClass}>
                        Kategori tujuan{' '}
                        <span aria-hidden="true" className="text-destructive">
                            *
                        </span>
                    </Label>
                    <Select
                        value={categoryId || undefined}
                        onValueChange={onCategoryChange}
                        disabled={assigning}
                    >
                        <SelectTrigger
                            id="assign-category"
                            aria-label="Kategori tujuan"
                            className="h-11! w-full rounded-lg border-fc-border bg-card text-[13px] text-fc-ink focus-visible:border-fc-primary focus-visible:ring-fc-primary/30"
                        >
                            <SelectValue placeholder="Pilih kategori" />
                        </SelectTrigger>
                        <SelectContent>
                            {categories.map((category) => (
                                <SelectItem
                                    key={category.id}
                                    value={category.id}
                                >
                                    {category.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {categories.length === 0 ? (
                        <p className="text-[11px] leading-[14px] text-fc-ink-muted">
                            Belum ada kategori pada tenant ini.
                        </p>
                    ) : null}
                </div>

                <DialogFooter className="mt-2 flex flex-row justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={assigning}
                        className="min-h-11 rounded-lg font-semibold"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        onClick={onConfirm}
                        disabled={assigning || !categoryId}
                        className="min-h-11 rounded-lg bg-fc-primary font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                    >
                        {assigning ? <Spinner className="size-4" /> : null}
                        Terapkan
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
