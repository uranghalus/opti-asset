import { TriangleAlert } from 'lucide-react';
import type { FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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

import { numId } from './location-tokens';
import type {
    DepartmentOption,
    LocationFormData,
    LocationRecord,
} from './types';

const NONE = '__none__';

const fieldInputClass =
    'h-11! rounded-lg border-fc-border bg-card text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30 aria-invalid:border-destructive';

const labelClass =
    'text-[12px] leading-4 font-semibold tracking-[0.1px] text-fc-ink';

const selectTriggerClass =
    'h-11! w-full rounded-lg border-fc-border bg-card text-[13px] text-fc-ink focus-visible:border-fc-primary focus-visible:ring-fc-primary/30 disabled:opacity-60 aria-invalid:border-destructive';

function FieldError({
    id,
    message,
}: {
    id: string;
    message?: string;
}) {
    if (!message) {
        return null;
    }

    return (
        <p
            id={id}
            role="alert"
            className="text-[11px] leading-[14px] font-medium text-destructive"
        >
            {message}
        </p>
    );
}

function RequiredMark() {
    return (
        <span aria-hidden="true" className="text-destructive">
            *
        </span>
    );
}

/** Dialog tambah/ubah lokasi dengan field lengkap hasil pemetaan FigCraft. */
export function LocationFormDialog({
    open,
    editing,
    values,
    errors,
    processing,
    departmentOptions,
    onChange,
    onSubmit,
    onClose,
}: {
    open: boolean;
    editing: LocationRecord | null;
    values: LocationFormData;
    errors: Partial<Record<keyof LocationFormData, string>>;
    processing: boolean;
    departmentOptions: DepartmentOption[];
    onChange: <K extends keyof LocationFormData>(
        key: K,
        value: LocationFormData[K],
    ) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onClose: () => void;
}) {
    return (
        <Dialog open={open} onOpenChange={(next) => !next && !processing && onClose()}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto bg-card p-6 sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.2px] text-fc-ink">
                        {editing ? 'Ubah Lokasi' : 'Tambah Lokasi'}
                    </DialogTitle>
                    <DialogDescription className="text-[13px] leading-[18px] text-fc-ink-muted">
                        {editing
                            ? 'Perbarui detail lokasi, ruangan, dan unit kerja penanggung jawab.'
                            : 'Lengkapi detail lokasi atau ruangan penyimpanan aset baru.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={onSubmit} className="flex flex-col gap-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="location-code" className={labelClass}>
                                Kode Lokasi <RequiredMark />
                            </Label>
                            <Input
                                id="location-code"
                                name="code"
                                value={values.code}
                                onChange={(event) =>
                                    onChange('code', event.target.value)
                                }
                                placeholder="Contoh: LOC-KP-301"
                                autoComplete="off"
                                required
                                maxLength={50}
                                aria-invalid={errors.code ? true : undefined}
                                aria-describedby={
                                    errors.code ? 'location-code-error' : undefined
                                }
                                className={cn(fieldInputClass, 'font-mono')}
                            />
                            <FieldError id="location-code-error" message={errors.code} />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="location-name" className={labelClass}>
                                Nama Lokasi / Ruangan <RequiredMark />
                            </Label>
                            <Input
                                id="location-name"
                                name="name"
                                value={values.name}
                                onChange={(event) =>
                                    onChange('name', event.target.value)
                                }
                                placeholder="Contoh: Ruang IT & Server"
                                autoComplete="off"
                                required
                                maxLength={255}
                                aria-invalid={errors.name ? true : undefined}
                                aria-describedby={
                                    errors.name ? 'location-name-error' : undefined
                                }
                                className={fieldInputClass}
                            />
                            <FieldError id="location-name-error" message={errors.name} />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="location-building" className={labelClass}>
                                Gedung / Cabang
                            </Label>
                            <Input
                                id="location-building"
                                name="building"
                                value={values.building}
                                onChange={(event) =>
                                    onChange('building', event.target.value)
                                }
                                placeholder="Contoh: Kantor Pusat Jakarta"
                                autoComplete="off"
                                maxLength={255}
                                aria-invalid={errors.building ? true : undefined}
                                aria-describedby={
                                    errors.building
                                        ? 'location-building-error'
                                        : undefined
                                }
                                className={fieldInputClass}
                            />
                            <FieldError
                                id="location-building-error"
                                message={errors.building}
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="location-floor-zone" className={labelClass}>
                                Lantai / Zona
                            </Label>
                            <Input
                                id="location-floor-zone"
                                name="floor_zone"
                                value={values.floor_zone}
                                onChange={(event) =>
                                    onChange('floor_zone', event.target.value)
                                }
                                placeholder="Contoh: Lt. 3 atau Zona B"
                                autoComplete="off"
                                maxLength={255}
                                aria-invalid={errors.floor_zone ? true : undefined}
                                aria-describedby={
                                    errors.floor_zone
                                        ? 'location-floor-zone-error'
                                        : undefined
                                }
                                className={fieldInputClass}
                            />
                            <FieldError
                                id="location-floor-zone-error"
                                message={errors.floor_zone}
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="location-department" className={labelClass}>
                            Unit Kerja / Divisi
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
                                id="location-department"
                                aria-label="Pilih unit kerja atau divisi"
                                aria-invalid={errors.department_id ? true : undefined}
                                aria-describedby={
                                    errors.department_id
                                        ? 'location-department-error'
                                        : undefined
                                }
                                className={selectTriggerClass}
                            >
                                <SelectValue placeholder="Tanpa unit kerja" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={NONE}>Tanpa unit kerja</SelectItem>
                                {departmentOptions.map((option) => (
                                    <SelectItem
                                        key={option.id_department}
                                        value={option.id_department}
                                    >
                                        {[
                                            option.kode_department,
                                            option.nama_department,
                                        ]
                                            .filter(Boolean)
                                            .join(' · ')}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FieldError
                            id="location-department-error"
                            message={errors.department_id}
                        />
                    </div>

                    <label className="flex min-h-11 cursor-pointer items-start gap-2.5 rounded-lg border border-fc-border-soft bg-fc-panel px-3 py-2.5">
                        <Checkbox
                            checked={values.is_active}
                            onCheckedChange={(checked) =>
                                onChange('is_active', checked === true)
                            }
                            aria-label="Tandai lokasi aktif"
                            className="mt-0.5"
                        />
                        <span className="min-w-0">
                            <span className="block text-[13px] leading-[18px] font-semibold text-fc-ink">
                                Lokasi aktif
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-[14px] text-fc-ink-muted">
                                Lokasi nonaktif tetap tersimpan namun ditandai
                                tidak aktif pada daftar.
                            </span>
                        </span>
                    </label>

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
                                <Spinner className="mr-2 size-4" aria-hidden="true" />
                            ) : null}
                            {editing ? 'Simpan Perubahan' : 'Tambah Lokasi'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/** Konfirmasi hapus lokasi; menyebut aset yang akan kehilangan lokasi. */
export function LocationDeleteDialog({
    location,
    deleting,
    onConfirm,
    onClose,
}: {
    location: LocationRecord | null;
    deleting: boolean;
    onConfirm: () => void;
    onClose: () => void;
}) {
    return (
        <Dialog
            open={location !== null}
            onOpenChange={(next) => !next && !deleting && onClose()}
        >
            <DialogContent className="bg-card p-6 sm:max-w-[460px]">
                <DialogHeader>
                    <span className="mb-1 inline-flex size-10 items-center justify-center rounded-lg bg-fc-red-tint text-fc-red-deep">
                        <TriangleAlert className="size-5" strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <DialogTitle className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.2px] text-fc-ink">
                        Hapus Lokasi
                    </DialogTitle>
                    <DialogDescription className="text-[13px] leading-[18px] text-fc-ink-muted">
                        Yakin ingin menghapus lokasi{' '}
                        <strong className="font-semibold text-fc-ink">
                            {location?.name}
                        </strong>
                        {location?.code ? ` (${location.code})` : ''}?
                        {location && location.assets_count > 0 ? (
                            <>
                                {' '}
                                <strong className="font-semibold text-fc-ink">
                                    {numId(location.assets_count)} unit aset
                                </strong>{' '}
                                akan kehilangan pemetaan lokasi ini (aset tidak
                                ikut terhapus).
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
                        {deleting ? (
                            <Spinner className="mr-2 size-4" aria-hidden="true" />
                        ) : null}
                        Hapus
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
