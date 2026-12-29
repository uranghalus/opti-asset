import { router, useForm, usePage } from '@inertiajs/react';
import { Inbox, Package, Plus, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { usePageHeader } from '@/components/page-header-context';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useCan } from '@/hooks/use-can';
import { useIsProcessing } from '@/hooks/use-is-processing';
import { cn } from '@/lib/utils';
import {
    batchCategory,
    destroy,
    index as indexRoute,
    store,
    update,
} from '@/routes/tenant/items';

import {
    ItemAssignCategoryDialog,
    ItemDeleteDialog,
    ItemFormDialog,
} from './components/item-dialogs';
import {
    ItemDesktopFilterBar,
    ItemGroupPills,
    ItemMobileFilterPanel,
} from './components/item-filters';
import { ItemMobileCards } from './components/item-mobile-cards';
import {
    ItemDesktopPagination,
    ItemMobilePagination,
} from './components/item-pagination';
import { ItemSummaryCards } from './components/item-summary-cards';
import { ItemTable } from './components/item-table';
import { buildGroupTones } from './components/item-tokens';
import type { ItemFormData, PageProps } from './components/types';

const EMPTY_FORM: ItemFormData = {
    code: '',
    name: '',
    brand: '',
    model: '',
    useful_life_years: '',
    category_id: '',
    department_id: '',
    description: '',
};

const PARTIAL_PROPS = [
    'items',
    'stats',
    'groups',
    'groups_total',
    'categories',
    'departments',
    'filters',
];

const OVERLAY_TRANSITION =
    'pointer-events-none opacity-60 transition-opacity duration-200';

