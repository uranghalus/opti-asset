import { router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowUpDown,
    Boxes,
    Building2,
    Check,
    CircleAlert,
    FolderTree,
    Inbox,
    Info,
    Package,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    Tags,
    Trash2,
    Unplug,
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
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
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
    brand: string | null;
    category_id: string | null;
    department_id: string | null;
    useful_life_years: number | null;
    description: string | null;
    created_at: string;
    assets_count: number;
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

type Stats = {
    total: number;
    categories_used: number;
    assets_linked: number;
    unused: number;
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
    stats: Stats;
    filters: Filters;
    tenant?: { code: string | number } | null;
};

const SORT_OPTIONS = [
    { value: '', label: 'Terbaru' },
    { value: 'name', label: 'Nama (A–Z)' },
    { value: '-name', label: 'Nama (Z–A)' },
    { value: 'code', label: 'Kode (A–Z)' },
    { value: '-code', label: 'Kode (Z–A)' },
];

const ALL = '';

type ItemForm = {
    code: string;
    name: string;
    brand: string;
    category_id: string;
    department_id: string;
    useful_life_years: string;
    description: string;
};

const EMPTY_FORM: ItemForm = {
    code: '',
    name: '',
    brand: '',
    category_id: '',
    department_id: '',
    useful_life_years: '',
    description: '',
};

function formatDate(value: string): string {
    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function numId(value: number): string {
    return value.toLocaleString('id-ID');
}

function isMobileViewport(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 1024;
}

const SUMMARY_TONES = {
    teal: {
        card: 'border-fc-teal/15 bg-fc-teal-tint',
        label: 'text-fc-teal-ink',
        value: 'text-fc-teal-ink',
        unit: 'text-fc-teal-ink/75',
        icon: 'text-fc-teal',
        tile: 'bg-fc-teal/15',
    },
    indigo: {
        card: 'border-fc-primary/15 bg-fc-primary-tint',
        label: 'text-fc-indigo-ink',
        value: 'text-fc-indigo-ink',
        unit: 'text-fc-indigo-ink/75',
        icon: 'text-fc-primary',
        tile: 'bg-fc-primary/12',
    },
    sky: {
        card: 'border-fc-sky/15 bg-fc-sky-tint',
        label: 'text-fc-sky-ink',
        value: 'text-fc-sky-ink',
        unit: 'text-fc-sky-ink/75',
        icon: 'text-fc-sky',
        tile: 'bg-fc-sky/15',
    },
    violet: {
        card: 'border-fc-violet/15 bg-fc-violet-tint',
        label: 'text-fc-violet',
        value: 'text-fc-violet',
        unit: 'text-fc-violet/75',
        icon: 'text-fc-violet',
        tile: 'bg-fc-violet/12',
    },
} as const;

type SummaryToneName = keyof typeof SUMMARY_TONES;

const SUMMARY_CARDS: {
    key: keyof Stats;
    label: string;
    unit: string;
    tone: SummaryToneName;
    icon: typeof Package;
    tooltip: string;
}[] = [
    {
        key: 'total',
        label: 'Total Item',
        unit: 'Item',
        tone: 'teal',
        icon: Package,
        tooltip: 'Seluruh item terdaftar pada tenant ini.',
    },
    {
        key: 'categories_used',
        label: 'Klasifikasi Terhubung',
        unit: 'Kategori',
        tone: 'indigo',
        icon: FolderTree,
        tooltip: 'Jumlah kategori yang dipakai sebagai klasifikasi item.',
    },
    {
        key: 'assets_linked',
        label: 'Unit Terkait',
        unit: 'Unit',
        tone: 'sky',
        icon: Boxes,
        tooltip: 'Jumlah aset yang terhubung ke item (jumlah aset in tenant).',
    },
    {
        key: 'unused',
        label: 'Belum Dipakai',
        unit: 'Item',
        tone: 'violet',
        icon: Unplug,
        tooltip: 'Item yang belum memiliki aset terkait.',
    },
];

function FormField({
    label,
    htmlFor,
    required,
    error,
    hint,
    children,
}: {
    label: string;
    htmlFor: string;
    required?: boolean;
    error?: string;
    hint?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="grid gap-1.5">
            <Label
                htmlFor={htmlFor}
                className="flex items-center gap-1 text-[13px] font-semibold text-fc-ink"
            >
                {label}
                {required && <span className="text-destructive">*</span>}
            </Label>
            {children}
            {hint && !error && (
                <p className="text-[11px] leading-relaxed text-fc-ink-muted">
                    {hint}
                </p>
            )}
            {error && (
                <p
                    id={`${htmlFor}-error`}
                    role="alert"
                    className="text-[12px] font-medium text-destructive"
                >
                    {error}
                </p>
            )}
        </div>
    );
}

export default function ItemsIndex() {
    const page = usePage().props as unknown as PageProps;
    const { items, categories, departments, stats, filters } = page;
    const tenantCode = page.tenant?.code as string | number;

    const [search, setSearch] = useState(filters.search);
    const [sort, setSort] = useState(filters.sort);
    const [category, setCategory] = useState(filters.category);
    const [department, setDepartment] = useState(filters.department);
    const [prevFilters, setPrevFilters] = useState(filters);
    const [formOpen, setFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<Item | null>(null);
    const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
    const [deleting, setDeleting] = useState<Item | null>(null);
    const [deletingState, setDeletingState] = useState(false);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [assignOpen, setAssignOpen] = useState(false);
    const [assignCategory, setAssignCategory] = useState('');
    const [assigning, setAssigning] = useState(false);
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const codeInputRef = useRef<HTMLInputElement>(null);
    const isProcessing = useIsProcessing();

    const form = useForm<ItemForm>(EMPTY_FORM);

    form.transform((data) => ({
        ...data,
        brand: data.brand === '' ? null : data.brand,
        category_id: data.category_id === '' ? null : data.category_id,
        department_id: data.department_id === '' ? null : data.department_id,
        useful_life_years:
            data.useful_life_years === ''
                ? null
                : Number(data.useful_life_years),
        description: data.description === '' ? null : data.description,
    }));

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

    useEffect(() => {
        if (formMode === 'create' && !isMobileViewport()) {
            codeInputRef.current?.focus();
        }
    }, [formMode]);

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
                only: ['items', 'stats', 'filters'],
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

    const setFormFromItem = (item: Item) => {
        form.setData({
            code: item.code,
            name: item.name,
            brand: item.brand ?? '',
            category_id: item.category_id ?? '',
            department_id: item.department_id ?? '',
            useful_life_years:
                item.useful_life_years === null
                    ? ''
                    : String(item.useful_life_years),
            description: item.description ?? '',
        });
    };

    const openCreate = () => {
        setEditingItem(null);
        setFormMode('create');
        form.reset();

        if (isMobileViewport()) {
            setFormOpen(true);
        }
    };

    const openEdit = (item: Item) => {
        setEditingItem(item);
        setFormMode('edit');
        setFormFromItem(item);

        if (isMobileViewport()) {
            setFormOpen(true);
        }
    };

    const resetEditor = () => {
        if (formMode === 'edit' && editingItem) {
            setFormFromItem(editingItem);
        } else {
            form.reset();
        }
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            only: ['items', 'stats', 'filters'],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                toast.success(
                    formMode === 'edit' && editingItem
                        ? 'Item berhasil diperbarui.'
                        : 'Item berhasil ditambahkan.',
                );
                setEditingItem(null);
                setFormMode('create');
                form.reset();
            },
            onError: () => {
                toast.error('Periksa kembali data yang diisi.');
            },
        };

        if (formMode === 'edit' && editingItem) {
            form.patch(
                update({ tenant: tenantCode, item: editingItem.id }).url,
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
            only: ['items', 'stats', 'filters'],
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
            router.get(
                url,
                {},
                {
                    preserveState: true,
                    replace: true,
                    only: ['items', 'stats'],
                },
            );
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
            batchCategory({ tenant: tenantCode }).url,
            {
                ids: Array.from(selected),
                category_id: assignCategory,
            },
            {
                only: ['items', 'stats'],
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => {
                    setAssigning(false);
                    setAssignOpen(false);
                    setAssignCategory('');
                    toast.success(
                        `${selected.size} item berhasil diubah kategorinya.`,
                    );
                    setSelected(new Set());
                },
                onError: () => {
                    setAssigning(false);
                    toast.error('Gagal mengubah kategori item.');
                },
            },
        );
    };

    const activeSort = SORT_OPTIONS.find((option) => option.value === sort);

    const summaryCards = SUMMARY_CARDS.map((card) => {
        const tone = SUMMARY_TONES[card.tone];

        return {
            ...card,
            tone,
            value: numId(stats[card.key]),
        };
    });

    const editorTitle =
        formMode === 'edit' && editingItem
            ? `Ubah: ${editingItem.name}`
            : 'Tambah Item Baru';

    const editorDescription =
        formMode === 'edit' && editingItem
            ? 'Perbarui informasi item di bawah ini.'
            : 'Isi data di bawah untuk membuat item baru.';

    const renderFormFields = () => (
        <>
            <FormField
                label="Kode Item"
                htmlFor="item-code"
                required
                hint="Kode unik — contoh ITM-001."
                error={form.errors.code}
            >
                <Input
                    id="item-code"
                    ref={codeInputRef}
                    value={form.data.code}
                    onChange={(event) =>
                        form.setData('code', event.target.value)
                    }
                    placeholder="Contoh: ITM-001"
                    aria-describedby={
                        form.errors.code ? 'item-code-error' : undefined
                    }
                    aria-invalid={Boolean(form.errors.code)}
                    className="h-11 rounded-lg border-fc-border font-mono text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/25"
                    required
                />
            </FormField>

            <FormField
                label="Nama Item"
                htmlFor="item-name"
                required
                error={form.errors.name}
            >
                <Input
                    id="item-name"
                    value={form.data.name}
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                    placeholder="Contoh: Notebook Dell Latitude"
                    aria-describedby={
                        form.errors.name ? 'item-name-error' : undefined
                    }
                    aria-invalid={Boolean(form.errors.name)}
                    className="h-11 rounded-lg border-fc-border text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/25"
                    required
                />
            </FormField>

            <FormField
                label="Merek / Tipe"
                htmlFor="item-brand"
                error={form.errors.brand}
            >
                <Input
                    id="item-brand"
                    value={form.data.brand}
                    onChange={(event) =>
                        form.setData('brand', event.target.value)
                    }
                    placeholder="Contoh: Apple · 18GB/512GB"
                    aria-describedby={
                        form.errors.brand ? 'item-brand-error' : undefined
                    }
                    aria-invalid={Boolean(form.errors.brand)}
                    className="h-11 rounded-lg border-fc-border text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/25"
                />
            </FormField>

            <div className="grid gap-3.5 sm:grid-cols-2">
                <FormField
                    label="Kategori"
                    htmlFor="item-category"
                    error={form.errors.category_id}
                >
                    <Select
                        value={form.data.category_id}
                        onValueChange={(value) =>
                            form.setData('category_id', value)
                        }
                    >
                        <SelectTrigger
                            id="item-category"
                            aria-invalid={Boolean(form.errors.category_id)}
                            className="h-11 w-full rounded-lg border-fc-border text-[13px] text-fc-ink"
                        >
                            <SelectValue placeholder="Tanpa kategori" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL}>Tanpa kategori</SelectItem>
                            {categories.map((item) => (
                                <SelectItem key={item.id} value={item.id}>
                                    {item.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </FormField>

                <FormField
                    label="Departemen"
                    htmlFor="item-department"
                    error={form.errors.department_id}
                >
                    <Select
                        value={form.data.department_id}
                        onValueChange={(value) =>
                            form.setData('department_id', value)
                        }
                    >
                        <SelectTrigger
                            id="item-department"
                            aria-invalid={Boolean(form.errors.department_id)}
                            className="h-11 w-full rounded-lg border-fc-border text-[13px] text-fc-ink"
                        >
                            <SelectValue placeholder="Tanpa departemen" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL}>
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
                </FormField>
            </div>

            <FormField
                label="Umur Ekonomis"
                htmlFor="item-useful-life"
                error={form.errors.useful_life_years}
                hint="Dengan satuan tahun, mis. 4."
            >
                <Input
                    id="item-useful-life"
                    type="number"
                    min={0}
                    max={100}
                    inputMode="numeric"
                    value={form.data.useful_life_years}
                    onChange={(event) =>
                        form.setData('useful_life_years', event.target.value)
                    }
                    placeholder="Contoh: 4"
                    aria-describedby={
                        form.errors.useful_life_years
                            ? 'item-useful-life-error'
                            : undefined
                    }
                    aria-invalid={Boolean(form.errors.useful_life_years)}
                    className="h-11 w-28 rounded-lg border-fc-border font-mono text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/25"
                />
            </FormField>

            <FormField
                label="Deskripsi"
                htmlFor="item-description"
                error={form.errors.description}
            >
                <Input
                    id="item-description"
                    value={form.data.description}
                    onChange={(event) =>
                        form.setData('description', event.target.value)
                    }
                    placeholder="Keterangan singkat item"
                    aria-describedby={
                        form.errors.description
                            ? 'item-description-error'
                            : undefined
                    }
                    aria-invalid={Boolean(form.errors.description)}
                    className="h-11 rounded-lg border-fc-border text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/25"
                />
            </FormField>

            {form.hasErrors && (
                <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-[13px] leading-relaxed text-destructive"
                >
                    <CircleAlert
                        className="mt-0.5 size-4 shrink-0"
                        strokeWidth={2}
                    />
                    <p>
                        Masih ada field yang belum lengkap atau tidak valid.
                        Periksa kembali data yang diisi.
                    </p>
                </div>
            )}

            <div className="mt-1 flex gap-2">
                <Button
                    type="submit"
                    disabled={form.processing}
                    className="h-11 flex-1 rounded-lg bg-fc-primary text-[14px] font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                >
                    {form.processing ? (
                        <Spinner className="size-4" />
                    ) : (
                        <Check className="size-4" strokeWidth={2.25} />
                    )}
                    {form.processing
                        ? 'Menyimpan...'
                        : formMode === 'edit'
                          ? 'Simpan Perubahan'
                          : 'Tambahkan Item'}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={resetEditor}
                    disabled={form.processing}
                    className="h-11 rounded-lg border-fc-border text-[13px] font-semibold text-fc-ink hover:bg-fc-track"
                >
                    <RotateCcw className="size-4" strokeWidth={2} />
                    Reset
                </Button>
            </div>
        </>
    );

    return (
        <div className="relative flex min-h-[100dvh] flex-col bg-fc-canvas">
            <div className="mx-auto w-full max-w-[1400px] px-4 pt-5 pb-8 sm:px-6 lg:px-8 lg:pt-6">
                {isProcessing && (
                    <div className="absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
                        <div className="flex items-center gap-2 rounded-full bg-fc-ink px-4 py-2 text-[13px] font-semibold text-fc-canvas">
                            <Spinner className="size-4" />
                            Memproses...
                        </div>
                    </div>
                )}

                {/* Intro */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="hidden size-12 shrink-0 items-center justify-center rounded-[10px] border border-fc-border bg-fc-panel text-fc-primary shadow-fc sm:flex">
                            <Package
                                className="size-6"
                                strokeWidth={1.5}
                                aria-hidden="true"
                            />
                        </div>
                        <div className="min-w-0">
                            <h1 className="font-jakarta text-[22px] leading-7 font-bold tracking-[-0.6px] text-fc-ink sm:text-[24px] sm:leading-8">
                                Master Item
                            </h1>
                            <p className="mt-0.5 text-[13px] leading-[18px] text-fc-ink-muted sm:text-[14px]">
                                Kelola katalog item aset organisasi Anda.
                            </p>
                        </div>
                    </div>

                    <Button
                        size="default"
                        onClick={openCreate}
                        className="h-11 rounded-lg bg-fc-primary px-4 text-[14px] font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                    >
                        <Plus className="size-4" strokeWidth={2.25} />
                        Tambah Item
                    </Button>
                </div>

                {/* Summary strip */}
                <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
                    {summaryCards.map((card) => {
                        const Icon = card.icon;

                        return (
                            <article
                                key={card.key}
                                className={cn(
                                    'flex flex-col gap-2.5 rounded-[10px] border p-4 shadow-fc',
                                    card.tone.card,
                                )}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <span
                                        className={cn(
                                            'text-[13px] leading-[18px] font-semibold',
                                            card.tone.label,
                                        )}
                                    >
                                        {card.label}
                                    </span>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <button
                                                type="button"
                                                aria-label={`Info: ${card.label}`}
                                                className="-m-1 shrink-0 rounded-full p-1.5 text-fc-ink-muted transition-colors outline-none hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/50"
                                            >
                                                <Info
                                                    className="size-3.5"
                                                    strokeWidth={1.75}
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        </TooltipTrigger>
                                        <TooltipContent className="max-w-64 text-xs leading-relaxed">
                                            {card.tooltip}
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                                <div className="flex items-end justify-between gap-2">
                                    <div className="flex items-baseline gap-1.5">
                                        <span
                                            className={cn(
                                                'font-jakarta text-[26px] leading-none font-bold tabular-nums',
                                                card.tone.value,
                                            )}
                                        >
                                            {card.value}
                                        </span>
                                        <span
                                            className={cn(
                                                'text-[12px] font-semibold',
                                                card.tone.unit,
                                            )}
                                        >
                                            {card.unit}
                                        </span>
                                    </div>
                                    <div
                                        className={cn(
                                            'flex size-9 shrink-0 items-center justify-center rounded-lg',
                                            card.tone.tile,
                                        )}
                                    >
                                        <Icon
                                            className={cn(
                                                'size-[18px]',
                                                card.tone.icon,
                                            )}
                                            strokeWidth={1.75}
                                            aria-hidden="true"
                                        />
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>

                {/* Workspace */}
                <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
                    {/* Catalog */}
                    <section
                        aria-label="Daftar master item"
                        className="min-w-0 rounded-xl border border-fc-border bg-card p-4 shadow-fc sm:p-5"
                    >
                        <div className="flex items-center justify-between gap-2 border-b border-fc-border pb-3">
                            <h2 className="flex items-center gap-2 text-[14px] font-semibold text-fc-ink">
                                <Checkbox
                                    id="select-all-items"
                                    aria-label="Pilih semua item"
                                    checked={allSelected}
                                    onCheckedChange={toggleSelectAll}
                                    disabled={items.data.length === 0}
                                />
                                Daftar Item
                            </h2>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-fc-primary-tint px-3 py-1 text-[12px] font-semibold text-fc-indigo-ink tabular-nums">
                                <Package
                                    className="size-3.5"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                />
                                {numId(items.total)} Item
                            </span>
                        </div>

                        {/* Toolbar */}
                        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
                            <div className="group relative min-w-0 flex-1">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-fc-ink-muted transition-colors group-focus-within:text-fc-primary"
                                    aria-hidden="true"
                                />
                                <Input
                                    ref={searchInputRef}
                                    value={search}
                                    onChange={(event) =>
                                        handleSearchChange(event.target.value)
                                    }
                                    placeholder="Cari nama, kode, atau merek item..."
                                    aria-label="Cari item"
                                    className="h-11 rounded-[13px] border-fc-border bg-card pr-12 pl-10 text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/25"
                                />
                                {search ? (
                                    <button
                                        type="button"
                                        className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-fc-ink-muted transition-colors hover:bg-fc-track hover:text-fc-ink"
                                        onClick={clearFilters}
                                        aria-label="Bersihkan pencarian"
                                    >
                                        <X className="size-4" />
                                    </button>
                                ) : (
                                    <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 items-center rounded-md border border-fc-border bg-fc-track/50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fc-ink-muted sm:inline-flex">
                                        /
                                    </kbd>
                                )}
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <Select
                                    value={category}
                                    onValueChange={handleCategoryChange}
                                >
                                    <SelectTrigger
                                        aria-label="Filter kategori"
                                        className="h-11 w-full justify-start rounded-[13px] border-fc-border text-[13px] sm:w-52"
                                    >
                                        <FolderTree
                                            className="size-4 shrink-0 text-fc-ink-muted"
                                            aria-hidden="true"
                                        />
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
                                    <SelectTrigger
                                        aria-label="Filter departemen"
                                        className="h-11 w-full justify-start rounded-[13px] border-fc-border text-[13px] sm:w-52"
                                    >
                                        <Building2
                                            className="size-4 shrink-0 text-fc-ink-muted"
                                            aria-hidden="true"
                                        />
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
                                    <SelectTrigger
                                        aria-label="Urutkan item"
                                        className="h-11 w-full justify-start rounded-[13px] border-fc-border text-[13px] sm:w-44"
                                    >
                                        <ArrowUpDown
                                            className="size-4 shrink-0 text-fc-ink-muted"
                                            aria-hidden="true"
                                        />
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

                        {/* Empty state */}
                        {items.data.length === 0 ? (
                            <div className="mt-4 flex flex-col items-center justify-center gap-4 rounded-[10px] border border-dashed border-fc-border bg-fc-panel p-6 py-14 text-center">
                                <div className="flex size-14 items-center justify-center rounded-xl border border-fc-border bg-card text-fc-ink-muted">
                                    <Inbox
                                        className="size-7"
                                        strokeWidth={1.5}
                                        aria-hidden="true"
                                    />
                                </div>
                                <div>
                                    <p className="text-[15px] font-semibold text-fc-ink">
                                        {hasActiveFilters
                                            ? 'Tidak ada hasil pencarian'
                                            : 'Belum ada item'}
                                    </p>
                                    <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-fc-ink-muted">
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
                                        className="rounded-lg border-fc-border"
                                    >
                                        <X className="mr-1.5 size-4" />
                                        Hapus filter
                                    </Button>
                                ) : (
                                    <Button
                                        size="sm"
                                        onClick={openCreate}
                                        className="rounded-lg bg-fc-primary text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                                    >
                                        <Plus className="mr-1.5 size-4" />
                                        Tambah Item
                                    </Button>
                                )}
                            </div>
                        ) : (
                            <>
                                {/* Desktop table */}
                                <div className="hidden lg:block">
                                    <Table className="mt-2 min-w-[760px]">
                                        <TableHeader>
                                            <TableRow className="border-fc-border bg-fc-panel hover:bg-fc-panel">
                                                <TableHead className="h-11 w-12 px-4 text-[11px] font-semibold tracking-[0.08px] text-fc-ink-muted uppercase"></TableHead>
                                                <TableHead className="h-11 px-4 text-[11px] font-semibold tracking-[0.08px] text-fc-ink-muted uppercase">
                                                    Kode / Nama
                                                </TableHead>
                                                <TableHead className="h-11 px-4 text-[11px] font-semibold tracking-[0.08px] text-fc-ink-muted uppercase">
                                                    Klasifikasi
                                                </TableHead>
                                                <TableHead className="h-11 px-4 text-center text-[11px] font-semibold tracking-[0.08px] text-fc-ink-muted uppercase">
                                                    Umur
                                                </TableHead>
                                                <TableHead className="h-11 px-4 text-center text-[11px] font-semibold tracking-[0.08px] text-fc-ink-muted uppercase">
                                                    Populasi
                                                </TableHead>
                                                <TableHead className="h-11 pr-4 text-right text-[11px] font-semibold tracking-[0.08px] text-fc-ink-muted uppercase">
                                                    Aksi
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {items.data.map((item) => (
                                                <TableRow
                                                    key={item.id}
                                                    onClick={() =>
                                                        openEdit(item)
                                                    }
                                                    className="cursor-pointer border-fc-border/70 transition-colors hover:bg-fc-track/50"
                                                >
                                                    <TableCell className="px-4 py-3.5">
                                                        <span
                                                            className="inline-flex"
                                                            onClick={(event) =>
                                                                event.stopPropagation()
                                                            }
                                                        >
                                                            <Checkbox
                                                                aria-label={`Pilih ${item.name}`}
                                                                checked={selected.has(
                                                                    item.id,
                                                                )}
                                                                onCheckedChange={() =>
                                                                    toggleSelect(
                                                                        item.id,
                                                                    )
                                                                }
                                                                className="size-5"
                                                            />
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="px-4 py-3.5">
                                                        <p className="font-mono text-[11px] font-semibold tracking-wide text-fc-indigo-ink">
                                                            {item.code}
                                                        </p>
                                                        <p className="mt-0.5 max-w-[280px] truncate text-[13px] font-semibold text-fc-ink">
                                                            {item.name}
                                                        </p>
                                                        {item.brand && (
                                                            <p className="mt-0.5 max-w-[280px] truncate text-[11px] text-fc-ink-muted">
                                                                {item.brand}
                                                            </p>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="px-4 py-3.5 align-middle">
                                                        {item.category ? (
                                                            <span className="inline-flex max-w-[200px] items-center gap-1 truncate rounded-md bg-fc-violet-tint px-2 py-1 text-[12px] font-semibold text-fc-violet">
                                                                <Tags
                                                                    className="size-3 shrink-0"
                                                                    strokeWidth={
                                                                        2.25
                                                                    }
                                                                    aria-hidden="true"
                                                                />
                                                                <span className="truncate">
                                                                    {
                                                                        item
                                                                            .category
                                                                            .name
                                                                    }
                                                                </span>
                                                            </span>
                                                        ) : (
                                                            <span className="text-[12px] text-fc-ink-muted">
                                                                Tanpa kategori
                                                            </span>
                                                        )}
                                                        {item.department && (
                                                            <p className="mt-1 flex items-center gap-1 text-[11px] text-fc-ink-muted">
                                                                <Building2
                                                                    className="size-3 shrink-0"
                                                                    aria-hidden="true"
                                                                />
                                                                <span className="truncate">
                                                                    {
                                                                        item
                                                                            .department
                                                                            .nama_department
                                                                    }
                                                                </span>
                                                            </p>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="px-4 py-3.5 text-center align-middle">
                                                        <span className="font-mono text-[12px] font-medium text-fc-ink tabular-nums">
                                                            {item.useful_life_years !==
                                                            null
                                                                ? `${item.useful_life_years} Thn`
                                                                : '—'}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="px-4 py-3.5 text-center align-middle">
                                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-fc-sky-tint px-2.5 py-0.5 font-mono text-[11px] font-semibold text-fc-sky-ink tabular-nums">
                                                            <Boxes
                                                                className="size-3"
                                                                strokeWidth={2}
                                                                aria-hidden="true"
                                                            />
                                                            {numId(
                                                                item.assets_count,
                                                            )}{' '}
                                                            Unit
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="py-3.5 pr-4 text-right align-middle">
                                                        <div
                                                            className="inline-flex items-center gap-0.5"
                                                            onClick={(event) =>
                                                                event.stopPropagation()
                                                            }
                                                        >
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-8 rounded-lg text-fc-ink-muted transition-colors hover:bg-fc-primary-tint hover:text-fc-primary"
                                                                onClick={() =>
                                                                    openEdit(
                                                                        item,
                                                                    )
                                                                }
                                                                aria-label={`Ubah ${item.name}`}
                                                            >
                                                                <Pencil className="size-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-8 rounded-lg text-fc-ink-muted transition-colors hover:bg-destructive/10 hover:text-destructive"
                                                                onClick={() =>
                                                                    setDeleting(
                                                                        item,
                                                                    )
                                                                }
                                                                aria-label={`Hapus ${item.name}`}
                                                            >
                                                                <Trash2 className="size-4" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>

                                {/* Mobile cards */}
                                <div className="mt-4 flex flex-col gap-3 lg:hidden">
                                    {items.data.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex flex-col gap-3 rounded-[10px] border border-fc-border bg-fc-panel p-4"
                                        >
                                            <div className="flex items-start gap-3">
                                                <Checkbox
                                                    aria-label={`Pilih ${item.name}`}
                                                    checked={selected.has(
                                                        item.id,
                                                    )}
                                                    onCheckedChange={() =>
                                                        toggleSelect(item.id)
                                                    }
                                                    className="mt-1 size-5 shrink-0"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-fc-indigo-ink tabular-nums">
                                                        {item.code}
                                                        {item.useful_life_years !==
                                                            null && (
                                                            <>
                                                                <span className="text-fc-ink-muted">
                                                                    ·
                                                                </span>
                                                                {
                                                                    item.useful_life_years
                                                                }{' '}
                                                                Tahun
                                                            </>
                                                        )}
                                                    </p>
                                                    <h3 className="mt-0.5 font-jakarta text-[15px] leading-5 font-semibold text-fc-ink">
                                                        {item.name}
                                                    </h3>
                                                    {item.brand && (
                                                        <p className="mt-0.5 truncate text-[12px] text-fc-ink-muted">
                                                            {item.brand}
                                                        </p>
                                                    )}
                                                </div>
                                                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-fc-sky-tint px-2.5 py-1 font-mono text-[11px] font-semibold text-fc-sky-ink tabular-nums">
                                                    <Boxes
                                                        className="size-3"
                                                        strokeWidth={2}
                                                        aria-hidden="true"
                                                    />
                                                    {numId(item.assets_count)}{' '}
                                                    Unit
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1.5 border-t border-fc-border pt-3">
                                                {item.category && (
                                                    <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-fc-violet-tint px-2 py-1 text-[12px] font-semibold text-fc-violet">
                                                        <Tags
                                                            className="size-3 shrink-0"
                                                            strokeWidth={2.25}
                                                            aria-hidden="true"
                                                        />
                                                        <span className="truncate">
                                                            {item.category.name}
                                                        </span>
                                                    </span>
                                                )}
                                                {item.department && (
                                                    <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-fc-track px-2 py-1 text-[12px] font-medium text-fc-ink-muted">
                                                        <Building2
                                                            className="size-3 shrink-0"
                                                            aria-hidden="true"
                                                        />
                                                        <span className="truncate">
                                                            {
                                                                item.department
                                                                    .nama_department
                                                            }
                                                        </span>
                                                    </span>
                                                )}
                                                <div className="ml-auto flex shrink-0 items-center gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-9 gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-fc-ink hover:bg-fc-primary-tint hover:text-fc-primary"
                                                        onClick={() =>
                                                            openEdit(item)
                                                        }
                                                    >
                                                        <Pencil className="size-3.5" />
                                                        Ubah
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-9 gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                        onClick={() =>
                                                            setDeleting(item)
                                                        }
                                                        aria-label={`Hapus ${item.name}`}
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                        Hapus
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}

                        {/* Pagination */}
                        {items.last_page > 1 && (
                            <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-fc-border pt-4 sm:flex-row">
                                <p className="text-[12px] text-fc-ink-muted tabular-nums">
                                    Menampilkan {items.from}–{items.to} dari{' '}
                                    {numId(items.total)}
                                </p>
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-9 rounded-lg border-fc-border"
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
                                                link.active
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            size="icon"
                                            className={cn(
                                                'h-9 w-9 rounded-lg text-[13px]',
                                                link.active
                                                    ? 'bg-fc-primary text-white hover:bg-fc-primary-hover dark:text-fc-canvas'
                                                    : 'border-fc-border',
                                            )}
                                            disabled={!link.url}
                                            onClick={() => goToPage(link.url)}
                                            aria-label={`Halaman ${link.label}`}
                                        >
                                            {link.label}
                                        </Button>
                                    ))}
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-9 rounded-lg border-fc-border"
                                        disabled={
                                            !items.links[items.links.length - 1]
                                                ?.url
                                        }
                                        onClick={() =>
                                            goToPage(
                                                items.links[
                                                    items.links.length - 1
                                                ]?.url,
                                            )
                                        }
                                    >
                                        Selanjutnya
                                    </Button>
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Editor panel (desktop) */}
                    <aside
                        aria-label="Panel detail dan ubah item"
                        className="sticky top-6 hidden max-h-[calc(100dvh-3rem)] flex-col overflow-hidden rounded-xl border border-fc-border bg-card shadow-fc lg:flex"
                    >
                        <div className="flex items-center gap-3 border-b border-fc-border px-5 py-4">
                            <span
                                className={cn(
                                    'flex size-10 shrink-0 items-center justify-center rounded-[10px]',
                                    formMode === 'edit'
                                        ? 'bg-fc-violet-tint text-fc-violet'
                                        : 'bg-fc-primary-tint text-fc-primary',
                                )}
                            >
                                {formMode === 'edit' ? (
                                    <Pencil
                                        className="size-5"
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Plus
                                        className="size-5"
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                    />
                                )}
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-jakarta text-[15px] font-bold text-fc-ink">
                                    {editorTitle}
                                </p>
                                <p className="mt-0.5 truncate text-[12px] text-fc-ink-muted">
                                    {editorDescription}
                                </p>
                            </div>
                        </div>
                        <form
                            onSubmit={handleSubmit}
                            className="flex flex-col gap-3.5 overflow-y-auto p-5"
                        >
                            {renderFormFields()}
                        </form>
                    </aside>
                </div>
            </div>

            {/* Bulk selection bar */}
            {selected.size > 0 && (
                <div className="sticky bottom-4 z-20 mx-auto mt-5 w-full max-w-[1400px] px-4 pb-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between gap-3 rounded-[10px] border border-fc-primary/25 bg-card px-4 py-3 shadow-overlay">
                        <p className="flex min-w-0 items-center gap-2 text-[14px] font-semibold text-fc-ink">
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
                                className="h-9 rounded-lg text-[13px] font-semibold"
                                onClick={() => setSelected(new Set())}
                            >
                                Batal
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                className="h-9 gap-2 rounded-lg bg-fc-primary px-3 text-[13px] font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                                onClick={() => setAssignOpen(true)}
                            >
                                <FolderTree className="size-4" />
                                Assign Kategori
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Mobile create/edit dialog */}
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
                        <DialogTitle className="flex flex-wrap items-center gap-3">
                            <span
                                className={cn(
                                    'flex size-11 shrink-0 items-center justify-center rounded-[10px]',
                                    formMode === 'edit'
                                        ? 'bg-fc-violet-tint text-fc-violet'
                                        : 'bg-fc-primary-tint text-fc-primary',
                                )}
                            >
                                {formMode === 'edit' ? (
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
                            {formMode === 'edit' ? 'Ubah Item' : 'Tambah Item'}
                        </DialogTitle>
                        <DialogDescription>
                            {formMode === 'edit' && editingItem
                                ? `Perbarui informasi item "${editingItem.name}".`
                                : 'Isi data di bawah untuk membuat master item baru.'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="grid gap-4">
                        {renderFormFields()}
                    </form>
                </DialogContent>
            </Dialog>

            {/* Bulk assign dialog */}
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
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-fc-primary-tint text-fc-primary">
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
                                className="h-11 w-full rounded-lg border-fc-border text-[13px]"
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
                        <p className="text-[11px] leading-relaxed text-fc-ink-muted">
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
                            className="gap-2 bg-fc-primary text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                        >
                            {assigning ? (
                                <Spinner className="size-4" />
                            ) : (
                                <Check className="size-4" strokeWidth={2.25} />
                            )}
                            {assigning ? 'Menyimpan...' : 'Terapkan Kategori'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete confirm dialog */}
            <Dialog
                open={deleting !== null}
                onOpenChange={(open) => !open && setDeleting(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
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
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-fc-border bg-fc-panel text-fc-ink-muted">
                                <Package
                                    className="size-5"
                                    strokeWidth={1.75}
                                />
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-[14px] font-semibold text-fc-ink">
                                    {deleting.name}
                                </p>
                                <p className="mt-0.5 font-mono text-[12px] text-fc-ink-muted">
                                    {deleting.code}
                                </p>
                            </div>
                        </div>
                    )}
                    <DialogFooter className="gap-2 sm:justify-center">
                        <Button
                            type="button"
                            variant="outline"
                            className="border-fc-border sm:min-w-24"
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
