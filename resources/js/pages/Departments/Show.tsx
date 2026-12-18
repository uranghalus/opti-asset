import { Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Building2,
    CalendarClock,
    Crown,
    Hash,
    Inbox,
    Network,
    UserRound,
    Users,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { index as indexRoute } from '@/routes/tenant/departments';
import { show as showEmployee } from '@/routes/tenant/employees';

type Employee = {
    id_employee: string;
    nik_employee: string | null;
    nama_employee: string;
    email: string | null;
    photo_url: string | null;
};

type DepartmentDetail = {
    id_department: string;
    kode_department: string;
    nama_department: string | null;
    created_at: string;
    employees: Employee[];
    hod: Employee | null;
    manager: Employee | null;
};

type PageProps = {
    department: DepartmentDetail;
    tenant?: { code: string | number } | null;
};

function formatDate(value: string): string {
    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

function EmployeeAvatar({ employee }: { employee: Employee }) {
    const getInitials = useInitials();

    if (employee.photo_url) {
        return (
            <img
                src={employee.photo_url}
                alt={employee.nama_employee}
                className="size-9 shrink-0 rounded-xl object-cover"
            />
        );
    }

    return (
        <Avatar className="size-9 shrink-0 overflow-hidden rounded-xl">
            <AvatarFallback className="text-xs font-semibold text-sky-600 dark:text-sky-300">
                {getInitials(employee.nama_employee)}
            </AvatarFallback>
        </Avatar>
    );
}

function LeaderCard({ employee, role }: { employee: Employee; role: string }) {
    const isHod = role === 'Kepala Departemen';

    return (
        <div className="flex items-center gap-3.5 rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-4 p-5 shadow-fc">
            {employee.photo_url ? (
                <img
                    src={employee.photo_url}
                    alt={employee.nama_employee}
                    className="size-10 shrink-0 rounded-xl object-cover"
                />
            ) : (
                <div
                    className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-xl text-white',
                        isHod ? 'bg-fc-amber' : 'bg-fc-teal',
                    )}
                >
                    <Crown className="size-4" strokeWidth={2} />
                </div>
            )}
            <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-fc-ink">
                    {employee.nama_employee}
                </p>
                <p className="mt-0.5 truncate text-xs text-fc-ink-muted">
                    {employee.email ?? '-'}
                </p>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-fc-primary-tint px-2 py-0.5 text-xs font-medium text-fc-primary">
                    <UserRound className="size-3" strokeWidth={2} />
                    {role}
                </span>
            </div>
        </div>
    );
}

export default function DepartmentsShow() {
    const page = usePage().props as unknown as PageProps;
    const { department } = page;
    const tenantCode = page.tenant?.code as string | number; // Assert exists - backend provides it

    const stats = [
        {
            label: 'Kode',
            value: department.kode_department,
            icon: Hash,
            accent: 'text-fc-sky-ink',
        },
        {
            label: 'Karyawan',
            value: String(department.employees.length),
            icon: Users,
            accent: 'text-fc-teal-ink',
        },
    ];

    const leaders = [
        { role: 'Kepala Departemen', employee: department.hod },
        { role: 'Manager', employee: department.manager },
    ].filter((l) => l.employee !== null) as {
        role: string;
        employee: Employee;
    }[];

    return (
        <div className="relative flex min-h-[100dvh] flex-col p-4 md:p-8">
            <div className="mx-auto w-full max-w-5xl">
                <Link
                    href={indexRoute({ tenant: tenantCode }).url}
                    className="group inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-fc-ink-muted transition-colors hover:text-fc-ink"
                >
                    <ArrowLeft className="size-4" />
                    Kembali ke Department
                </Link>

                <div className="relative mt-5 overflow-hidden rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-3 p-6 shadow-fc md:p-8">
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_120%_at_100%_0%,rgba(245,158,11,0.14),transparent_60%)]"
                    />
                    <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4">
                            <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-fc-sky text-white">
                                <Building2
                                    className="size-6"
                                    strokeWidth={1.75}
                                />
                            </div>
                            <div className="min-w-0">
                                <h1 className="font-jakarta text-[24px] leading-8 font-bold tracking-[-0.6px] text-fc-ink">
                                    {department.nama_department ?? 'Department'}
                                </h1>
                                <p className="mt-1 flex items-center gap-1.5 font-mono text-sm text-fc-ink-muted">
                                    <Network
                                        className="size-3.5 text-sky-500"
                                        strokeWidth={2}
                                    />
                                    {department.kode_department}
                                </p>
                            </div>
                        </div>
                        <p className="flex shrink-0 items-center gap-1.5 text-xs text-fc-ink-muted">
                            <CalendarClock
                                className="size-3.5"
                                strokeWidth={2}
                            />
                            Dibuat {formatDate(department.created_at)}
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

                {leaders.length > 0 && (
                    <>
                        <div className="mt-8 flex items-center justify-between gap-2 border-b border-fc-border pb-3">
                            <h2 className="text-sm font-semibold tracking-wide text-fc-ink">
                                Pimpinan
                            </h2>
                        </div>
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {leaders.map(({ role, employee }) => (
                                <Link
                                    key={role}
                                    href={
                                        showEmployee({
                                            tenant: tenantCode,
                                            employee: employee.id_employee,
                                        }).url
                                    }
                                    className="transition-transform duration-200"
                                >
                                    <LeaderCard
                                        employee={employee}
                                        role={role}
                                    />
                                </Link>
                            ))}
                        </div>
                    </>
                )}

                <div className="mt-8 flex items-center justify-between gap-2 border-b border-fc-border pb-3">
                    <h2 className="text-sm font-semibold tracking-wide text-fc-ink">
                        Anggota
                    </h2>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-fc-primary-tint px-3 py-1 text-xs font-semibold text-fc-primary tabular-nums">
                        <Users className="size-3.5" strokeWidth={1.75} />
                        {department.employees.length}
                    </span>
                </div>

                {department.employees.length === 0 ? (
                    <div className="mt-4 flex flex-col items-center justify-center gap-4 rounded-xl border border-fc-border bg-fc-panel p-3 py-16 text-center shadow-fc">
                        <div className="flex size-16 items-center justify-center rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-5 text-fc-primary shadow-fc">
                            <Inbox className="size-7" strokeWidth={1.25} />
                        </div>
                        <div>
                            <p className="text-base font-semibold text-fc-ink">
                                Belum ada anggota
                            </p>
                            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-fc-ink-muted">
                                Belum ada karyawan yang terdaftar di department
                                ini.
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="mt-4 flex flex-col divide-y divide-border/50 overflow-hidden rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-3 shadow-fc">
                        {department.employees.map((employee) => (
                            <Link
                                key={employee.id_employee}
                                href={
                                    showEmployee({
                                        tenant: tenantCode,
                                        employee: employee.id_employee,
                                    }).url
                                }
                                className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-fc-panel/60"
                            >
                                <EmployeeAvatar employee={employee} />
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-fc-ink">
                                        {employee.nama_employee}
                                    </p>
                                    <p className="truncate text-xs text-fc-ink-muted">
                                        {employee.email ?? '-'}
                                    </p>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

DepartmentsShow.layout = (props: {
    tenant?: { code: string | number } | null;
}) => ({
    breadcrumbs: [
        {
            title: 'Department',
            href: indexRoute({ tenant: props.tenant?.code! }).url,
        },
        {
            title: 'Detail',
            href: '#',
        },
    ],
});
