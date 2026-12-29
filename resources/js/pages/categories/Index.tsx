import { router, useForm, usePage } from '@inertiajs/react';
import { Package, Plus, Sparkles, Tags } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { usePageHeader } from '@/components/page-header-context';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useCan } from '@/hooks/use-can';
import { useIsProcessing } from '@/hooks/use-is-processing';
import { cn } from '@/lib/utils';
import { buildGroupTones } from '@/pages/items/components/item-tokens';
import {
    destroy as destroyRoute,
    destroyBulk,
    generate as generateRoute,
    index as indexRoute,
    store,
    update,
} from '@/routes/tenant/categories';
import { index as itemsIndexRoute } from '@/routes/tenant/items';

import { CategoryBulkDeleteDialog, CategoryDeleteDialog, CategoryFormDialog, CategoryGenerateDialog } from './components/category-dialogs';
import { CategoryDesktopFilterBar, CategoryLevelPills, CategoryMobileFilterPanel } from './components/category-filters';
import { CategoryMobileCards } from './components/category-mobile-cards';
import {
    CategoryDesktopPagination,
    CategoryMobilePagination,
    categoryRangeLabel,
} from './components/category-pagination';
import { CategorySummaryCards } from './components/category-summary-cards';
import { CategoryTable } from './components/category-table';
import { CATALOG_PARTIAL_PROPS } from './components/category-tokens';
import type {
    CatalogStats,
    CategoryFormData,
    CategoryRecord,
    ClassificationLevel,
    GenerateSummary,
    GroupOption,
    ClassificationOption,
    LevelCounts,
    PageProps,
} from './components/types';

const EMPTY_FORM: CategoryFormData = {
    name: '',
    classification_type: '',
    classification_id: '',
};

const OVERLAY_TRANSITION = 'pointer-events-none opacity-60 transition-opacity duration-200';

