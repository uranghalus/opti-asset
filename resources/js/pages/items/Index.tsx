import { router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowUpDown,
    Building2,
    CalendarClock,
    Check,
    CheckCircle2,
    CircleAlert,
    FolderTree,
    Hash,
    Inbox,
    Link2,
    Package,
    Pencil,
    Plus,
    Search,
    Tags,
    Trash2,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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
    batchCategory,
    destroy,
    index as indexRoute,
    store,
    update,
} from '@/routes/tenant/items';

type Category = {
    id: string;
    name: string;
};

type Department = {
    id_department: string;
    nama_department: string;
};

type Item = {
    id: string;
    code: string;
    name: string;
    category_id: string | null;
    department_id: string | null;
    description: string | null;
    created_at: string;
    category: Category | null;
    department: { id_department: string; nama_department: string } | null;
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
    category: string;
    department: string;
};

type PageProps = {
    items: PaginatedData<Item>;
    categories: Category[];
    departments: Department[];
    filters: Filters;
    tenant?: { code: string | number } | null;
};

const SORT_OPTIONS = [
    { value: '', label: 'Terbaru' },
    { value: 'name', label: 'Nama (Aâ€“Z)' },
    { value: '-name', label: 'Nama (Zâ€“A)' },
    { value: 'code', label: 'Kode (Aâ€“Z)' },
    { value: '-code', label: 'Kode (Zâ€“A)' },
];

const ALL = '';

const ACCENTS = [
    {
        tile: 'bg-fc-sky',
        glow: '',
        icon: 'text-fc-sky-ink dark:text-fc-sky-ink',
        bar: 'bg-fc-sky',
        badge: '  text-fc-sky-ink ring-sky-500/10 dark:text-fc-sky-ink',
    },
    {
        tile: 'bg-fc-violet',
        glow: 'bg-[radial-gradient(90%_90%_at_100%_0%,rgba(139,92,246,0.22),transparent_60%)]',
        icon: 'text-fc-violet dark:text-fc-violet',
        bar: 'bg-fc-violet',
        badge: 'from-violet-500/10  text-fc-violet border-fc-violet/15 dark:text-fc-violet',
    },
    {
        tile: 'bg-fc-teal',
        glow: '',
        icon: 'text-fc-teal-ink dark:text-fc-teal-ink',
        bar: 'bg-fc-teal',
        badge: '  text-fc-teal-ink border-fc-teal/15 dark:text-fc-teal-ink',
    },
];

