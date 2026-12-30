import { router, useForm } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';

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
import { Spinner } from '@/components/ui/spinner';
import { destroy, store, update } from '@/routes/roles';

import { roleLabel } from './role-tokens';
import type { MatrixRole } from './role-types';

const MATRIX_PARTIAL_PROPS = [
    'roleMatrix',
    'permissionGroups',
    'roleStats',
    'filters',
];

/** Dialog tambah / ubah nama peran (dipindah dari halaman `/roles`). */
export function RoleFormDialog({
    open,
    role,
    onClose,
}: {
    open: boolean;
    role: MatrixRole | null;
    onClose: () => void;
}) {
    const form = useForm<{ name: string }>({ name: role?.name ?? '' });

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            only: MATRIX_PARTIAL_PROPS,
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                toast.success(
                    role
                        ? 'Peran berhasil diperbarui.'
                        : 'Peran berhasil ditambahkan.',
                );
            },
            onError: () => {
                toast.error('Periksa kembali data yang diisi.');
            },
        };

        if (role) {
            form.patch(update({ role: role.id }).url, options);
        } else {
            form.post(store().url, options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {role ? 'Ubah Peran' : 'Tambah Peran Kustom'}
                    </DialogTitle>
                    <DialogDescription>
                        {role
                            ? 'Perbarui nama peran. Izin diatur dari matriks.'
                            : 'Buat peran baru, lalu atur izinnya di matriks.'}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="grid gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="role-name">Nama Peran</Label>
                        <Input
                            id="role-name"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData(
                                    'name',
                                    event.target.value.toLowerCase(),
                                )
                            }
                            placeholder="contoh: supervisor-gudang"
                            autoFocus
                            required
                        />
                        {form.errors.name ? (
                            <p className="text-xs text-destructive">
                                {form.errors.name}
                            </p>
                        ) : null}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={form.processing}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="min-w-24 bg-fc-primary text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                        >
                            {form.processing ? (
                                <Spinner className="mr-2 size-4" />
                            ) : null}
                            {role ? 'Simpan' : 'Tambah'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/** Dialog konfirmasi hapus peran. */
export function RoleDeleteDialog({
    role,
    onClose,
}: {
    role: MatrixRole | null;
    onClose: () => void;
}) {
    const handleDelete = () => {
        if (!role) {
            return;
        }

        router.delete(destroy({ role: role.id }).url, {
            only: MATRIX_PARTIAL_PROPS,
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                toast.success('Peran berhasil dihapus.');
            },
            onError: (errors) => {
                onClose();
                toast.error(
                    errors.role ??
                        'Gagal menghapus peran. Pastikan tidak dipakai pengguna.',
                );
            },
        });
    };

    return (
        <Dialog
            open={role !== null}
            onOpenChange={(next) => !next && onClose()}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Hapus Peran</DialogTitle>
                    <DialogDescription>
                        Yakin ingin menghapus peran &ldquo;
                        {role ? roleLabel(role.name) : ''}
                        &rdquo;? Pengguna dengan peran ini akan kehilangan
                        izinnya. Tindakan ini tidak dapat dibatalkan.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose}>
                        Batal
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={handleDelete}
                    >
                        <Trash2 className="mr-2 size-4" aria-hidden="true" />
                        Hapus
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
