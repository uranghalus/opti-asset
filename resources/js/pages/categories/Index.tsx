import { router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowUpDown,
    CalendarClock,
    ChevronRight,
    Hash,
    Inbox,
    Layers,
    Pencil,
    Plus,
    Search,
    Sparkles,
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
    destroy,
    destroyBulk,
    generate,
    index as indexRoute,
    store,
    update,
} from '@/routes/tenant/categories';

type ClassificationOption = {
    id: string;
    code: string | null;
    name: string;
    asset_group_id?: string;
    asset_category_id?: string;
    asset_cluster_id?: string;
};

type ClassificationLevel = 'GROUP' | 'CATEGORY' | 'CLUSTER' | 'SUBCLUSTER';

type ChainNode = {
    level: ClassificationLevel;
    id: string;
    code: string | null;
    name: string;
};

type Category = {
    id: string;
    name: string;
    code: string | null;
    classification_type: ClassificationLevel | null;
    classification_id: string | null;
    chain: ChainNode[];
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
    categories: PaginatedData<Category>;
    groups: ClassificationOption[];
    optionCategories: ClassificationOption[];
    optionClusters: ClassificationOption[];
    optionSubClusters: ClassificationOption[];
    filters: Filters;
    tenant?: { code: string | number } | null;
};

type GenerateSummary = {
    created: number;
    skipped: number;
    total: number;
};

const SORT_OPTIONS = [
    { value: '', label: 'Terbaru' },
    { value: 'name', label: 'Nama (Aâ€“Z)' },
    { value: '-name', label: 'Nama (Zâ€“A)' },
    { value: 'code', label: 'Kode (Aâ€“Z)' },
    { value: '-code', label: 'Kode (Zâ€“A)' },
];

const ACCENTS = [
    {
        tile: 'bg-fc-amber',
        glow: '',
        icon: 'text-fc-amber dark:text-fc-amber',
        bar: 'bg-fc-amber',
        badge: 'border-fc-amber/15 bg-fc-amber-tint text-fc-amber',
    },
    {
        tile: 'bg-fc-teal',
        glow: '',
        icon: 'text-fc-teal-ink dark:text-fc-teal-ink',
        bar: 'bg-fc-teal',
        badge: 'border-fc-teal/15 bg-fc-teal-tint text-fc-teal-ink',
    },
    {
        tile: 'bg-fc-sky',
        glow: '',
        icon: 'text-fc-sky-ink dark:text-fc-sky-ink',
        bar: 'bg-fc-sky',
        badge: 'border-fc-sky/15 bg-fc-sky-tint text-fc-sky-ink',
    },
];

const LEVEL_LABELS: Record<ClassificationLevel, string> = {
    GROUP: 'Golongan',
    CATEGORY: 'Kategori',
    CLUSTER: 'Cluster',
    SUBCLUSTER: 'Sub Cluster',
};