export default function CategoriesIndex() {
    const page = usePage().props as unknown as PageProps & {
        flash?: { success?: string; generate_summary?: GenerateSummary };
    };
    const { categories, stats, level_counts, groups, optionCategories, optionClusters, optionSubClusters, filters, tenant } = page;
    const tenantCode = (tenant?.code ?? '') as string | number;
    const { can } = useCan();
    const canCreate = can('asset.category.create');
    const canEdit = can('asset.category.edit');
    const canDelete = can('asset.category.delete');

    const [search, setSearch] = useState(filters.search ?? '');
    const [sort, setSort] = useState(filters.sort ?? '');
    const [level, setLevel] = useState(filters.level ?? '');
    const [group, setGroup] = useState(filters.group ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [perPage, setPerPage] = useState(filters.per_page ?? 8);
    const [prevFilters, setPrevFilters] = useState(filters);
    const [prevPage, setPrevPage] = useState(categories.current_page);

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<CategoryRecord | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<CategoryRecord | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
    const [isBulkDeleting, setIsBulkDeleting] = useState(false);
    const [generateOpen, setGenerateOpen] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [selected, setSelected] = useState<Set<string>>(new Set());

    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const isProcessing = useIsProcessing();

    const form = useForm<CategoryFormData>(EMPTY_FORM);

    if (
        filters.search !== prevFilters.search ||
        filters.sort !== prevFilters.sort ||
        filters.level !== prevFilters.level ||
        filters.group !== prevFilters.group ||
        filters.status !== prevFilters.status ||
        filters.per_page !== prevFilters.per_page
    ) {
        setPrevFilters(filters);
        setSearch(filters.search ?? '');
        setSort(filters.sort ?? '');
        setLevel(filters.level ?? '');
        setGroup(filters.group ?? '');
        setStatus(filters.status ?? '');
        setPerPage(filters.per_page ?? 8);
        // Seleksi bulk hanya untuk baris yang tampil: bersihkan saat
        // filter berubah (temuan audit).
        setSelected(new Set());
    }

    if (categories.current_page !== prevPage) {
        setPrevPage(categories.current_page);
        setSelected(new Set());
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

    const reload = useCallback(
        (overrides: Record<string, string> = {}) => {
            if (searchTimer.current) {
                clearTimeout(searchTimer.current);
                searchTimer.current = null;
            }

            const params: Record<string, string> = {};

            if (search.trim()) {
params.search = search.trim();
}

            if (sort) {
params.sort = sort;
}

            if (level) {
params.level = level;
}

            if (group) {
params.group = group;
}

            if (status) {
params.status = status;
}

            if (perPage !== 8) {
params.per_page = String(perPage);
}

            for (const [key, value] of Object.entries(overrides)) {
                if (value === '') {
                    delete params[key];
                } else {
                    params[key] = value;
                }
            }

            router.get(indexRoute({ tenant: tenantCode }).url, params, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: [...CATALOG_PARTIAL_PROPS],
            });
        },
        [tenantCode, search, sort, level, group, status, perPage],
    );

    const handleSearchChange = (value: string) => {
        setSearch(value);

        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
        }

        searchTimer.current = setTimeout(() => {
            searchTimer.current = null;
            reload({ search: value.trim() });
        }, 350);
    };

    const clearSearch = () => {
        setSearch('');
        reload({ search: '' });
    };

    const handleSortChange = (value: string) => {
        setSort(value);
        reload({ sort: value });
    };

    const handleLevelChange = (value: string) => {
        setLevel(value);
        reload({ level: value });
    };

    const handleGroupChange = (value: string) => {
        setGroup(value);
        reload({ group: value });
    };

    const handleStatusChange = (value: string) => {
        setStatus(value);
        reload({ status: value });
    };

    const handlePerPageChange = (value: number) => {
        setPerPage(value);
        reload({ per_page: String(value) });
    };

    const handlePageChange = (pageNumber: number) => {
        reload({ page: String(pageNumber) });
    };

    const hasActiveFilters =
        search.trim() !== '' || level !== '' || group !== '' || status !== '' || sort !== '';

    const resetFilters = () => {
        setSearch('');
        setSort('');
        setLevel('');
        setGroup('');
        setStatus('');
        reload({ search: '', sort: '', level: '', group: '', status: '' });
        searchInputRef.current?.focus();
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        setFormOpen(true);
    };

    const openEdit = (category: CategoryRecord) => {
        setEditing(category);
        form.clearErrors();
        form.setData({
            name: category.name,
            classification_type: category.classification_type ?? '',
            classification_id: category.classification_id ?? '',
        });
        setFormOpen(true);
    };

    const closeForm = () => {
        if (form.processing) {
            return;
        }

        setFormOpen(false);
        setEditing(null);
        form.reset();
    };

    const handleFormNameChange = (value: string) => form.setData('name', value);

    const handleClassificationChange = (levelValue: ClassificationLevel, id: string) => {
        form.setData('classification_type', levelValue);
        form.setData('classification_id', id);
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!form.data.classification_type || !form.data.classification_id) {
            toast.error('Pilih golongan dari klasifikasi terlebih dahulu.');

            return;
        }

        const options = {
            only: [...CATALOG_PARTIAL_PROPS],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                setEditing(null);
                form.reset();
                setSelected(new Set());
                toast.success(editing ? 'Kategori berhasil diperbarui.' : 'Kategori berhasil ditambahkan.');
            },
            onError: () => {
                toast.error('Periksa kembali data yang diisi.');
            },
        };

        if (editing) {
            form.patch(update({ tenant: tenantCode, category: editing.id }).url, options);
        } else {
            form.post(store({ tenant: tenantCode }).url, options);
        }
    };

    const handleDelete = () => {
        if (!deleteTarget || isDeleting) {
            return;
        }

        const target = deleteTarget;
        setIsDeleting(true);

        router.delete(destroyRoute({ tenant: tenantCode, category: target.id }).url, {
            only: [...CATALOG_PARTIAL_PROPS],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setIsDeleting(false);
                setDeleteTarget(null);
                setSelected((prev) => {
                    if (!prev.has(target.id)) {
                        return prev;
                    }

                    const next = new Set(prev);
                    next.delete(target.id);

                    return next;
                });
                toast.success('Kategori berhasil dihapus.');
            },
            onError: () => {
                setIsDeleting(false);
                toast.error('Gagal menghapus kategori.');
            },
        });
    };

    const pageIds = categories.data.map((category) => category.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));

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

    const selectedCategories = categories.data.filter((category) => selected.has(category.id));
    const affectedItems = selectedCategories.reduce((sum, category) => sum + category.item_count, 0);

    const handleBulkDelete = () => {
        if (selected.size === 0 || isBulkDeleting) {
            return;
        }

        setIsBulkDeleting(true);
        router.delete(destroyBulk({ tenant: tenantCode }).url, {
            data: { ids: Array.from(selected) },
            only: [...CATALOG_PARTIAL_PROPS],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setIsBulkDeleting(false);
                setBulkDeleteOpen(false);
                setSelected(new Set());
                toast.success('Kategori terpilih berhasil dihapus.');
            },
            onError: () => {
                setIsBulkDeleting(false);
                toast.error('Gagal menghapus kategori.');
            },
        });
    };

    const handleGenerate = () => {
        if (!tenant || generating) {
            if (!tenant) {
                toast.error('Tenant tidak ditemukan.');
            }

            return;
        }

        setGenerating(true);
        router.post(
            generateRoute({ tenant: tenant.code }).url,
            {},
            {
                only: [...CATALOG_PARTIAL_PROPS],
                preserveState: true,
                preserveScroll: true,
                onSuccess: (visitPage) => {
                    setGenerating(false);
                    setGenerateOpen(false);
                    setSelected(new Set());
                    // Flash Inertia berada top-level page object (bukan di props).
                    const flash = (visitPage as {
                        flash?: { success?: string; generate_summary?: GenerateSummary };
                    } | undefined)?.flash;
                    const summary = flash?.generate_summary;

                    if (summary && summary.created === 0) {
                        toast.info(flash?.success ?? 'Tidak ada kategori baru yang dibuat.');

                        return;
                    }

                    toast.success(flash?.success ?? 'Kategori dari klasifikasi berhasil dibuat.');
                },
                onError: () => {
                    setGenerating(false);
                    toast.error('Gagal membuat kategori dari klasifikasi.');
                },
            },
        );
    };

    const itemsUrlFor = useCallback(
        (category: CategoryRecord) => `${itemsIndexRoute({ tenant: tenantCode }).url}?category=${category.id}`,
        [tenantCode],
    );

    const groupTones = useMemo(
        () => buildGroupTones(groups.map((item: GroupOption) => ({ ...item, item_count: 0 }))),
        [groups],
    );

    const headerMeta = useMemo(
        () => ({
            title: 'Master Kategori',
            subtitle: 'Kelola kategori item berdasarkan struktur klasifikasi aset.',
            action: canCreate
                ? {
                    label: 'Tambah Kategori',
                    icon: <Plus className="size-4" aria-hidden="true" />,
                    onClick: openCreate,
                }
                : null,
        }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [canCreate],
    );
    usePageHeader(headerMeta);

    const emptyTitle = categories.total === 0 && !hasActiveFilters ? 'Belum ada kategori' : 'Tidak ada kategori yang cocok';
    const emptyDescription =
        categories.total === 0 && !hasActiveFilters
            ? 'Buat kategori pertama atau gunakan aksi "Buat dari Klasifikasi".'
            : 'Ubah kata kunci atau reset filter untuk melihat hasil lainnya.';

    const renderEmpty = (compact: boolean) => (
        <div
            role="status"
            aria-live="polite"
            className={cn(
                'flex flex-col items-center justify-center gap-3 rounded-lg border border-fc-border-soft bg-card px-6 text-center shadow-fc',
                compact ? 'py-10' : 'py-14',
            )}
        >
            <span className="flex size-12 items-center justify-center rounded-lg bg-fc-primary-tint text-fc-indigo-ink">
                <Tags className="size-6" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="max-w-md">
                <p className="font-jakarta text-[15px] leading-5 font-semibold tracking-[-0.2px] text-fc-ink">
                    {emptyTitle}
                </p>
                <p className="mt-1 text-[12px] leading-4 text-fc-ink-muted">{emptyDescription}</p>
            </div>
            {categories.total === 0 && !hasActiveFilters ? (
                canCreate ? (
                    <Button
                        type="button"
                        onClick={openCreate}
                        className="min-h-11 rounded-lg bg-fc-primary font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                    >
                        Tambah Kategori
                    </Button>
                ) : null
            ) : (
                <Button type="button" variant="outline" onClick={resetFilters} className="min-h-11 rounded-lg font-semibold">
                    Reset Filter
                </Button>
            )}
        </div>
    );

    const rangeText = categoryRangeLabel(categories.from, categories.to, categories.total);
    const generateButton = (
        <button
            type="button"
            onClick={() => setGenerateOpen(true)}
            className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-fc-border bg-fc-panel px-3 text-[13px] font-semibold text-fc-ink transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-2 focus-visible:ring-fc-primary/40"
        >
            <Sparkles className="size-4" aria-hidden="true" />
            Buat dari Klasifikasi
        </button>
    );

    return (
        <div className="relative flex min-h-[100dvh] flex-col bg-fc-canvas text-fc-ink">
            {isProcessing ? (
                <div
                    role="status"
                    aria-live="polite"
                    className="fixed top-20 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-lg border border-fc-border bg-card px-4 py-2 text-[13px] font-semibold text-fc-ink shadow-overlay md:top-24"
                >
                    <Spinner className="size-4" />
                    Memuat data...
                </div>
            ) : null}

            <div
                className={cn(
                    'mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-4 md:p-6 lg:gap-6',
                    isProcessing && OVERLAY_TRANSITION,
                )}
            >
                {/* Judul halaman mobile/tablet (frame 28590); lg+ judul sudah tampil header sticky desktop. */}
                <div className="flex items-start justify-between gap-4 lg:hidden">
                    <div className="min-w-0">
                        <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink">
                            Master Kategori
                        </h1>
                        <p className="mt-1 text-[12px] leading-4 font-medium tracking-[0.1px] text-fc-ink-muted">
                            Katalog kategori klasifikasi aset
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        {canCreate ? (
                            <button
                                type="button"
                                onClick={() => setGenerateOpen(true)}
                                aria-label="Buat dari Klasifikasi"
                                title="Buat dari Klasifikasi"
                                className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-fc-border bg-fc-panel text-fc-ink transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-2 focus-visible:ring-fc-primary/45"
                            >
                                <Sparkles className="size-4" strokeWidth={2} aria-hidden="true" />
                            </button>
                        ) : null}
                        {canCreate ? (
                            <button
                                type="button"
                                onClick={openCreate}
                                className="inline-flex h-11 min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-fc-primary px-3 text-[13px] leading-[18px] font-semibold text-white transition-colors duration-150 outline-none hover:bg-fc-primary-hover focus-visible:ring-2 focus-visible:ring-fc-primary/45 dark:text-fc-canvas"
                            >
                                <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
                                Tambah
                            </button>
                        ) : null}
                    </div>
                </div>

                {/* Desktop (frame 28080) */}
                <div className="hidden flex-col gap-6 lg:flex">
                    <CategorySummaryCards stats={stats as CatalogStats} />

                    <section
                        aria-labelledby="catalog-heading"
                        className="flex flex-col gap-4 rounded-[10px] border border-fc-border bg-fc-panel p-6"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2">
                                <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-fc-teal-tint text-fc-teal-ink">
                                    <Package className="size-5" strokeWidth={1.9} />
                                </span>
                                <div className="min-w-0">
                                    <h2
                                        id="catalog-heading"
                                        className="font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.3px] text-fc-ink"
                                    >
                                        Katalog Kategori Item
                                    </h2>
                                    <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted">
                                        Kelola kategori master yang terhubung ke struktur klasifikasi aset
                                    </p>
                                </div>
                            </div>
                            {canCreate ? generateButton : null}
                        </div>

                        <CategoryLevelPills counts={level_counts as LevelCounts} value={level} onChange={handleLevelChange} />

                        <CategoryDesktopFilterBar
                            search={search}
                            onSearchChange={handleSearchChange}
                            onClearSearch={clearSearch}
                            group={group}
                            onGroupChange={handleGroupChange}
                            groups={groups}
                            status={status}
                            onStatusChange={handleStatusChange}
                            sort={sort}
                            onSortChange={handleSortChange}
                            hasActiveFilters={hasActiveFilters}
                            onReset={resetFilters}
                            searchInputRef={searchInputRef}
                        />

                        <div aria-busy={isProcessing}>
                            {categories.data.length === 0 ? (
                                renderEmpty(false)
                            ) : (
                                <CategoryTable
                                    categories={categories.data}
                                    groupTones={groupTones}
                                    selected={selected}
                                    allSelected={allSelected}
                                    itemsUrlFor={itemsUrlFor}
                                    onToggleSelect={toggleSelect}
                                    onToggleSelectAll={toggleSelectAll}
                                    onEdit={openEdit}
                                    onDelete={setDeleteTarget}
                                    canEdit={canEdit}
                                    canDelete={canDelete}
                                />
                            )}
                        </div>

                        {categories.data.length > 0 ? (
                            <CategoryDesktopPagination
                                from={categories.from}
                                to={categories.to}
                                total={categories.total}
                                currentPage={categories.current_page}
                                lastPage={categories.last_page}
                                onPageChange={handlePageChange}
                            />
                        ) : null}
                    </section>
                </div>

                {/* Mobile / tablet (frame 28590) */}
                <div className="flex flex-col gap-4 lg:hidden">
                    <CategorySummaryCards stats={stats as CatalogStats} compact />

                    <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="font-jakarta text-[14px] leading-5 font-semibold tracking-[-0.2px] text-fc-ink">
                                Katalog Kategori Item
                            </h2>
                            <span className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted tabular-nums">
                                {rangeText}
                            </span>
                        </div>
                        <CategoryLevelPills counts={level_counts as LevelCounts} value={level} onChange={handleLevelChange} />
                        <CategoryMobileFilterPanel
                            search={search}
                            onSearchChange={handleSearchChange}
                            onClearSearch={clearSearch}
                            group={group}
                            onGroupChange={handleGroupChange}
                            groups={groups}
                            status={status}
                            onStatusChange={handleStatusChange}
                            sort={sort}
                            onSortChange={handleSortChange}
                            perPage={perPage}
                            onPerPageChange={handlePerPageChange}
                            hasActiveFilters={hasActiveFilters}
                            onReset={resetFilters}
                            rangeText={rangeText}
                            searchInputRef={searchInputRef}
                        />
                    </div>

                    <div aria-busy={isProcessing} className="flex flex-col gap-3">
                        {categories.data.length === 0 ? (
                            renderEmpty(true)
                        ) : (
                            <>
                                <CategoryMobileCards
                                    categories={categories.data}
                                    groupTones={groupTones}
                                    selected={selected}
                                    itemsUrlFor={itemsUrlFor}
                                    onToggleSelect={toggleSelect}
                                    onEdit={openEdit}
                                    onDelete={setDeleteTarget}
                                    canEdit={canEdit}
                                    canDelete={canDelete}
                                />
                                <CategoryMobilePagination
                                    currentPage={categories.current_page}
                                    lastPage={categories.last_page}
                                    onPageChange={handlePageChange}
                                />
                            </>
                        )}
                    </div>
                </div>

                {canDelete && selected.size > 0 ? (
                    <div className="sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-fc-border bg-card px-4 py-3 shadow-fc md:bottom-4">
                        <p className="flex min-w-0 items-center gap-2 text-[13px] leading-[18px] font-semibold text-fc-ink">
                            <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-fc-primary-tint px-1.5 text-[11px] font-semibold text-fc-indigo-ink tabular-nums">
                                {selected.size}
                            </span>
                            <span className="truncate">
                                kategori dipilih
                                {affectedItems > 0 ? ` · ${affectedItems} item terdampak` : ''}
                            </span>
                        </p>
                        <div className="flex shrink-0 items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setSelected(new Set())}
                                className="min-h-11 rounded-lg border-fc-border font-semibold sm:min-h-9"
                            >
                                Batal
                            </Button>
                            <Button
                                type="button"
                                onClick={() => setBulkDeleteOpen(true)}
                                className="min-h-11 rounded-lg bg-destructive font-semibold text-white hover:bg-destructive/90 sm:min-h-9 dark:text-fc-canvas"
                            >
                                Hapus Terpilih
                            </Button>
                        </div>
                    </div>
                ) : null}
            </div>

            <CategoryFormDialog
                open={formOpen}
                editing={editing}
                values={form.data}
                errors={form.errors}
                processing={form.processing}
                groups={groups}
                optionCategories={optionCategories as ClassificationOption[]}
                optionClusters={optionClusters as ClassificationOption[]}
                optionSubClusters={optionSubClusters as ClassificationOption[]}
                onNameChange={handleFormNameChange}
                onClassificationChange={handleClassificationChange}
                onSubmit={handleSubmit}
                onClose={closeForm}
            />
            <CategoryDeleteDialog
                category={deleteTarget}
                deleting={isDeleting}
                onConfirm={handleDelete}
                onClose={() => {
                    if (isDeleting) {
                        return;
                    }

                    setDeleteTarget(null);
                }}
            />
            <CategoryBulkDeleteDialog
                open={bulkDeleteOpen}
                count={selected.size}
                affectedItems={affectedItems}
                deleting={isBulkDeleting}
                onConfirm={handleBulkDelete}
                onClose={() => {
                    if (isBulkDeleting) {
                        return;
                    }

                    setBulkDeleteOpen(false);
                }}
            />
            <CategoryGenerateDialog
                open={generateOpen}
                generating={generating}
                categoryCount={stats?.total_categories ?? 0}
                onConfirm={handleGenerate}
                onClose={() => {
                    if (generating) {
                        return;
                    }

                    setGenerateOpen(false);
                }}
            />
        </div>
    );
}

CategoriesIndex.layout = (props: { tenant?: { code: string | number } | null }) => ({
    breadcrumbs: [
        {
            title: 'Kategori',
            href: indexRoute({ tenant: props.tenant?.code ?? '' }).url,
        },
    ],
});
