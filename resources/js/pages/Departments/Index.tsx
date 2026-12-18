import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Building2,
    CalendarClock,
    Inbox,
    Network,
    RefreshCw,
    Search,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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
import { Spinner } from '@/components/ui/spinner';
import { useIsProcessing } from '@/hooks/use-is-processing';
import { cn } from '@/lib/utils';
import { index as indexRoute, show, sync } from '@/routes/tenant/departments';

type Department = {
    id_department: string;
    kode_department: string;
    nama_department: string | null;
    employees_count: number;
    created_at: string;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedData<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
    links: PaginationLink[];
};

type PageProps = {
    departments: PaginatedData<Department>;
    filters: { search: string | null };
    tenant?: { code: string | number } | null;
};

const ACCENTS = [
    {
        tile: 'bg-fc-amber',
        glow: '',
        icon: 'text-fc-amber',
        bar: 'bg-fc-amber',
        badge: 'border-fc-amber/15 bg-fc-amber-tint text-fc-amber',
    },
    {
        tile: 'bg-fc-teal',
        glow: '',
        icon: 'text-fc-teal-ink',
        bar: 'bg-fc-teal',
        badge: 'border-fc-teal/15 bg-fc-teal-tint text-fc-teal-ink',
    },
    {
        tile: 'bg-fc-sky',
        glow: '',
        icon: 'text-fc-sky-ink',
        bar: 'bg-fc-sky',
        badge: 'border-fc-sky/15 bg-fc-sky-tint text-fc-sky-ink',
    },
];