function formatDate(value: string): string {
    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

type CategoryForm = {
    name: string;
    classification_type: ClassificationLevel | '';
    classification_id: string;
};

const EMPTY_FORM: CategoryForm = {
    name: '',
    classification_type: '',
    classification_id: '',
};

export default function CategoriesIndex() {
    const page = usePage().props as unknown as PageProps;
    const {
        categories,
        groups,
        optionCategories,
        optionClusters,
        optionSubClusters,
        filters,
        tenant,
    } = page;
    const tenantCode = tenant?.code as string | number;

    const [search, setSearch] = useState(filters.search ?? '');
    const [sort, setSort] = useState(filters.sort ?? '');
    const [prevFilters, setPrevFilters] = useState(filters);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Category | null>(null);
    const [deleting, setDeleting] = useState<Category | null>(null);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
    const [bulkDeleting, setBulkDeleting] = useState(false);
    const [generateOpen, setGenerateOpen] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [selGroup, setSelGroup] = useState('');
    const [selCategory, setSelCategory] = useState('');
    const [selCluster, setSelCluster] = useState('');
    const [selSubCluster, setSelSubCluster] = useState('');
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const isProcessing = useIsProcessing();

    const pageIds = categories.data.map((category) => category.id);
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

    const form = useForm<CategoryForm>(EMPTY_FORM);

    const cascadeCategories = (optionCategories ?? []).filter(
        (item) => selGroup && item.asset_group_id === selGroup,
    );
    const cascadeClusters = (optionClusters ?? []).filter(
        (item) => selCategory && item.asset_category_id === selCategory,
    );
    const cascadeSubClusters = (optionSubClusters ?? []).filter(
        (item) => selCluster && item.asset_cluster_id === selCluster,
    );

    const selectedLevel: ClassificationLevel | null = selSubCluster
        ? 'SUBCLUSTER'
        : selCluster
          ? 'CLUSTER'
          : selCategory
            ? 'CATEGORY'
            : selGroup
              ? 'GROUP'
              : null;

    const selectedCode = [
        groups.find((item) => item.id === selGroup)?.code,
        cascadeCategories.find((item) => item.id === selCategory)?.code,
        cascadeClusters.find((item) => item.id === selCluster)?.code,
        cascadeSubClusters.find((item) => item.id === selSubCluster)?.code,
    ]
        .filter((code): code is string => Boolean(code))
        .join('.');

    const selectedNode =
        cascadeSubClusters.find((item) => item.id === selSubCluster) ??
        cascadeClusters.find((item) => item.id === selCluster) ??
        cascadeCategories.find((item) => item.id === selCategory) ??
        groups.find((item) => item.id === selGroup) ??
        null;

    const applySelection = (
        groupId: string,
        category?: ClassificationOption,
        cluster?: ClassificationOption,
        subCluster?: ClassificationOption,
    ) => {
        const node = subCluster ?? cluster ?? category;
        const selectedGroup = groups.find((item) => item.id === groupId);

        form.setData('name', node?.name ?? selectedGroup?.name ?? '');
    };

    const handleSelectGroup = (value: string) => {
        setSelGroup(value);
        setSelCategory('');
        setSelCluster('');
        setSelSubCluster('');
        applySelection(value);
    };

    const handleSelectCategory = (value: string) => {
        setSelCategory(value);
        setSelCluster('');
        setSelSubCluster('');
        applySelection(
            selGroup,
            optionCategories.find((item) => item.id === value),
        );
    };

    const handleSelectCluster = (value: string) => {
        setSelCluster(value);
        setSelSubCluster('');
        applySelection(
            selGroup,
            optionCategories.find((item) => item.id === selCategory),
            optionClusters.find((item) => item.id === value),
        );
    };

    const handleSelectSubCluster = (value: string) => {
        setSelSubCluster(value);
        applySelection(
            selGroup,
            optionCategories.find((item) => item.id === selCategory),
            optionClusters.find((item) => item.id === selCluster),
            optionSubClusters.find((item) => item.id === value),
        );
    };

    if (
        filters.search !== prevFilters.search ||
        filters.sort !== prevFilters.sort
    ) {
        setPrevFilters(filters);
        setSearch(filters.search ?? '');
        setSort(filters.sort ?? '');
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
        const currentSearch =
            overrides.search !== undefined ? overrides.search : search;
        const currentSort =
            overrides.sort !== undefined ? overrides.sort : sort;

        const params: Record<string, string> = {};

        if (currentSearch.trim()) {
            params.search = currentSearch.trim();
        }

        if (currentSort) {
            params.sort = currentSort;
        }

        router.get(indexRoute({ tenant: tenantCode }).url, params, {
            preserveState: true,
            replace: true,
            only: [
                'categories',
                'groups',
                'filters',
                'optionCategories',
                'optionClusters',
                'optionSubClusters',
            ],
        });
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

    const clearFilters = () => {
        setSearch('');
        setSort('');
        reload({ search: '', sort: '' });
        searchInputRef.current?.focus();
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        setSelGroup('');
        setSelCategory('');
        setSelCluster('');
        setSelSubCluster('');
        setFormOpen(true);
    };

    const openEdit = (category: Category) => {
        setEditing(category);
        form.reset();
        form.setData({
            name: category.name,
            classification_type: category.classification_type ?? '',
            classification_id: category.classification_id ?? '',
        });
        setSelGroup(category.chain[0]?.id ?? '');
        setSelCategory(category.chain[1]?.id ?? '');
        setSelCluster(category.chain[2]?.id ?? '');
        setSelSubCluster(category.chain[3]?.id ?? '');
        setFormOpen(true);
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!selectedLevel || !selectedNode) {
            toast.error('Pilih golongan dari klasifikasi terlebih dahulu.');

            return;
        }

        form.setData('classification_type', selectedLevel);
        form.setData('classification_id', selectedNode.id);

        const options = {
            only: ['categories', 'groups', 'filters'],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                toast.success(
                    editing
                        ? 'Kategori berhasil diperbarui.'
                        : 'Kategori berhasil ditambahkan.',
                );
            },
            onError: () => {
                toast.error('Periksa kembali data yang diisi.');
            },
        };

        if (editing) {
            form.patch(
                update({ tenant: tenantCode, category: editing.id }).url,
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

        router.delete(
            destroy({ tenant: tenantCode, category: deleting.id }).url,
            {
                only: ['categories', 'groups', 'filters'],
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => {
                    setDeleting(null);
                    toast.success('Kategori berhasil dihapus.');
                },
                onError: () => {
                    toast.error('Gagal menghapus kategori.');
                },
            },
        );
    };

    const handleBulkDelete = () => {
        if (selected.size === 0) {
            return;
        }

        setBulkDeleting(true);

        router.delete(destroyBulk({ tenant: tenantCode }).url, {
            data: { ids: Array.from(selected) },
            only: ['categories', 'groups', 'filters'],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setBulkDeleting(false);
                setBulkDeleteOpen(false);
                setSelected(new Set());
                toast.success('Kategori terpilih berhasil dihapus.');
            },
            onError: () => {
                setBulkDeleting(false);
                toast.error('Gagal menghapus kategori.');
            },
        });
    };

    const handleGenerate = () => {
        if (!tenant) {
            toast.error('Tenant tidak ditemukan.');

            return;
        }

        setGenerating(true);

        router.post(
            generate({ tenant: tenant.code }).url,
            {},
            {
                only: [
                    'categories',
                    'groups',
                    'filters',
                    'optionCategories',
                    'optionClusters',
                    'optionSubClusters',
                ],
                preserveState: true,
                preserveScroll: true,
                onSuccess: (page) => {
                    setGenerating(false);
                    setGenerateOpen(false);

                    const flash = (
                        page as unknown as {
                            flash?: {
                                success?: string;
                                generate_summary?: GenerateSummary;
                            };
                        }
                    ).flash;
                    const summary = flash?.generate_summary;

                    if (summary && summary.created === 0) {
                        toast.info(
                            flash?.success ??
                                'Tidak ada kategori baru yang dibuat.',
                        );

                        return;
                    }

                    toast.success(
                        flash?.success ??
                            `${summary?.created ?? 0} kategori berhasil dibuat.`,
                    );
                },
                onError: () => {
                    setGenerating(false);
                    toast.error('Gagal membuat kategori dari klasifikasi.');
                },
            },
        );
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
                                <Tags className="size-6" strokeWidth={1.5} />
                            </div>
                            <div>
                                <h1 className="font-jakarta text-[24px] leading-8 font-bold tracking-[-0.6px] text-fc-ink">
                                    Kategori Item
                                </h1>
                                <p className="mt-1 text-sm text-fc-ink-muted">
                                    Kelola kategori untuk mengelompokkan item
                                    berdasarkan klasifikasi aset Anda.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setGenerateOpen(true)}
                                className="h-auto gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 hover:active:translate-y-0"
                            >
                                <Sparkles
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                                Generate dari Klasifikasi
                            </Button>
                            <Button
                                size="sm"
                                onClick={openCreate}
                                className="group h-auto gap-2 rounded-xl bg-fc-primary px-4 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:bg-fc-primary-hover hover:active:translate-y-0 dark:text-fc-canvas"
                            >
                                <span className="flex size-5 items-center justify-center rounded-lg bg-white/20 duration-200">
                                    <Plus
                                        className="size-3.5"
                                        strokeWidth={2.25}
                                    />
                                </span>
                                Tambah Kategori
                            </Button>
                        </div>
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
                                placeholder="Cari nama atau kode kategori..."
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

                        <Select value={sort} onValueChange={handleSortChange}>
                            <SelectTrigger className="h-11! w-full justify-start rounded-xl border-fc-border text-sm sm:w-44">
                                <ArrowUpDown className="size-4 shrink-0 text-fc-ink-muted" />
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

                    <div className="mt-8 flex items-center justify-between gap-2 border-b border-fc-border pb-3">
                        <div className="flex items-center gap-2.5">
                            <Checkbox
                                id="select-all-categories"
                                aria-label="Pilih semua kategori"
                                checked={allSelected}
                                onCheckedChange={toggleSelectAll}
                                disabled={categories.data.length === 0}
                            />
                            <h2 className="text-sm font-semibold tracking-wide text-fc-ink">
                                Semua Kategori
                            </h2>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-fc-primary-tint px-3 py-1 text-xs font-semibold text-fc-primary tabular-nums">
                            <Tags className="size-3.5" strokeWidth={1.75} />
                            {categories.total}
                        </span>
                    </div>

                    {categories.data.length === 0 ? (
                        <div className="mt-4 flex flex-col items-center justify-center gap-4 rounded-xl border border-fc-border bg-fc-panel p-3 py-20 text-center shadow-fc">
                            <div className="flex size-16 items-center justify-center rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-5 text-fc-primary shadow-fc">
                                <Inbox className="size-7" strokeWidth={1.25} />
                            </div>
                            <div>
                                <p className="text-base font-semibold text-fc-ink">
                                    {search.trim()
                                        ? 'Tidak ada hasil pencarian'
                                        : 'Belum ada kategori'}
                                </p>
                                <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-fc-ink-muted">
                                    {search.trim()
                                        ? `Tidak ditemukan kategori untuk "${search}". Coba kata kunci lain.`
                                        : 'Buat kategori pertama untuk mulai mengelompokkan item Anda.'}
                                </p>
                            </div>
                            {search.trim() ? (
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
                                    Tambah Kategori
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {categories.data.map((category, index) => {
                                const accent = ACCENTS[index % ACCENTS.length];

                                return (
                                    <div
                                        key={category.id}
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
                                            <div className="flex items-center gap-2">
                                                <Checkbox
                                                    aria-label={`Pilih ${category.name}`}
                                                    checked={selected.has(
                                                        category.id,
                                                    )}
                                                    onCheckedChange={() =>
                                                        toggleSelect(
                                                            category.id,
                                                        )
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
                                                        <Tags
                                                            className="size-5"
                                                            strokeWidth={1.75}
                                                        />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h3 className="truncate text-sm font-semibold text-fc-ink">
                                                            {category.name}
                                                        </h3>
                                                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-fc-ink-muted">
                                                            {category.chain
                                                                .length > 0 ? (
                                                                category.chain.map(
                                                                    (
                                                                        node,
                                                                        i,
                                                                    ) => (
                                                                        <span
                                                                            key={`${node.level}-${node.id}`}
                                                                            className="flex items-center gap-1"
                                                                        >
                                                                            {i >
                                                                                0 && (
                                                                                <ChevronRight className="size-3 text-fc-ink-muted/60" />
                                                                            )}
                                                                            {
                                                                                node.name
                                                                            }
                                                                        </span>
                                                                    ),
                                                                )
                                                            ) : (
                                                                <span>-</span>
                                                            )}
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
                                                        openEdit(category)
                                                    }
                                                    aria-label={`Edit ${category.name}`}
                                                >
                                                    <Pencil className="size-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 rounded-lg text-fc-ink-muted transition-colors hover:bg-destructive/10 hover:text-destructive"
                                                    onClick={() =>
                                                        setDeleting(category)
                                                    }
                                                    aria-label={`Hapus ${category.name}`}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="relative mt-3 flex items-center justify-between gap-3 border-t border-fc-border pt-3">
                                            <span
                                                className={cn(
                                                    'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold',
                                                    accent.badge,
                                                )}
                                            >
                                                <Layers
                                                    className="size-3.5"
                                                    strokeWidth={2}
                                                />
                                                {category.classification_type
                                                    ? LEVEL_LABELS[
                                                          category
                                                              .classification_type
                                                      ]
                                                    : '-'}
                                            </span>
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
                                                    category.created_at,
                                                )}
                                            </p>
                                        </div>

                                        <div className="relative mt-3 flex items-center justify-between gap-3">
                                            <span
                                                className={cn(
                                                    'inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] font-semibold',
                                                    accent.badge,
                                                )}
                                            >
                                                <Hash
                                                    className="size-3"
                                                    strokeWidth={2.25}
                                                />
                                                {category.code ?? '-'}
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
                                <span className="truncate">
                                    kategori dipilih
                                </span>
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
                                    variant="destructive"
                                    size="sm"
                                    className="h-9 gap-2 rounded-xl"
                                    onClick={() => setBulkDeleteOpen(true)}
                                >
                                    <Trash2 className="size-4" />
                                    Hapus Terpilih
                                </Button>
                            </div>
                        </div>
                    )}

                    {categories.last_page > 1 && (
                        <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
                            <p className="text-xs text-fc-ink-muted tabular-nums">
                                Menampilkan {categories.from}â€“{categories.to}{' '}
                                dari {categories.total}
                            </p>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-9 rounded-xl"
                                    disabled={!categories.links[0]?.url}
                                    onClick={() =>
                                        goToPage(categories.links[0]?.url)
                                    }
                                >
                                    Sebelumnya
                                </Button>
                                {categories.links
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
                                        !categories.links[
                                            categories.links.length - 1
                                        ]?.url
                                    }
                                    onClick={() =>
                                        goToPage(
                                            categories.links[
                                                categories.links.length - 1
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
                open={generateOpen}
                onOpenChange={(open) => !generating && setGenerateOpen(open)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            Generate Kategori dari Klasifikasi
                        </DialogTitle>
                        <DialogDescription>
                            Satu kategori dibuat untuk setiap node terdalam
                            (daun) pada klasifikasi aset. Kategori yang sudah
                            tertaut ke node yang sama akan dilewati.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-fc-primary/5 px-3.5 py-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-fc-primary/25 bg-fc-primary/15 text-fc-primary">
                            <Sparkles className="size-4" strokeWidth={1.75} />
                        </span>
                        <div className="space-y-1 text-xs text-fc-ink-muted">
                            <p className="font-semibold text-fc-ink">
                                Sub cluster, cluster tanpa sub cluster, kategori
                                tanpa cluster, dan golongan tanpa kategori akan
                                dijadikan kategori.
                            </p>
                            <p>
                                Aman dijalankan berulang: kategori yang sudah
                                ada tidak diduplikasi.
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setGenerateOpen(false)}
                            disabled={generating}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            onClick={handleGenerate}
                            disabled={generating}
                            className="min-w-28"
                        >
                            {generating ? (
                                <Spinner className="mr-2 size-4" />
                            ) : (
                                <Sparkles
                                    className="mr-2 size-4"
                                    strokeWidth={1.75}
                                />
                            )}
                            Generate
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={formOpen}
                onOpenChange={(open) => !open && setFormOpen(false)}
            >
                <DialogContent className="bg-fc-panel/95 sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? 'Edit Kategori' : 'Tambah Kategori'}
                        </DialogTitle>
                        <DialogDescription>
                            {editing
                                ? 'Perbarui informasi kategori item.'
                                : 'Buat kategori item baru.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="grid gap-4">
                        <div className="flex items-center gap-2.5 rounded-xl border border-primary/20 bg-fc-primary/5 px-3.5 py-3">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-fc-primary/25 bg-fc-primary/15 text-fc-primary">
                                <Layers className="size-4" strokeWidth={1.75} />
                            </span>
                            <div>
                                <p className="text-xs font-semibold text-fc-ink">
                                    Pilih dari Klasifikasi Aset
                                </p>
                                <p className="mt-0.5 text-[11px] text-fc-ink-muted">
                                    Kode & nama mengikuti level terdalam yang
                                    dipilih.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label className="flex items-center gap-1">
                                    Golongan
                                    <span className="text-destructive">*</span>
                                </Label>
                                <Select
                                    value={selGroup}
                                    onValueChange={handleSelectGroup}
                                >
                                    <SelectTrigger className="h-11 w-full rounded-xl border-fc-border text-sm">
                                        <SelectValue placeholder="Pilih Golongan" />
                                    </SelectTrigger>
                                    <SelectContent
                                        className="max-h-60 max-w-full overflow-y-auto"
                                        position="item-aligned"
                                        align="start"
                                    >
                                        {groups.map((item) => (
                                            <SelectItem
                                                key={item.id}
                                                value={item.id}
                                            >
                                                <div className="max-w-full truncate">
                                                    {item.code
                                                        ? `${item.code} - `
                                                        : ''}
                                                    {item.name}
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {form.errors.classification_id && (
                                    <p className="text-xs text-destructive">
                                        {form.errors.classification_id}
                                    </p>
                                )}
                            </div>
                            <div className="grid gap-2">
                                <Label>Kategori</Label>
                                <Select
                                    value={selCategory}
                                    onValueChange={handleSelectCategory}
                                    disabled={!selGroup}
                                >
                                    <SelectTrigger className="h-11 w-full rounded-xl border-fc-border text-sm">
                                        <SelectValue
                                            placeholder={
                                                selGroup
                                                    ? 'Pilih Kategori'
                                                    : 'Pilih golongan dulu'
                                            }
                                        />
                                    </SelectTrigger>
                                    <SelectContent
                                        className="max-h-60 max-w-full overflow-y-auto"
                                        position="item-aligned"
                                        align="start"
                                    >
                                        {cascadeCategories.map((item) => (
                                            <SelectItem
                                                key={item.id}
                                                value={item.id}
                                            >
                                                <div className="max-w-full truncate">
                                                    {item.code
                                                        ? `${item.code} - `
                                                        : ''}
                                                    {item.name}
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>Cluster</Label>
                                <Select
                                    value={selCluster}
                                    onValueChange={handleSelectCluster}
                                    disabled={!selCategory}
                                >
                                    <SelectTrigger className="h-11 w-full rounded-xl border-fc-border text-sm">
                                        <SelectValue
                                            placeholder={
                                                selCategory
                                                    ? 'Pilih Cluster'
                                                    : 'Pilih kategori dulu'
                                            }
                                        />
                                    </SelectTrigger>
                                    <SelectContent
                                        className="max-h-60 max-w-full overflow-y-auto"
                                        position="item-aligned"
                                        align="start"
                                    >
                                        {cascadeClusters.map((item) => (
                                            <SelectItem
                                                key={item.id}
                                                value={item.id}
                                            >
                                                <div className="max-w-full truncate">
                                                    {item.code
                                                        ? `${item.code} - `
                                                        : ''}
                                                    {item.name}
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>Sub Cluster</Label>
                                <Select
                                    value={selSubCluster}
                                    onValueChange={handleSelectSubCluster}
                                    disabled={!selCluster}
                                >
                                    <SelectTrigger className="h-11 w-full rounded-xl border-fc-border text-sm">
                                        <SelectValue
                                            placeholder={
                                                selCluster
                                                    ? 'Pilih Sub Cluster'
                                                    : 'Pilih cluster dulu'
                                            }
                                        />
                                    </SelectTrigger>
                                    <SelectContent
                                        className="max-h-60 max-w-full overflow-y-auto"
                                        position="item-aligned"
                                        align="start"
                                    >
                                        {cascadeSubClusters.map((item) => (
                                            <SelectItem
                                                key={item.id}
                                                value={item.id}
                                            >
                                                <div className="max-w-full truncate">
                                                    {item.code
                                                        ? `${item.code} - `
                                                        : ''}
                                                    {item.name}
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {selectedLevel && (
                            <div className="flex items-center gap-2.5 rounded-lg border border-fc-primary/25 bg-fc-primary/5 px-3 py-2.5">
                                <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-fc-primary/25 bg-fc-primary/15 text-fc-primary">
                                    <Hash
                                        className="size-3.5"
                                        strokeWidth={2}
                                    />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-semibold tracking-wider text-fc-ink-muted uppercase">
                                        Kode Kategori Otomatis
                                    </p>
                                    <p className="truncate font-mono text-sm font-bold text-fc-primary tabular-nums">
                                        {selectedCode || '-'}
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="grid gap-2">
                            <Label htmlFor="category-name">Nama Kategori</Label>
                            <Input
                                id="category-name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder={
                                    editing
                                        ? 'Contoh: Komputer & Laptop'
                                        : 'Terisi otomatis dari klasifikasi'
                                }
                                autoFocus={Boolean(editing)}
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
                        <DialogTitle>Hapus Kategori</DialogTitle>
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
            <Dialog
                open={bulkDeleteOpen}
                onOpenChange={(open) => !open && setBulkDeleteOpen(false)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus Kategori</DialogTitle>
                        <DialogDescription>
                            Yakin ingin menghapus {selected.size} kategori
                            terpilih? Tindakan ini tidak dapat dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setBulkDeleteOpen(false)}
                            disabled={bulkDeleting}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleBulkDelete}
                            disabled={bulkDeleting}
                        >
                            {bulkDeleting ? (
                                <Spinner className="mr-2 size-4" />
                            ) : (
                                <Trash2 className="mr-2 size-4" />
                            )}
                            Hapus {selected.size} Kategori
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

CategoriesIndex.layout = (props: {
    tenant?: { code: string | number } | null;
}) => ({
    breadcrumbs: [
        {
            title: 'Kategori',
            href: indexRoute({ tenant: props.tenant?.code! }).url,
        },
    ],
});
