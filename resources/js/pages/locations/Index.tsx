import { router, useForm, usePage } from '@inertiajs/react';
import {
    CalendarClock,
    Inbox,
    MapPin,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { useIsProcessing } from '@/hooks/use-is-processing';
import { cn } from '@/lib/utils';
import {
    destroy,
    index as indexRoute,
    store,
    update,
} from '@/routes/tenant/locations';

type Location = {
    id: string;
    name: string;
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

type Filters = {
    search: string;
    sort: string;
};

type PageProps = {
    locations: PaginatedData<Location>;
    filters: Filters;
};

const SORT_OPTIONS = [
    { value: '', label: 'Terbaru' },
    { value: 'name', label: 'Nama (Aâ€“Z)' },
    { value: '-name', label: 'Nama (Zâ€“A)' },
];

const ACCENTS = [
    {
        tile: 'bg-fc-sky',
        glow: '',
        icon: 'text-fc-sky-ink dark:text-fc-sky-ink',
    },
    {
        tile: 'bg-fc-violet',
        glow: 'bg-[radial-gradient(90%_90%_at_100%_0%,rgba(139,92,246,0.22),transparent_60%)]',
        icon: 'text-fc-violet dark:text-fc-violet',
    },
    {
        tile: 'bg-fc-teal',
        glow: 'bg-[radial-gradient(90%_90%_at_100%_0%,rgba(45,212,191,0.22),transparent_60%)]',
        icon: 'text-fc-teal-ink dark:text-fc-teal-ink',
    },
];

function formatDate(value: string): string {
    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

export default function LocationsIndex() {
    const { locations, filters } = usePage().props as unknown as PageProps;

    const [search, setSearch] = useState(filters.search);
    const [sort, setSort] = useState(filters.sort);
    const [prevFilters, setPrevFilters] = useState(filters);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Location | null>(null);
    const [deleting, setDeleting] = useState<Location | null>(null);
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isProcessing = useIsProcessing();

    const form = useForm<{ name: string }>({ name: '' });

    if (
        filters.search !== prevFilters.search ||
        filters.sort !== prevFilters.sort
    ) {
        setPrevFilters(filters);
        setSearch(filters.search);
        setSort(filters.sort);
    }

    useEffect(() => {
        return () => {
            if (searchTimer.current) {
                clearTimeout(searchTimer.current);
            }
        };
    }, []);

    const reload = (overrides: Record<string, string> = {}) => {
        const params: Record<string, string> = {};

        if (search.trim()) {
            params.search = search.trim();
        }

        if (sort) {
            params.sort = sort;
        }

        router.get(
            indexRoute().url,
            { ...params, ...overrides },
            {
                preserveState: true,
                replace: true,
                only: ['locations', 'filters'],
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

    const handleSortChange = (value: string) => {
        setSort(value);
        reload({ sort: value });
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        setFormOpen(true);
    };

    const openEdit = (location: Location) => {
        setEditing(location);
        form.setData('name', location.name);
        setFormOpen(true);
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            only: ['locations', 'filters'],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                toast.success(
                    editing
                        ? 'Lokasi berhasil diperbarui.'
                        : 'Lokasi berhasil ditambahkan.',
                );
            },
            onError: () => {
                toast.error('Periksa kembali data yang diisi.');
            },
        };

        if (editing) {
            form.patch(update({ location: editing.id }).url, options);
        } else {
            form.post(store().url, options);
        }
    };

    const handleDelete = () => {
        if (!deleting) {
            return;
        }

        router.delete(destroy({ location: deleting.id }).url, {
            only: ['locations', 'filters'],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setDeleting(null);
                toast.success('Lokasi berhasil dihapus.');
            },
            onError: () => {
                toast.error('Gagal menghapus lokasi.');
            },
        });
    };

    const goToPage = (url: string | null) => {
        if (url) {
            router.get(url, {}, { preserveState: true, replace: true });
        }
    };

    const activeSort = SORT_OPTIONS.find((option) => option.value === sort);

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
                                <MapPin className="size-6" strokeWidth={1.5} />
                            </div>
                            <div>
                                <h1 className="font-jakarta text-[24px] leading-8 font-bold tracking-[-0.6px] text-fc-ink">
                                    Lokasi
                                </h1>
                                <p className="mt-1 text-sm text-fc-ink-muted">
                                    Kelola lokasi penyimpanan aset organisasi
                                    Anda.
                                </p>
                            </div>
                        </div>

                        <Button
                            size="sm"
                            onClick={openCreate}
                            className="group h-auto gap-2 rounded-xl bg-fc-primary px-4 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:bg-fc-primary-hover hover:active:translate-y-0 dark:text-fc-canvas"
                        >
                            <span className="flex size-5 items-center justify-center rounded-lg bg-white/20 duration-200">
                                <Plus className="size-3.5" strokeWidth={2.25} />
                            </span>
                            Tambah Lokasi
                        </Button>
                    </div>

                    <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fc-ink-muted" />
                            <Input
                                value={search}
                                onChange={(event) =>
                                    handleSearchChange(event.target.value)
                                }
                                placeholder="Cari lokasi..."
                                className="h-11 rounded-xl border-fc-border pr-10 pl-10 text-sm text-fc-ink transition-shadow placeholder:text-fc-ink-muted focus:border-fc-primary/40 focus:ring-fc-primary/20"
                            />
                            {search && (
                                <button
                                    type="button"
                                    className="absolute top-1/2 right-3 -translate-y-1/2 text-fc-ink-muted transition-colors hover:text-fc-ink"
                                    onClick={() => {
                                        setSearch('');
                                        reload({ search: '' });
                                    }}
                                    aria-label="Bersihkan pencarian"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>
                        <Select value={sort} onValueChange={handleSortChange}>
                            <SelectTrigger className="h-11 w-full rounded-xl border-fc-border text-sm sm:w-52">
                                <SelectValue
                                    placeholder={activeSort?.label ?? 'Urutkan'}
                                />
                            </SelectTrigger>
                            <SelectContent>
                                {SORT_OPTIONS.map((option) => (
                                    <SelectItem
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="mt-8 flex items-center justify-between gap-2">
                        <h2 className="text-sm font-semibold tracking-wide text-fc-ink">
                            Semua Lokasi
                        </h2>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-fc-primary-tint px-3 py-1 text-xs font-semibold text-fc-primary">
                            <MapPin className="size-3.5" strokeWidth={1.75} />
                            {locations.total}
                        </span>
                    </div>

                    {locations.data.length === 0 ? (
                        <div className="mt-4 flex flex-col items-center justify-center gap-4 rounded-xl border border-fc-border bg-fc-panel p-3 py-20 text-center shadow-fc">
                            <div className="flex size-16 items-center justify-center rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-5 text-fc-primary shadow-fc">
                                <Inbox className="size-7" strokeWidth={1.25} />
                            </div>
                            <div>
                                <p className="text-base font-semibold text-fc-ink">
                                    {search
                                        ? 'Tidak ada hasil pencarian'
                                        : 'Belum ada lokasi'}
                                </p>
                                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-fc-ink-muted">
                                    {search
                                        ? `Tidak ditemukan lokasi untuk "${search}". Coba kata kunci lain.`
                                        : 'Buat lokasi pertama untuk mulai memetakan tempat penyimpanan aset Anda.'}
                                </p>
                            </div>
                            {search ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setSearch('');
                                        reload({ search: '' });
                                    }}
                                    className="rounded-xl"
                                >
                                    <X className="mr-2 size-4" />
                                    Hapus filter
                                </Button>
                            ) : (
                                <Button
                                    size="sm"
                                    onClick={openCreate}
                                    className="rounded-xl"
                                >
                                    <Plus className="mr-2 size-4" />
                                    Tambah Lokasi
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {locations.data.map((location, index) => {
                                const accent = ACCENTS[index % ACCENTS.length];

                                return (
                                    <div
                                        key={location.id}
                                        className="group hover: relative flex flex-col overflow-hidden rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-5 shadow-fc transition-all duration-200"
                                    >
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
                                                        'group- flex size-12 shrink-0 items-center justify-center rounded-xl text-white duration-300',
                                                        accent.tile,
                                                    )}
                                                >
                                                    <MapPin
                                                        className="size-5"
                                                        strokeWidth={1.75}
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <h3 className="truncate text-sm font-semibold text-fc-ink">
                                                        {location.name}
                                                    </h3>
                                                </div>
                                            </div>
                                            <div className="flex shrink-0 gap-0.5 opacity-70 transition-opacity duration-200 group-hover:opacity-100">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 rounded-lg text-fc-ink-muted transition-colors hover:bg-fc-primary-tint hover:text-fc-primary"
                                                    onClick={() =>
                                                        openEdit(location)
                                                    }
                                                    aria-label={`Edit ${location.name}`}
                                                >
                                                    <Pencil className="size-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 rounded-lg text-fc-ink-muted transition-colors hover:bg-destructive/10 hover:text-destructive"
                                                    onClick={() =>
                                                        setDeleting(location)
                                                    }
                                                    aria-label={`Hapus ${location.name}`}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="relative mt-5 flex items-center justify-between border-t border-fc-border pt-3">
                                            <p
                                                className={cn(
                                                    'flex items-center gap-1.5 text-xs font-medium',
                                                    accent.icon,
                                                )}
                                            >
                                                <CalendarClock
                                                    className="size-3.5"
                                                    strokeWidth={2}
                                                />
                                                Dibuat{' '}
                                                {formatDate(
                                                    location.created_at,
                                                )}
                                            </p>
                                            <span className="font-mono text-[11px] text-fc-ink-muted">
                                                #
                                                {(locations.from + index)
                                                    .toString()
                                                    .padStart(3, '0')}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {locations.last_page > 1 && (
                        <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
                            <p className="text-xs text-fc-ink-muted">
                                Menampilkan {locations.from}â€“{locations.to}{' '}
                                dari {locations.total}
                            </p>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-9 rounded-xl"
                                    disabled={!locations.links[0]?.url}
                                    onClick={() =>
                                        goToPage(locations.links[0]?.url)
                                    }
                                >
                                    Sebelumnya
                                </Button>
                                {locations.links.slice(1, -1).map((link, i) => (
                                    <Button
                                        key={i}
                                        variant={
                                            link.active ? 'default' : 'outline'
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
                                        !locations.links[
                                            locations.links.length - 1
                                        ]?.url
                                    }
                                    onClick={() =>
                                        goToPage(
                                            locations.links[
                                                locations.links.length - 1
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
                open={formOpen}
                onOpenChange={(open) => !open && setFormOpen(false)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? 'Edit Lokasi' : 'Tambah Lokasi'}
                        </DialogTitle>
                        <DialogDescription>
                            {editing
                                ? 'Perbarui informasi lokasi.'
                                : 'Buat lokasi penyimpanan aset baru.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="grid gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="location-name">Nama Lokasi</Label>
                            <Input
                                id="location-name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="Contoh: Gudang Pusat"
                                autoFocus
                                required
                            />
                            {form.errors.name && (
                                <p className="text-xs text-destructive">
                                    {form.errors.name}
                                </p>
                            )}
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setFormOpen(false)}
                                disabled={form.processing}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={form.processing}
                                className="min-w-24"
                            >
                                {form.processing ? (
                                    <Spinner className="mr-2 size-4" />
                                ) : null}
                                {editing ? 'Simpan' : 'Tambah'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={deleting !== null}
                onOpenChange={(open) => !open && setDeleting(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus Lokasi</DialogTitle>
                        <DialogDescription>
                            Yakin ingin menghapus &ldquo;{deleting?.name}
                            &rdquo;? Tindakan ini tidak dapat dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleting(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDelete}
                        >
                            <Trash2 className="mr-2 size-4" />
                            Hapus
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

LocationsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Lokasi',
            href: indexRoute().url,
        },
    ],
};