function formatDate(value: string): string {
    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

export default function DepartmentsIndex() {
    const page = usePage().props as unknown as PageProps;
    const { departments, filters } = page;
    const tenantCode = page.tenant?.code as string | number; // Assert exists - backend provides it

    const [search, setSearch] = useState(filters.search ?? '');
    const [prevSearch, setPrevSearch] = useState(filters.search);
    const [syncOpen, setSyncOpen] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const isProcessing = useIsProcessing();

    if (filters.search !== prevSearch) {
        setPrevSearch(filters.search);
        setSearch(filters.search ?? '');
    }

    useEffect(() => {
        return () => {
            if (searchTimer.current) {
                clearTimeout(searchTimer.current);
            }
        };
    }, []);

    useEffect(() => {
        const handler = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;

            if (
                event.key === '/' &&
                target?.tagName !== 'INPUT' &&
                target?.tagName !== 'TEXTAREA' &&
                !target?.isContentEditable
            ) {
                event.preventDefault();
                searchInputRef.current?.focus();
            }
        };

        window.addEventListener('keydown', handler);

        return () => window.removeEventListener('keydown', handler);
    }, []);

    const reload = (overrides: Record<string, string> = {}) => {
        const params: Record<string, string> = {};

        if (search.trim()) {
            params.search = search.trim();
        }

        router.get(
            indexRoute({ tenant: tenantCode }).url,
            { ...params, ...overrides },
            {
                preserveState: true,
                replace: true,
                only: ['departments', 'filters'],
            },
        );
    };

    const handleSearchChange = (value: string) => {
        setSearch(value);

        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
        }

        searchTimer.current = setTimeout(() => {
            reload(value.trim() ? { search: value.trim() } : { search: '' });
        }, 350);
    };

    const clearSearch = () => {
        setSearch('');
        reload({ search: '' });
        searchInputRef.current?.focus();
    };

    const handleSync = () => {
        setSyncing(true);
        setSyncOpen(false);
        router.post(
            sync({ tenant: tenantCode }).url,
            {},
            {
                preserveScroll: true,
                onFinish: () => setSyncing(false),
            },
        );
    };

    const goToPage = (url: string | null) => {
        if (url) {
            router.get(url, {}, { preserveState: true, replace: true });
        }
    };

    return (
        <div className="relative flex min-h-[100dvh] flex-col p-4 md:p-8">
            <div className="mx-auto w-full max-w-6xl">
                <div
                    className={cn(
                        'relative transition-all duration-200',
                        isProcessing && 'pointer-events-none opacity-60',
                    )}
                >
                    {isProcessing && (
                        <div className="absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
                            <div className="flex items-center gap-2 rounded-full bg-fc-ink px-4 py-2 text-sm font-semibold text-fc-canvas">
                                <Spinner className="size-4" />
                                Memproses...
                            </div>
                        </div>
                    )}

                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-3.5">
                            <div className="flex size-12 items-center justify-center rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-5 text-fc-primary shadow-fc">
                                <Network className="size-6" strokeWidth={1.5} />
                            </div>
                            <div>
                                <h1 className="font-jakarta text-[24px] leading-8 font-bold tracking-[-0.6px] text-fc-ink">
                                    Department
                                </h1>
                                <p className="mt-1 text-sm text-fc-ink-muted">
                                    Struktur departemen organisasi Anda,
                                    disinkronkan dari Portal Optigate.
                                </p>
                            </div>
                        </div>

                        <Button
                            size="sm"
                            onClick={() => setSyncOpen(true)}
                            disabled={syncing}
                            className="group hover: h-auto gap-2 rounded-xl bg-fc-primary px-4 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:bg-fc-primary-hover dark:text-fc-canvas"
                        >
                            <RefreshCw
                                className={cn(
                                    'size-4 transition-transform duration-300 group-hover:rotate-180',
                                    syncing && 'animate-spin',
                                )}
                            />
                            {syncing ? 'Menyinkronkan...' : 'Sinkronisasi'}
                        </Button>
                    </div>

                    <div className="mt-7 flex flex-col gap-3 rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-3 shadow-fc">
                        <div className="group relative min-w-0 flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fc-ink-muted transition-colors group-focus-within:text-fc-primary" />
                            <Input
                                ref={searchInputRef}
                                value={search}
                                onChange={(event) =>
                                    handleSearchChange(event.target.value)
                                }
                                placeholder="Cari nama atau kode department..."
                                className="h-11! rounded-xl border-fc-border pr-16 pl-10 text-sm text-fc-ink transition-all duration-200 placeholder:text-fc-ink-muted focus:border-fc-primary focus:focus:ring-fc-primary/25"
                            />
                            {search ? (
                                <button
                                    type="button"
                                    className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-fc-ink-muted transition-all duration-200 hover:scale-110 hover:bg-fc-panel hover:text-fc-ink"
                                    onClick={clearSearch}
                                    aria-label="Bersihkan pencarian"
                                >
                                    <X className="size-4" />
                                </button>
                            ) : (
                                <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 items-center rounded-md border border-fc-border bg-fc-track/50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fc-ink-muted transition-colors group-focus-within:border-primary/30 group-focus-within:text-fc-primary/70 sm:inline-flex">
                                    /
                                </kbd>
                            )}
                        </div>
                    </div>

                    <div className="mt-8 flex items-center justify-between gap-2 border-b border-fc-border pb-3">
                        <h2 className="text-sm font-semibold tracking-wide text-fc-ink">
                            Semua Department
                        </h2>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-fc-primary-tint px-3 py-1 text-xs font-semibold text-fc-primary tabular-nums">
                            <Building2
                                className="size-3.5"
                                strokeWidth={1.75}
                            />
                            {departments.total}
                        </span>
                    </div>

                    {departments.data.length === 0 ? (
                        <div className="mt-4 flex flex-col items-center justify-center gap-4 rounded-xl border border-fc-border bg-fc-panel p-3 py-20 text-center shadow-fc">
                            <div className="flex size-16 items-center justify-center rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-5 text-fc-primary shadow-fc">
                                <Inbox className="size-7" strokeWidth={1.25} />
                            </div>
                            <div>
                                <p className="text-base font-semibold text-fc-ink">
                                    {search.trim()
                                        ? 'Tidak ada hasil pencarian'
                                        : 'Belum ada department'}
                                </p>
                                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-fc-ink-muted">
                                    {search.trim()
                                        ? `Tidak ditemukan department untuk "${search}". Coba kata kunci lain.`
                                        : 'Sinkronkan data dari Portal Optigate untuk memuat struktur department organisasi Anda.'}
                                </p>
                            </div>
                            {search.trim() ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={clearSearch}
                                    className="rounded-xl"
                                >
                                    <X className="mr-2 size-4" />
                                    Hapus filter
                                </Button>
                            ) : (
                                <Button
                                    size="sm"
                                    onClick={() => setSyncOpen(true)}
                                    className="rounded-xl"
                                >
                                    <RefreshCw className="mr-2 size-4" />
                                    Sinkronisasi Portal
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {departments.data.map((department, index) => {
                                const accent = ACCENTS[index % ACCENTS.length];

                                return (
                                    <Link
                                        key={department.id_department}
                                        href={
                                            show({
                                                tenant: tenantCode,
                                                department:
                                                    department.id_department,
                                            }).url
                                        }
                                        className="group block"
                                    >
                                        <div className="relative flex h-full flex-col overflow-hidden rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-5 shadow-fc transition-all duration-200">
                                            <div
                                                aria-hidden
                                                className={cn(
                                                    'absolute inset-x-0 top-0 h-1 bg-gradient-to-r opacity-60 transition-opacity duration-300 group-hover:opacity-100',
                                                    accent.bar,
                                                )}
                                            />
                                            <div
                                                aria-hidden
                                                className={cn(
                                                    'pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100',
                                                    accent.glow,
                                                )}
                                            />
                                            <div className="relative flex items-start justify-between gap-3">
                                                <div className="flex min-w-0 items-center gap-3.5">
                                                    <div
                                                        className={cn(
                                                            'flex size-12 shrink-0 items-center justify-center rounded-xl text-white',
                                                            accent.tile,
                                                        )}
                                                    >
                                                        <Building2
                                                            className="size-5"
                                                            strokeWidth={1.75}
                                                        />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h3 className="truncate text-sm font-semibold text-fc-ink">
                                                            {department.nama_department ??
                                                                '-'}
                                                        </h3>
                                                        <p className="mt-0.5 truncate font-mono text-xs text-fc-ink-muted">
                                                            {
                                                                department.kode_department
                                                            }
                                                        </p>
                                                    </div>
                                                </div>
                                                <ArrowRight className="size-4 shrink-0 -translate-x-1 text-fc-ink-muted opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                                            </div>

                                            <div className="relative mt-4 flex flex-1 items-end justify-between gap-3 border-t border-fc-border pt-3.5">
                                                <p
                                                    className={cn(
                                                        'flex items-center gap-1.5 text-xs font-medium',
                                                        accent.icon,
                                                    )}
                                                >
                                                    <Users
                                                        className="size-3.5"
                                                        strokeWidth={2}
                                                    />
                                                    {department.employees_count}{' '}
                                                    karyawan
                                                </p>
                                                <p className="flex items-center gap-1.5 text-xs text-fc-ink-muted">
                                                    <CalendarClock
                                                        className="size-3.5"
                                                        strokeWidth={2}
                                                    />
                                                    {formatDate(
                                                        department.created_at,
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}

                    {departments.last_page > 1 && (
                        <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
                            <p className="text-xs text-fc-ink-muted tabular-nums">
                                Menampilkan {departments.from}â€“
                                {departments.to} dari {departments.total}
                            </p>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-9 rounded-xl"
                                    disabled={!departments.links[0]?.url}
                                    onClick={() =>
                                        goToPage(departments.links[0]?.url)
                                    }
                                >
                                    Sebelumnya
                                </Button>
                                {departments.links
                                    .slice(1, -1)
                                    .map((link, i) => (
                                        <Button
                                            key={i}
                                            variant={
                                                link.active
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            size="icon"
                                            className="h-9 w-9 rounded-xl"
                                            disabled={!link.url}
                                            onClick={() => goToPage(link.url)}
                                        >
                                            {link.label}
                                        </Button>
                                    ))}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-9 rounded-xl"
                                    disabled={
                                        !departments.links[
                                            departments.links.length - 1
                                        ]?.url
                                    }
                                    onClick={() =>
                                        goToPage(
                                            departments.links[
                                                departments.links.length - 1
                                            ]?.url,
                                        )
                                    }
                                >
                                    Selanjutnya
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <Dialog
                open={syncOpen}
                onOpenChange={(open) => !open && setSyncOpen(false)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Sinkronisasi Department</DialogTitle>
                        <DialogDescription>
                            Data department akan diperbarui dari Portal
                            Optigate. Proses ini dapat mengubah data yang ada.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setSyncOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            onClick={handleSync}
                            className="min-w-24"
                        >
                            <RefreshCw className="mr-2 size-4" />
                            Sinkronkan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

DepartmentsIndex.layout = (props: {
    tenant?: { code: string | number } | null;
}) => ({
    breadcrumbs: [
        {
            title: 'Department',
            href: indexRoute({ tenant: props.tenant?.code! }).url,
        },
    ],
});