function formatDate(value: string): string {
    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

type ItemForm = {
    code: string;
    name: string;
    category_id: string;
    department_id: string;
    description: string;
};

const EMPTY_FORM: ItemForm = {
    code: '',
    name: '',
    category_id: '',
    department_id: '',
    description: '',
};

export default function ItemsIndex() {
    const page = usePage().props as unknown as PageProps;
    const { items, categories, departments, filters } = page;
    const tenantCode = page.tenant?.code as string | number;

    const [search, setSearch] = useState(filters.search);
    const [sort, setSort] = useState(filters.sort);
    const [category, setCategory] = useState(filters.category);
    const [department, setDepartment] = useState(filters.department);
    const [prevFilters, setPrevFilters] = useState(filters);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Item | null>(null);
    const [deleting, setDeleting] = useState<Item | null>(null);
    const [deletingState, setDeletingState] = useState(false);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [assignOpen, setAssignOpen] = useState(false);
    const [assignCategory, setAssignCategory] = useState('');
    const [assigning, setAssigning] = useState(false);
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const isProcessing = useIsProcessing();

    const form = useForm<ItemForm>(EMPTY_FORM);

    if (
        filters.search !== prevFilters.search ||
        filters.sort !== prevFilters.sort ||
        filters.category !== prevFilters.category ||
        filters.department !== prevFilters.department
    ) {
        setPrevFilters(filters);
        setSearch(filters.search);
        setSort(filters.sort);
        setCategory(filters.category);
        setDepartment(filters.department);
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

        if (sort) {
            params.sort = sort;
        }

        if (category && category !== ALL) {
            params.category = category;
        }

        if (department && department !== ALL) {
            params.department = department;
        }

        router.get(
            indexRoute({ tenant: tenantCode }).url,
            { ...params, ...overrides },
            {
                preserveState: true,
                replace: true,
                only: ['items', 'filters'],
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

    const handleCategoryChange = (value: string) => {
        setCategory(value);
        reload({ category: value });
    };

    const handleDepartmentChange = (value: string) => {
        setDepartment(value);
        reload({ department: value });
    };

    const hasActiveFilters =
        search.trim() !== '' || category !== ALL || department !== ALL;

    const clearFilters = () => {
        setSearch('');
        setCategory(ALL);
        setDepartment(ALL);
        reload({ search: '', category: ALL, department: ALL });
        searchInputRef.current?.focus();
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        setFormOpen(true);
    };

    const openEdit = (item: Item) => {
        setEditing(item);
        form.setData({
            code: item.code,
            name: item.name,
            category_id: item.category_id ?? '',
            department_id: item.department_id ?? '',
            description: item.description ?? '',
        });
        setFormOpen(true);
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            only: ['items', 'filters'],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                toast.success(
                    editing
                        ? 'Item berhasil diperbarui.'
                        : 'Item berhasil ditambahkan.',
                );
            },
            onError: () => {
                toast.error('Periksa kembali data yang diisi.');
            },
        };

        if (editing) {
            form.patch(
                update({ tenant: tenantCode, item: editing.id }).url,
                options,
            );
        } else {
            form.post(store({ tenant: tenantCode }).url, options);
        }
    };

    const handleDelete = () => {
        if (!deleting) {
            return;
        }

        setDeletingState(true);
        router.delete(destroy({ tenant: tenantCode, item: deleting.id }).url, {
            only: ['items', 'filters'],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setDeletingState(false);
                setDeleting(null);
                toast.success('Item berhasil dihapus.');
            },
            onError: () => {
                setDeletingState(false);
                toast.error('Gagal menghapus item.');
            },
        });
    };

    const goToPage = (url: string | null) => {
        if (url) {
            router.get(url, {}, { preserveState: true, replace: true });
        }
    };

    const pageIds = items.data.map((item) => item.id);
    const allSelected =
        pageIds.length > 0 && pageIds.every((id) => selected.has(id));

    const toggleSelect = (id: string) => {
        setSelected((prev) => {
            const next = new Set(prev);

            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }

            return next;
        });
    };

    const toggleSelectAll = () => {
        setSelected(allSelected ? new Set() : new Set(pageIds));
    };

    const handleAssignSubmit = () => {
        if (selected.size === 0 || !assignCategory || assigning) {
            return;
        }

        setAssigning(true);

        router.post(
            batchCategory().url,
            {
                ids: Array.from(selected),
                category_id: assignCategory,
            },
            {
                only: ['items'],
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => {
                    setAssigning(false);
                    setAssignOpen(false);
                    setAssignCategory('');
                    setSelected(new Set());
                    toast.success(
                        `${selected.size} item berhasil diubah kategorinya.`,
                    );
                },
                onError: () => {
                    setAssigning(false);
                    toast.error('Gagal mengubah kategori item.');
                },
            },
        );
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
                                <Package className="size-6" strokeWidth={1.5} />
                            </div>
                            <div>
                                <h1 className="font-jakarta text-[24px] leading-8 font-bold tracking-[-0.6px] text-fc-ink">
                                    Master Item
                                </h1>
                                <p className="mt-1 text-sm text-fc-ink-muted">
                                    Kelola katalog item aset organisasi Anda.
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
                            Tambah Item
                        </Button>
                    </div>

                    <div className="mt-7 flex flex-col gap-3 rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-3 shadow-fc lg:flex-row lg:items-center lg:gap-4">
                        <div className="group relative min-w-0 flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fc-ink-muted transition-colors group-focus-within:text-fc-primary" />
                            <Input
                                ref={searchInputRef}
                                value={search}
                                onChange={(event) =>
                                    handleSearchChange(event.target.value)
                                }
                                placeholder="Cari nama atau kode item..."
                                className="h-11! rounded-xl border-fc-border pr-16 pl-10 text-sm text-fc-ink transition-all duration-200 placeholder:text-fc-ink-muted focus:border-primary/50 focus:focus:ring-fc-primary/25"
                            />
                            {search ? (
                                <button
                                    type="button"
                                    className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-fc-ink-muted transition-all duration-200 hover:bg-fc-panel hover:text-fc-ink"
                                    onClick={clearFilters}
                                    aria-label="Bersihkan pencarian"
                                >
                                    <X className="size-4" />
                                </button>
                            ) : (
                                <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 items-center rounded-md border border-fc-border bg-fc-track/50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fc-ink-muted transition-colors group-focus-within:border-fc-primary/30 group-focus-within:text-fc-primary/70 sm:inline-flex">
                                    /
                                </kbd>
                            )}
                        </div>

                        <div
                            aria-hidden
                            className="hidden h-8 w-px shrink-0 bg-border/60 lg:block"
                        />

                        <div className="flex flex-wrap gap-3">
                            <Select
                                value={category}
                                onValueChange={handleCategoryChange}
                            >
                                <SelectTrigger className="h-11! w-full justify-start rounded-xl border-fc-border text-sm sm:w-52">
                                    <FolderTree className="size-4 shrink-0 text-fc-ink-muted" />
                                    <SelectValue placeholder="Semua Kategori" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={ALL}>
                                        Semua Kategori
                                    </SelectItem>
                                    {categories.map((item) => (
                                        <SelectItem
                                            key={item.id}
                                            value={item.id}
                                        >
                                            {item.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select
                                value={department}
                                onValueChange={handleDepartmentChange}
                            >
                                <SelectTrigger className="h-11! w-full justify-start rounded-xl border-fc-border text-sm sm:w-52">
                                    <Building2 className="size-4 shrink-0 text-fc-ink-muted" />
                                    <SelectValue placeholder="Semua Departemen" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={ALL}>
                                        Semua Departemen
                                    </SelectItem>
                                    {departments.map((item) => (
                                        <SelectItem
                                            key={item.id_department}
                                            value={item.id_department}
                                        >
                                            {item.nama_department}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select
                                value={sort}
                                onValueChange={handleSortChange}
                            >
                                <SelectTrigger className="h-11! w-full justify-start rounded-xl border-fc-border text-sm sm:w-44">
                                    <ArrowUpDown className="size-4 shrink-0 text-fc-ink-muted" />
                                    <SelectValue
                                        placeholder={
                                            activeSort?.label ?? 'Urutkan'
                                        }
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
                    </div>

                    <div className="mt-8 flex items-center justify-between gap-2 border-b border-fc-border pb-3">
                        <div className="flex items-center gap-2.5">
                            <Checkbox
                                id="select-all-items"
                                aria-label="Pilih semua item"
                                checked={allSelected}
                                onCheckedChange={toggleSelectAll}
                                disabled={items.data.length === 0}
                            />
                            <h2 className="text-sm font-semibold tracking-wide text-fc-ink">
                                Semua Item
                            </h2>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-fc-primary-tint px-3 py-1 text-xs font-semibold text-fc-primary tabular-nums">
                            <Package className="size-3.5" strokeWidth={1.75} />
                            {items.total}
                        </span>
                    </div>

                    {items.data.length === 0 ? (
                        <div className="mt-4 flex flex-col items-center justify-center gap-4 rounded-xl border border-fc-border bg-fc-panel p-3 py-20 text-center shadow-fc">
                            <div className="flex size-16 items-center justify-center rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-5 text-fc-primary shadow-fc">
                                <Inbox className="size-7" strokeWidth={1.25} />
                            </div>
                            <div>
                                <p className="text-base font-semibold text-fc-ink">
                                    {hasActiveFilters
                                        ? 'Tidak ada hasil pencarian'
                                        : 'Belum ada item'}
                                </p>
                                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-fc-ink-muted">
                                    {search.trim()
                                        ? `Tidak ditemukan item untuk "${search}". Coba kata kunci lain.`
                                        : hasActiveFilters
                                          ? 'Tidak ada item dengan filter yang dipilih.'
                                          : 'Buat item pertama untuk mulai mengelola master aset Anda.'}
                                </p>
                            </div>
                            {hasActiveFilters ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={clearFilters}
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
                                    Tambah Item
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {items.data.map((item, index) => {
                                const accent = ACCENTS[index % ACCENTS.length];

                                return (
                                    <div
                                        key={item.id}
                                        className="group hover: relative flex h-full flex-col overflow-hidden rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-5 shadow-fc transition-all duration-200"
                                    >
                                        <div
                                            aria-hidden
                                            className={cn(
                                                'absolute inset-x-0 top-0 h-1 opacity-60 transition-opacity duration-300 group-hover:opacity-100',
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
                                            <div className="flex min-w-0 items-center gap-2">
                                                <Checkbox
                                                    aria-label={`Pilih ${item.name}`}
                                                    checked={selected.has(
                                                        item.id,
                                                    )}
                                                    onCheckedChange={() =>
                                                        toggleSelect(item.id)
                                                    }
                                                    className="mt-1 shrink-0"
                                                />
                                                <div className="flex min-w-0 items-center gap-3.5">
                                                    <div
                                                        className={cn(
                                                            'group- flex size-12 shrink-0 items-center justify-center rounded-xl text-white duration-300',
                                                            accent.tile,
                                                        )}
                                                    >
                                                        <Package
                                                            className="size-5"
                                                            strokeWidth={1.75}
                                                        />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h3 className="truncate text-sm font-semibold text-fc-ink">
                                                            {item.name}
                                                        </h3>
                                                        <p className="mt-0.5 truncate text-xs text-fc-ink-muted">
                                                            {item.category
                                                                ?.name ??
                                                                'Tanpa kategori'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex shrink-0 gap-0.5 opacity-70 transition-opacity duration-200 group-hover:opacity-100">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 rounded-lg text-fc-ink-muted transition-colors hover:bg-fc-primary-tint hover:text-fc-primary"
                                                    onClick={() =>
                                                        openEdit(item)
                                                    }
                                                    aria-label={`Edit ${item.name}`}
                                                >
                                                    <Pencil className="size-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 rounded-lg text-fc-ink-muted transition-colors hover:bg-destructive/10 hover:text-destructive"
                                                    onClick={() =>
                                                        setDeleting(item)
                                                    }
                                                    aria-label={`Hapus ${item.name}`}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="relative mt-3 flex flex-wrap gap-1.5">
                                            {item.category && (
                                                <span
                                                    className={cn(
                                                        'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold',
                                                        accent.badge,
                                                    )}
                                                >
                                                    <Tags
                                                        className="size-3"
                                                        strokeWidth={2.25}
                                                    />
                                                    {item.category.name}
                                                </span>
                                            )}
                                            {item.department && (
                                                <span className="inline-flex items-center gap-1 rounded-md bg-fc-panel/60 px-2 py-1 text-xs font-medium text-fc-ink-muted ring-border/60">
                                                    <Building2
                                                        className="size-3"
                                                        strokeWidth={2.25}
                                                    />
                                                    {
                                                        item.department
                                                            .nama_department
                                                    }
                                                </span>
                                            )}
                                        </div>

                                        <div className="relative mt-3 flex min-h-[2.5rem] flex-1">
                                            {item.description && (
                                                <p className="line-clamp-2 text-sm leading-relaxed text-fc-ink-muted">
                                                    {item.description}
                                                </p>
                                            )}
                                        </div>

                                        <div className="relative mt-3 flex items-center justify-between gap-3 border-t border-fc-border pt-3">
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
                                                {formatDate(item.created_at)}
                                            </p>
                                            <span className="font-mono text-[11px] text-fc-ink-muted">
                                                <Hash
                                                    className="mr-1 inline size-3"
                                                    strokeWidth={2.25}
                                                />
                                                {item.code}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {selected.size > 0 && (
                        <div className="sticky bottom-4 z-20 mt-5 flex items-center justify-between gap-3 rounded-2xl border border-fc-primary/25 bg-fc-panel px-4 py-3">
                            <p className="flex min-w-0 items-center gap-2 text-sm font-semibold text-fc-ink">
                                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-fc-primary text-[11px] font-bold text-white tabular-nums dark:text-fc-canvas">
                                    {selected.size}
                                </span>
                                <span className="truncate">item dipilih</span>
                            </p>
                            <div className="flex shrink-0 items-center gap-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-9 rounded-xl"
                                    onClick={() => setSelected(new Set())}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    className="h-9 gap-2 rounded-xl"
                                    onClick={() => setAssignOpen(true)}
                                >
                                    <FolderTree className="size-4" />
                                    Assign Kategori
                                </Button>
                            </div>
                        </div>
                    )}

                    {items.last_page > 1 && (
                        <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
                            <p className="text-xs text-fc-ink-muted tabular-nums">
                                Menampilkan {items.from}â€“{items.to} dari{' '}
                                {items.total}
                            </p>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-9 rounded-xl"
                                    disabled={!items.links[0]?.url}
                                    onClick={() =>
                                        goToPage(items.links[0]?.url)
                                    }
                                >
                                    Sebelumnya
                                </Button>
                                {items.links.slice(1, -1).map((link, i) => (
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
                                        !items.links[items.links.length - 1]
                                            ?.url
                                    }
                                    onClick={() =>
                                        goToPage(
                                            items.links[items.links.length - 1]
                                                ?.url,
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
                onOpenChange={(open) => {
                    if (!open && !form.processing) {
                        setFormOpen(false);
                    }
                }}
            >
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-3">
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-fc-border bg-fc-panel p-5 text-fc-primary shadow-fc">
                                {editing ? (
                                    <Pencil
                                        className="size-5"
                                        strokeWidth={1.75}
                                    />
                                ) : (
                                    <Plus
                                        className="size-5"
                                        strokeWidth={1.75}
                                    />
                                )}
                            </span>
                            {editing ? 'Edit Item' : 'Tambah Item'}
                        </DialogTitle>
                        <DialogDescription>
                            {editing
                                ? `Perbarui informasi item "${editing.name}".`
                                : 'Isi data di bawah untuk membuat master item baru.'}
                        </DialogDescription>
                    </DialogHeader>

                    {form.hasErrors && (
                        <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
                            <CircleAlert
                                className="mt-0.5 size-4 shrink-0"
                                strokeWidth={2}
                            />
                            <p>
                                Masih ada field yang belum lengkap atau tidak
                                valid. Periksa kembali data yang diisi.
                            </p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="grid gap-4">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="item-code"
                                className="flex items-center gap-1"
                            >
                                Kode
                                <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="item-code"
                                value={form.data.code}
                                onChange={(event) =>
                                    form.setData('code', event.target.value)
                                }
                                placeholder="Contoh: ITM-001"
                                className="h-11 font-mono"
                                autoFocus
                                required
                            />
                            <p className="text-[11px] text-fc-ink-muted">
                                Kode unik, contoh ITM-001.
                            </p>
                            {form.errors.code && (
                                <p className="text-xs text-destructive">
                                    {form.errors.code}
                                </p>
                            )}
                        </div>
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="item-name"
                                className="flex items-center gap-1"
                            >
                                Nama Item
                                <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="item-name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="Contoh: Notebook Dell Latitude"
                                className="h-11"
                                required
                            />
                            {form.errors.name && (
                                <p className="text-xs text-destructive">
                                    {form.errors.name}
                                </p>
                            )}
                        </div>

                        <div className="grid gap-2.5 rounded-xl border border-fc-border bg-fc-track/30 p-3.5">
                            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-fc-ink-muted uppercase">
                                <Link2 className="size-3.5" strokeWidth={2} />
                                Relasi opsional
                            </p>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="grid gap-1.5">
                                    <Label htmlFor="item-category">
                                        Kategori
                                    </Label>
                                    <Select
                                        value={form.data.category_id}
                                        onValueChange={(value) =>
                                            form.setData('category_id', value)
                                        }
                                    >
                                        <SelectTrigger
                                            id="item-category"
                                            className="h-11 rounded-xl border-fc-border text-sm"
                                        >
                                            <SelectValue placeholder="Tanpa kategori" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="">
                                                Tanpa kategori
                                            </SelectItem>
                                            {categories.map((item) => (
                                                <SelectItem
                                                    key={item.id}
                                                    value={item.id}
                                                >
                                                    {item.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {form.errors.category_id && (
                                        <p className="text-xs text-destructive">
                                            {form.errors.category_id}
                                        </p>
                                    )}
                                </div>
                                <div className="grid gap-1.5">
                                    <Label htmlFor="item-department">
                                        Departemen
                                    </Label>
                                    <Select
                                        value={form.data.department_id}
                                        onValueChange={(value) =>
                                            form.setData('department_id', value)
                                        }
                                    >
                                        <SelectTrigger
                                            id="item-department"
                                            className="h-11 rounded-xl border-fc-border text-sm"
                                        >
                                            <SelectValue placeholder="Tanpa departemen" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="">
                                                Tanpa departemen
                                            </SelectItem>
                                            {departments.map((item) => (
                                                <SelectItem
                                                    key={item.id_department}
                                                    value={item.id_department}
                                                >
                                                    {item.nama_department}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {form.errors.department_id && (
                                        <p className="text-xs text-destructive">
                                            {form.errors.department_id}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="item-description">Deskripsi</Label>
                            <Input
                                id="item-description"
                                value={form.data.description}
                                onChange={(event) =>
                                    form.setData(
                                        'description',
                                        event.target.value,
                                    )
                                }
                                placeholder="Keterangan singkat item"
                                className="h-11"
                            />
                            {form.errors.description && (
                                <p className="text-xs text-destructive">
                                    {form.errors.description}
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
                                className="min-w-28 gap-2"
                            >
                                {form.processing ? (
                                    <Spinner className="size-4" />
                                ) : editing ? (
                                    <Check className="size-4" strokeWidth={2} />
                                ) : (
                                    <Plus className="size-4" strokeWidth={2} />
                                )}
                                {form.processing
                                    ? 'Menyimpan...'
                                    : editing
                                      ? 'Simpan Perubahan'
                                      : 'Tambahkan Item'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={assignOpen}
                onOpenChange={(open) => {
                    if (!open && !assigning) {
                        setAssignOpen(false);
                        setAssignCategory('');
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-3">
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-fc-border bg-fc-panel p-5 text-fc-primary shadow-fc">
                                <FolderTree
                                    className="size-5"
                                    strokeWidth={1.75}
                                />
                            </span>
                            Assign Kategori
                        </DialogTitle>
                        <DialogDescription>
                            Ubah kategori untuk{' '}
                            <span className="font-semibold text-fc-ink">
                                {selected.size} item
                            </span>{' '}
                            yang dipilih sekaligus.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-2.5">
                        <Label htmlFor="assign-category">Kategori</Label>
                        <Select
                            value={assignCategory}
                            onValueChange={setAssignCategory}
                        >
                            <SelectTrigger
                                id="assign-category"
                                className="h-11 rounded-xl border-fc-border text-sm"
                            >
                                <SelectValue placeholder="Pilih kategori" />
                            </SelectTrigger>
                            <SelectContent>
                                {categories.map((item) => (
                                    <SelectItem key={item.id} value={item.id}>
                                        {item.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-[11px] text-fc-ink-muted">
                            Item yang dipilih akan mengganti kategorinya dengan
                            kategori baru ini.
                        </p>
                    </div>

                    <DialogFooter className="gap-2 sm:justify-between">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => {
                                setAssignOpen(false);
                                setAssignCategory('');
                            }}
                            disabled={assigning}
                            className="text-fc-ink-muted"
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            onClick={handleAssignSubmit}
                            disabled={!assignCategory || assigning}
                            className="gap-2"
                        >
                            {assigning ? (
                                <Spinner className="size-4" />
                            ) : (
                                <CheckCircle2 className="size-4" />
                            )}
                            {assigning ? 'Menyimpan...' : 'Terapkan Kategori'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={deleting !== null}
                onOpenChange={(open) => !open && setDeleting(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-destructive/20">
                            <Trash2 className="size-6" strokeWidth={1.75} />
                        </div>
                        <DialogTitle className="mt-3 text-center">
                            Hapus Item
                        </DialogTitle>
                        <DialogDescription className="text-center">
                            Yakin ingin menghapus item di bawah? Tindakan ini
                            tidak dapat dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    {deleting && (
                        <div className="flex items-center gap-3 rounded-xl border border-fc-border bg-fc-track/40 p-3">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-fc-border bg-fc-panel from-destructive/15 p-5 text-destructive shadow-fc">
                                <Package
                                    className="size-5"
                                    strokeWidth={1.75}
                                />
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-fc-ink">
                                    {deleting.name}
                                </p>
                                <p className="mt-0.5 font-mono text-xs text-fc-ink-muted">
                                    {deleting.code}
                                </p>
                            </div>
                        </div>
                    )}
                    <DialogFooter className="gap-2 sm:justify-center">
                        <Button
                            type="button"
                            variant="outline"
                            className="sm:min-w-24"
                            onClick={() => setDeleting(null)}
                            disabled={deletingState}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            className="gap-2 sm:min-w-28"
                            onClick={handleDelete}
                            disabled={deleting === null}
                        >
                            {deletingState ? (
                                <Spinner className="size-4" />
                            ) : (
                                <Trash2 className="size-4" />
                            )}
                            Hapus Item
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

ItemsIndex.layout = (props: { tenant?: { code: string | number } | null }) => ({
    breadcrumbs: [
        {
            title: 'Master Item',
            href: indexRoute({ tenant: props.tenant?.code! }).url,
        },
    ],
});
