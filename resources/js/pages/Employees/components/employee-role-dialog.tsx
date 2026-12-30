import { useForm } from '@inertiajs/react';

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
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { update as updateRolesRoute } from '@/routes/tenant/employees/roles';

import type { EmployeeRecord, RoleOption } from './types';

/** Dialog penetapan peran RBAC untuk satu karyawan. */
export function EmployeeRoleDialog({
    employee,
    roles,
    tenantCode,
    onClose,
}: {
    employee: EmployeeRecord;
    roles: RoleOption[];
    tenantCode: string | number;
    onClose: () => void;
}) {
    const {
        data: roleForm,
        setData: setRoleForm,
        post: assignPost,
        processing: assignProcessing,
        errors: assignErrors,
    } = useForm<{ roles: string[] }>({
        roles: employee.roles.map((role) => role.name),
    });

    const toggleRole = (roleName: string, checked: boolean) => {
        setRoleForm(
            'roles',
            checked
                ? [...roleForm.roles, roleName]
                : roleForm.roles.filter((name) => name !== roleName),
        );
    };

    const handleSubmit = () => {
        assignPost(
            updateRolesRoute({
                tenant: tenantCode,
                employee: employee.id_employee,
            }).url,
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
            },
        );
    };

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open && !assignProcessing) {
                    onClose();
                }
            }}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Konfigurasi Peran</DialogTitle>
                    <DialogDescription>
                        Tetapkan peran RBAC untuk{' '}
                        <span className="font-semibold text-foreground">
                            {employee.nama_employee}
                        </span>
                        . Peran menentukan hak akses ke modul dan fitur
                        aplikasi.
                    </DialogDescription>
                </DialogHeader>

                {assignErrors.roles && (
                    <p
                        role="alert"
                        className="rounded-lg bg-fc-red-tint px-3 py-2 text-[12px] leading-4 text-fc-red-ink"
                    >
                        {assignErrors.roles}
                    </p>
                )}

                <div className="flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
                    {roles.map((role) => {
                        const checked = roleForm.roles.includes(role.name);

                        return (
                            <label
                                key={role.id}
                                className={cn(
                                    'flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors duration-150',
                                    checked
                                        ? 'border-fc-primary/40 bg-fc-primary-tint'
                                        : 'border-fc-border-soft bg-card hover:bg-fc-panel',
                                )}
                            >
                                <Checkbox
                                    checked={checked}
                                    onCheckedChange={(value) =>
                                        toggleRole(role.name, value === true)
                                    }
                                    className="size-4"
                                />
                                <span className="truncate text-[13px] font-semibold text-fc-ink">
                                    {role.name}
                                </span>
                            </label>
                        );
                    })}
                    {roles.length === 0 && (
                        <p className="py-8 text-center text-[13px] text-fc-ink-muted">
                            Belum ada peran. Buat peran terlebih dahulu di tab
                            Matriks Peran.
                        </p>
                    )}
                </div>

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={assignProcessing}
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        onClick={handleSubmit}
                        disabled={assignProcessing}
                        className="min-w-24 bg-fc-primary text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                    >
                        {assignProcessing && (
                            <Spinner className="mr-2 size-4" />
                        )}
                        Simpan
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
