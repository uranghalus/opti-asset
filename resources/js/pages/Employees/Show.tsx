import { Link, usePage } from '@inertiajs/react';
import { useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Building2,
    CalendarClock,
    Hash,
    Mail,
    Network,
    Phone,
    ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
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
import { index as indexRoute } from '@/routes/tenant/employees';
import { update as updateRoles } from '@/routes/tenant/employees/roles';

type RoleOption = {
    id: number;
    name: string;
};

type EmployeeDetail = {
    id_employee: string;
    nik_employee: string | null;
    nama_employee: string;
    email: string | null;
    number: string | null;
    photo_url: string | null;
    last_login_ip: string | null;
    created_at: string;
    id_department: string | null;
    department: {
        id_department: string;
        kode_department: string;
        nama_department: string | null;
    } | null;
    roles: RoleOption[];
};

type PageProps = {
    employee: EmployeeDetail;
    roles: RoleOption[];
    tenant?: { code: string | number } | null;
};

const ROLE_ACCENTS: string[] = [
    'bg-sky-500/10 text-sky-700 ring-sky-500/20 ',
    'bg-violet-500/10 text-violet-700 ring-violet-500/20 dark:text-violet-300',
    'border-fc-teal/15 bg-fc-teal-tint text-fc-teal-ink',
    'border-fc-amber/15 bg-fc-amber-tint text-fc-amber',
    'border-fc-red/20 bg-fc-red-tint text-fc-red-ink',
    'border-fc-sky/15 bg-fc-sky-tint text-fc-sky-ink',
];

function roleAccent(index: number): string {
    return ROLE_ACCENTS[index % ROLE_ACCENTS.length];
}

function formatDate(value: string): string {
    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

export default function EmployeeShow() {
    const page = usePage().props as unknown as PageProps;
    const { employee, roles: allRoles } = page;
    const tenantCode = page.tenant?.code as string | number;
    const [assignOpen, setAssignOpen] = useState(false);
    const [assigning, setAssigning] = useState(false);

    const {
        data: roleForm,
        setData: setRoleForm,
        post: assignPost,
        processing: assignProcessing,
        reset: resetRoleForm,
        errors: assignErrors,
    } = useForm<{ roles: string[] }>({ roles: [] });

    const openAssign = () => {
        setRoleForm(
            'roles',
            employee.roles.map((role) => role.name),
        );
        setAssignOpen(true);
    };

    const closeAssign = () => {
        setAssignOpen(false);
        resetRoleForm();
    };

    const toggleRole = (roleName: string, checked: boolean) => {
        setRoleForm(
            'roles',
            checked
                ? [...roleForm.roles, roleName]
                : roleForm.roles.filter((name) => name !== roleName),
        );
    };

    const handleAssign = () => {
        setAssigning(true);
        assignPost(
            updateRoles({ tenant: tenantCode, employee: employee.id_employee })
                .url,
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Role karyawan berhasil diperbarui.');
                    closeAssign();
                },
                onError: () => {
                    toast.error('Gagal memperbarui role karyawan.');
                },
                onFinish: () => setAssigning(false),
            },
        );
    };

    const stats = [
        {
            label: 'NIK',
            value: employee.nik_employee ?? '-',
            icon: Hash,
            accent: 'text-fc-sky-ink dark:text-sky-400',
        },
        {
            label: 'Department',
            value:
                employee.department?.nama_department ??
                employee.department?.kode_department ??
                '-',
            icon: Building2,
            accent: 'text-emerald-600 dark:text-emerald-400',
        },
        {
            label: 'Email',
            value: employee.email ?? '-',
            icon: Mail,
            accent: 'text-amber-600 dark:text-amber-400',
        },
        {
            label: 'No. WhatsApp',
            value: employee.number ?? '-',
            icon: Phone,
            accent: 'text-rose-600 dark:text-rose-400',
        },
    ];

    return (
        <div className="relative flex min-h-[100dvh] flex-col p-4 md:p-8">
            <div className="mx-auto w-full max-w-5xl">
                <Link
                    href={indexRoute({ tenant: tenantCode }).url}
                    className="group inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-fc-ink-muted transition-colors hover:text-fc-ink"
                >
                    <ArrowLeft className="size-4 group-hover:-translate-x-0.5" />
                    Kembali ke Anggota
                </Link>

                <div className="relative mt-5 overflow-hidden rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-3 p-6 shadow-fc md:p-8">
                    <div aria-hidden />
                    <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4">
                            {employee.photo_url ? (
                                <img
                                    src={employee.photo_url}
                                    alt={employee.nama_employee}
                                    className="size-14 shrink-0 rounded-2xl object-cover"
                                />
                            ) : (
                                <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl font-semibold text-white">
                                    <span className="text-lg">
                                        {employee.nama_employee
                                            .split(' ')
                                            .slice(0, 2)
                                            .map((w) => w[0])
                                            .join('')
                                            .toUpperCase()}
                                    </span>
                                </div>
                            )}
                            <div className="min-w-0">
                                <h1 className="font-jakarta text-[24px] leading-8 font-bold tracking-[-0.6px] text-fc-ink">
                                    {employee.nama_employee}
                                </h1>
                                <p className="mt-1 flex items-center gap-1.5 font-mono text-sm text-fc-ink-muted">
                                    <Network
                                        className="size-3.5 text-sky-500"
                                        strokeWidth={2}
                                    />
                                    {employee.nik_employee ?? '-'}
                                </p>
                            </div>
                        </div>
                        <p className="flex shrink-0 items-center gap-1.5 text-xs text-fc-ink-muted">
                            <CalendarClock
                                className="size-3.5"
                                strokeWidth={2}
                            />
                            Dibuat {formatDate(employee.created_at)}
                        </p>
                    </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {stats.map((stat) => (
                        <div
                            key={stat.label}
                            className="flex flex-col gap-3 rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-4 p-5 shadow-fc"
                        >
                            <div className="flex items-center gap-2">
                                <stat.icon
                                    className={cn('size-4', stat.accent)}
                                    strokeWidth={1.75}
                                />
                                <span className="text-xs font-medium tracking-wide text-fc-ink-muted uppercase">
                                    {stat.label}
                                </span>
                            </div>
                            <p className="truncate text-base font-semibold text-fc-ink tabular-nums">
                                {stat.value}
                            </p>
                        </div>
                    ))}
                </div>

                {employee.last_login_ip && (
                    <div className="mt-4 flex items-center gap-3 rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-3 p-4 shadow-fc delay-150">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-fc-sky-ink dark:text-sky-400">
                            <Network className="size-4" strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-medium tracking-wide text-fc-ink-muted uppercase">
                                Terakhir login dari IP
                            </p>
                            <p className="mt-0.5 truncate font-mono text-sm font-semibold text-fc-ink">
                                {employee.last_login_ip}
                            </p>
                        </div>
                    </div>
                )}

                <div className="mt-4 rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-3 p-6 shadow-fc">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-fc-border bg-fc-panel p-5 text-fc-primary shadow-fc">
                                <ShieldCheck
                                    className="size-5"
                                    strokeWidth={1.5}
                                />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-fc-ink">
                                    Role & Hak Akses
                                </h2>
                                <p className="mt-0.5 text-sm text-fc-ink-muted">
                                    {employee.roles.length > 0
                                        ? `${employee.roles.length} role ditetapkan`
                                        : 'Belum ada role'}
                                </p>
                            </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                            <Button
                                variant="outline"
                                className="h-10 gap-2 rounded-xl border-sky-500/30 text-sky-700 hover:bg-sky-500/10"
                                onClick={openAssign}
                            >
                                <ShieldCheck className="size-4" />
                                Kelola Role
                            </Button>
                        </div>
                    </div>

                    {employee.roles.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {employee.roles.map((role, index) => (
                                <span
                                    key={role.id}
                                    className={cn(
                                        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase ring-1',
                                        roleAccent(index),
                                    )}
                                >
                                    <ShieldCheck
                                        className="size-3 shrink-0"
                                        strokeWidth={2}
                                    />
                                    {role.name}
                                </span>
                            ))}
                        </div>
                    )}

                    {employee.roles.length === 0 && (
                        <div className="mt-4 flex items-center justify-center gap-4 py-8 text-center">
                            <div className="flex size-12 items-center justify-center rounded-xl text-fc-primary">
                                <ShieldCheck
                                    className="size-5"
                                    strokeWidth={1.5}
                                />
                            </div>
                            <div>
                                <p className="text-base font-semibold text-fc-ink">
                                    Belum ada role
                                </p>
                                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-fc-ink-muted">
                                    Tetapkan role ke karyawan ini untuk
                                    memberikan hak akses ke modul aplikasi.
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <Dialog
                open={assignOpen}
                onOpenChange={(open) => !open && closeAssign()}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Kelola Role</DialogTitle>
                        <DialogDescription>
                            Tetapkan role untuk{' '}
                            <span className="font-semibold text-fc-ink">
                                {employee.nama_employee}
                            </span>
                            . Role menentukan hak akses ke modul dan fitur
                            aplikasi.
                        </DialogDescription>
                    </DialogHeader>

                    {assignErrors.roles && (
                        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                            {assignErrors.roles}
                        </p>
                    )}

                    <div className="flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
                        {allRoles.map((role) => {
                            const checked = roleForm.roles.includes(role.name);

                            return (
                                <label
                                    key={role.id}
                                    className={cn(
                                        'flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 transition-all duration-150',
                                        checked
                                            ? 'border-fc-primary/40 bg-fc-primary/5'
                                            : 'hover: border-fc-border bg-fc-panel/40 hover:border-fc-border',
                                    )}
                                >
                                    <Checkbox
                                        checked={checked}
                                        onCheckedChange={(value) =>
                                            toggleRole(
                                                role.name,
                                                value === true,
                                            )
                                        }
                                    />
                                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-fc-primary-tint text-fc-primary">
                                            <ShieldCheck
                                                className="size-4"
                                                strokeWidth={2}
                                            />
                                        </span>
                                        <span className="truncate text-sm font-medium text-fc-ink">
                                            {role.name}
                                        </span>
                                    </div>
                                </label>
                            );
                        })}
                        {allRoles.length === 0 && (
                            <p className="py-8 text-center text-sm text-fc-ink-muted">
                                Belum ada role. Buat role terlebih dahulu di
                                menu Role.
                            </p>
                        )}
                    </div>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={closeAssign}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            onClick={handleAssign}
                            disabled={assigning || assignProcessing}
                            className="min-w-24"
                        >
                            {assigning || assignProcessing ? (
                                <>
                                    <Spinner className="mr-2 size-4" />
                                    Menyimpan...
                                </>
                            ) : (
                                'Simpan'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

EmployeeShow.layout = (props: {
    tenant?: { code: string | number } | null;
}) => ({
    breadcrumbs: [
        {
            title: 'Anggota',
            href: indexRoute({ tenant: props.tenant?.code! }).url,
        },
    ],
});