export default function ItemsIndex() {
    const page = usePage().props as unknown as PageProps;
    const { items, stats, groups, groups_total, categories, departments, filters } =
        page;
    const tenantCode = page.tenant?.code as string | number;

    const { can } = useCan();
    const canCreate = can('asset.item.create');
    const canEdit = can('asset.item.edit');
    const canDelete = can('asset.item.delete');

    const [search, setSearch] = useState(filters.search);
    const [sort, setSort] = useState(filters.sort);
    const [category, setCategory] = useState(filters.category);
    const [department, setDepartment] = useState(filters.department);
    const [group, setGroup] = useState(filters.group);
    const [umur, setUmur] = useState(filters.umur);
    const [status, setStatus] = useState(filters.status);
    const [perPage, setPerPage] = useState(filters.per_page);
    const [prevFilters, setPrevFilters] = useState(filters);

    const [moreOpenDesktop, setMoreOpenDesktop] = useState(false);
    const [moreOpenMobile, setMoreOpenMobile] = useState(false);

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<PageProps['items']['data'][number] | null>(
        null,
    );
    const [deleteTarget, setDeleteTarget] = useState<
        PageProps['items']['data'][number] | null
    >(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [assignOpen, setAssignOpen] = useState(false);
    const [assignCategory, setAssignCategory] = useState('');
    const [assigning, setAssigning] = useState(false);

    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const isProcessing = useIsProcessing();

    const form = useForm<ItemFormData>(EMPTY_FORM);
    const formRef = useRef(form);

    useEffect(() => {
        formRef.current = form;
    });

    if (
        filters.search !== prevFilters.search ||
        filters.sort !== prevFilters.sort ||
        filters.category !== prevFilters.category ||
        filters.department !== prevFilters.department ||
        filters.group !== prevFilters.group ||
        filters.umur !== prevFilters.umur ||
        filters.status !== prevFilters.status ||
        filters.per_page !== prevFilters.per_page
    ) {
        setPrevFilters(filters);
        setSearch(filters.search);
        setSort(filters.sort);
        setCategory(filters.category);
        setDepartment(filters.department);
        setGroup(filters.group);
        setUmur(filters.umur);
        setStatus(filters.status);
        setPerPage(filters.per_page);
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

        if (category) {
            params.category = category;
        }

        if (department) {
            params.department = department;
        }

        if (group) {
            params.group = group;
        }

        if (umur) {
            params.umur = umur;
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
            replace: true,
            only: PARTIAL_PROPS,
        });
    };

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

    const handleCategoryChange = (value: string) => {
        setCategory(value);
        reload({ category: value });
    };

    const handleDepartmentChange = (value: string) => {
        setDepartment(value);
        reload({ department: value });
    };

    const handleGroupChange = (value: string) => {
        setGroup(value);
        reload({ group: value });
    };

    const handleUmurChange = (value: string) => {
        setUmur(value);
        reload({ umur: value });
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
        search.trim() !== '' ||
        sort !== '' ||
        category !== '' ||
        department !== '' ||
        group !== '' ||
        umur !== '' ||
        status !== '';

    const activeAdvancedCount =
        (category !== '' ? 1 : 0) +
        (department !== '' ? 1 : 0) +
        (sort !== '' ? 1 : 0);
    const mobileActiveAdvancedCount =
        activeAdvancedCount + (umur !== '' ? 1 : 0);

    const resetFilters = () => {
        setSearch('');
        setSort('');
        setCategory('');
        setDepartment('');
        setGroup('');
        setUmur('');
        setStatus('');

        reload({
            search: '',
            sort: '',
            category: '',
            department: '',
            group: '',
            umur: '',
            status: '',
        });

        searchInputRef.current?.focus();
    };

    const openCreate = useCallback(() => {
        formRef.current.reset();
        setEditing(null);
        setFormOpen(true);
    }, []);

    const openEdit = (item: PageProps['items']['data'][number]) => {
        form.clearErrors();
        form.setData({
            code: item.code,
            name: item.name,
            brand: item.brand ?? '',
            model: item.model ?? '',
            useful_life_years:
                item.useful_life_years !== null
                    ? String(item.useful_life_years)
                    : '',
            category_id: item.category_id ?? '',
            department_id: item.department_id ?? '',
            description: item.description ?? '',
        });
        setEditing(item);
        setFormOpen(true);
    };

    const closeForm = () => {
        if (form.processing) {
            return;
        }

        setFormOpen(false);
        setEditing(null);
        form.clearErrors();
    };

    const headerMeta = useMemo(
        () => ({
            title: 'Manajemen Master Item Aset',
            tag: 'FR-03',
            subtitle:
                'Standar katalog item, merek/tipe, umur ekonomis, dan keterhubungan klasifikasi aset',
            action: canCreate
                ? {
                      label: 'Tambah Item Baru',
                      onClick: openCreate,
                  }
                : null,
        }),
        [canCreate, openCreate],
    );

    usePageHeader(headerMeta);

    const handleFormChange = (field: keyof ItemFormData, value: string) => {
        form.setData(field, value);
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            only: PARTIAL_PROPS,
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                setEditing(null);
                form.reset();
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
        if (!deleteTarget || isDeleting) {
            return;
        }

        const target = deleteTarget;
        setIsDeleting(true);

        router.delete(destroy({ tenant: tenantCode, item: target.id }).url, {
            only: PARTIAL_PROPS,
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
                toast.success('Item berhasil dihapus.');
            },
            onError: () => {
                setIsDeleting(false);
                toast.error('Gagal menghapus item.');
            },
        });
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
        setSelected((prev) => {
            if (allSelected) {
                const next = new Set(prev);
                pageIds.forEach((id) => next.delete(id));

                return next;
            }

            return new Set([...prev, ...pageIds]);
        });
    };

    const openAssign = () => {
        if (selected.size === 0) {
            return;
        }

        setAssignCategory('');
        setAssignOpen(true);
    };

    const closeAssign = () => {
        if (assigning) {
            return;
        }

        setAssignOpen(false);
        setAssignCategory('');
    };

    const handleAssignSubmit = () => {
        if (selected.size === 0 || !assignCategory || assigning) {
            return;
        }

        const count = selected.size;
        setAssigning(true);

        router.post(
            batchCategory({ tenant: tenantCode }).url,
            {
                ids: Array.from(selected),
                category_id: assignCategory,
            },
            {
                only: PARTIAL_PROPS,
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => {
                    setAssigning(false);
                    setAssignOpen(false);
                    setAssignCategory('');
                    setSelected(new Set());
                    toast.success(
                        `${count} item berhasil diubah kategorinya.`,
                    );
                },
                onError: () => {
                    setAssigning(false);
                    toast.error('Gagal mengubah kategori item.');
                },
            },
        );
    };

    const groupTones = buildGroupTones(groups);

    const emptyTitle = search.trim()
        ? `Tidak ditemukan item untuk "${search.trim()}"`
        : hasActiveFilters
          ? 'Tidak ada item yang cocok dengan filter'
          : 'Belum ada item';

    const emptyDescription = search.trim()
        ? 'Coba kata kunci lain atau reset filter untuk melihat seluruh katalog.'
        : hasActiveFilters
          ? 'Ubah pilihan filter atau reset untuk melihat seluruh katalog item.'
          : canCreate
            ? 'Buat item pertama untuk mulai mengelola master aset Anda.'
            : 'Belum ada item master yang terdaftar pada tenant ini.';

    const emptyAction = hasActiveFilters ? (
        <Button
            type="button"
            variant="outline"
            onClick={resetFilters}
            className="min-h-11 rounded-lg border-fc-border font-semibold"
        >
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset Filter
        </Button>
    ) : canCreate ? (
        <Button
            type="button"
            onClick={openCreate}
            className="min-h-11 rounded-lg bg-fc-primary font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
        >
            <Plus className="size-4" aria-hidden="true" />
            Tambah Item
        </Button>
    ) : null;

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
                <Inbox
                    className="size-6"
                    strokeWidth={1.75}
                    aria-hidden="true"
                />
            </span>
            <div className="max-w-md">
                <p className="font-jakarta text-[15px] leading-5 font-semibold tracking-[-0.2px] text-fc-ink">
                    {emptyTitle}
                </p>
                <p className="mt-1 text-[12px] leading-4 text-fc-ink-muted">
                    {emptyDescription}
                </p>
            </div>
            {emptyAction}
        </div>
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
                {/* Judul halaman mobile/tablet (frame `27823`); di lg+ judul
                    sudah tampil di header sticky desktop. */}
                <div className="flex items-start justify-between gap-4 lg:hidden">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink">
                                Master Item Aset
                            </h1>
                            <span className="inline-flex h-[22px] shrink-0 items-center rounded-md bg-fc-teal-tint px-1.5 text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-teal-ink">
                                FR-03
                            </span>
                        </div>
                        <p className="mt-1 text-[12px] leading-4 font-medium tracking-[0.1px] text-fc-ink-muted">
                            Katalog standar item &amp; klasifikasi
                        </p>
                    </div>
                    {canCreate ? (
                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex h-11 min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-fc-primary px-3 text-[13px] leading-[18px] font-semibold text-white transition-colors duration-150 outline-none hover:bg-fc-primary-hover focus-visible:ring-2 focus-visible:ring-fc-primary/45 dark:text-fc-canvas"
                        >
                            <Plus
                                className="size-4"
                                strokeWidth={2.2}
                                aria-hidden="true"
                            />
                            Tambah
                        </button>
                    ) : null}
                </div>

                {/* Desktop (frame `27072`) */}
                <div className="hidden flex-col gap-6 lg:flex">
                    <ItemSummaryCards stats={stats} />

                    <section
                        aria-labelledby="catalog-heading"
                        className="flex flex-col gap-4 rounded-[10px] border border-fc-border bg-fc-panel p-6"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2">
                                <span
                                    aria-hidden="true"
                                    className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-fc-teal-tint text-fc-teal-ink"
                                >
                                    <Package
                                        className="size-5"
                                        strokeWidth={1.9}
                                    />
                                </span>
                                <div className="min-w-0">
                                    <h2
                                        id="catalog-heading"
                                        className="font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.3px] text-fc-ink"
                                    >
                                        Katalog Standar Master Item
                                    </h2>
                                    <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted">
                                        Pilih atau filter item standar untuk
                                        registrasi aset dan pengadaan
                                    </p>
                                </div>
                            </div>

                            <ItemGroupPills
                                groups={groups}
                                groupsTotal={groups_total}
                                value={group}
                                onChange={handleGroupChange}
                            />
                        </div>

                        <ItemDesktopFilterBar
                            search={search}
                            onSearchChange={handleSearchChange}
                            onClearSearch={clearSearch}
                            group={group}
                            onGroupChange={handleGroupChange}
                            umur={umur}
                            onUmurChange={handleUmurChange}
                            status={status}
                            onStatusChange={handleStatusChange}
                            category={category}
                            onCategoryChange={handleCategoryChange}
                            department={department}
                            onDepartmentChange={handleDepartmentChange}
                            sort={sort}
                            onSortChange={handleSortChange}
                            groups={groups}
                            categories={categories}
                            departments={departments}
                            moreOpen={moreOpenDesktop}
                            onToggleMore={() =>
                                setMoreOpenDesktop((open) => !open)
                            }
                            activeAdvancedCount={activeAdvancedCount}
                            hasActiveFilters={hasActiveFilters}
                            onReset={resetFilters}
                            searchInputRef={searchInputRef}
                        />

                        {items.data.length === 0 ? (
                            renderEmpty(false)
                        ) : (
                            <>
                                <ItemTable
                                    items={items.data}
                                    groupTones={groupTones}
                                    selected={selected}
                                    allSelected={allSelected}
                                    onToggleSelect={toggleSelect}
                                    onToggleSelectAll={toggleSelectAll}
                                    onEdit={openEdit}
                                    onDelete={setDeleteTarget}
                                    canEdit={canEdit}
                                    canDelete={canDelete}
                                />
                                <ItemDesktopPagination
                                    from={items.from}
                                    to={items.to}
                                    total={items.total}
                                    perPage={perPage}
                                    currentPage={items.current_page}
                                    lastPage={items.last_page}
                                    onPageChange={handlePageChange}
                                    onPerPageChange={handlePerPageChange}
                                />
                            </>
                        )}
                    </section>
                </div>

                {/* Mobile (frame `27823`) */}
                <div className="flex flex-col gap-4 lg:hidden">
                    <ItemSummaryCards stats={stats} compact />

                    <ItemMobileFilterPanel
                        search={search}
                        onSearchChange={handleSearchChange}
                        onClearSearch={clearSearch}
                        group={group}
                        onGroupChange={handleGroupChange}
                        umur={umur}
                        onUmurChange={handleUmurChange}
                        status={status}
                        onStatusChange={handleStatusChange}
                        category={category}
                        onCategoryChange={handleCategoryChange}
                        department={department}
                        onDepartmentChange={handleDepartmentChange}
                        sort={sort}
                        onSortChange={handleSortChange}
                        groups={groups}
                        categories={categories}
                        departments={departments}
                        moreOpen={moreOpenMobile}
                        onToggleMore={() =>
                            setMoreOpenMobile((open) => !open)
                        }
                        activeAdvancedCount={mobileActiveAdvancedCount}
                        hasActiveFilters={hasActiveFilters}
                        onReset={resetFilters}
                        from={items.from}
                        to={items.to}
                        total={items.total}
                    />

                    {items.data.length === 0 ? (
                        renderEmpty(true)
                    ) : (
                        <>
                            <ItemMobileCards
                                items={items.data}
                                groupTones={groupTones}
                                selected={selected}
                                onToggleSelect={toggleSelect}
                                onEdit={openEdit}
                                onDelete={setDeleteTarget}
                                canEdit={canEdit}
                                canDelete={canDelete}
                            />
                            <ItemMobilePagination
                                currentPage={items.current_page}
                                lastPage={items.last_page}
                                onPageChange={handlePageChange}
                            />
                        </>
                    )}
                </div>

                {canEdit && selected.size > 0 ? (
                    <div className="sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-fc-border bg-card px-4 py-3 shadow-fc md:bottom-4">
                        <p className="flex min-w-0 items-center gap-2 text-[13px] leading-[18px] font-semibold text-fc-ink">
                            <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-fc-primary-tint px-1.5 text-[11px] font-semibold text-fc-indigo-ink tabular-nums">
                                {selected.size}
                            </span>
                            <span className="truncate">item dipilih</span>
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
                                onClick={openAssign}
                                className="min-h-11 rounded-lg bg-fc-primary font-semibold text-white hover:bg-fc-primary-hover sm:min-h-9 dark:text-fc-canvas"
                            >
                                Ubah Kategori
                            </Button>
                        </div>
                    </div>
                ) : null}
            </div>

            <ItemFormDialog
                open={formOpen}
                editing={editing}
                values={form.data}
                errors={form.errors}
                processing={form.processing}
                categories={categories}
                departments={departments}
                onChange={handleFormChange}
                onSubmit={handleSubmit}
                onClose={closeForm}
            />

            <ItemDeleteDialog
                item={deleteTarget}
                deleting={isDeleting}
                onConfirm={handleDelete}
                onClose={() => {
                    if (!isDeleting) {
                        setDeleteTarget(null);
                    }
                }}
            />

            <ItemAssignCategoryDialog
                open={assignOpen}
                count={selected.size}
                categoryId={assignCategory}
                categories={categories}
                assigning={assigning}
                onCategoryChange={setAssignCategory}
                onConfirm={handleAssignSubmit}
                onClose={closeAssign}
            />
        </div>
    );
}

ItemsIndex.layout = (props: { tenant?: { code: string | number } | null }) => ({
    breadcrumbs: [
        {
            title: 'Master Item',
            href: indexRoute({ tenant: props.tenant?.code ?? '' }).url,
        },
    ],
});
