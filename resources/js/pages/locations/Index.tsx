import { Link, router, useForm, usePage } from '@inertiajs/react';
import { MapPin, Plus, Users } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { usePageHeader } from '@/components/page-header-context';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCan } from '@/hooks/use-can';
import { useIsProcessing } from '@/hooks/use-is-processing';
import { cn } from '@/lib/utils';
import {
    index as departmentsIndexRoute,
    show as departmentShowRoute,
} from '@/routes/tenant/departments';
import {
    destroy as destroyRoute,
    index as indexRoute,
    store,
    update,
} from '@/routes/tenant/locations';

import {
    DepartmentMobileCards,
    DepartmentTable,
} from './components/department-lists';
import {
    LocationDeleteDialog,
    LocationFormDialog,
} from './components/location-dialogs';
import {
    LocationSearchInput,
    LocationSortSelect,
} from './components/location-filters';
import {
    LocationDesktopPagination,
    LocationMobilePagination,
    locationRangeLabel,
} from './components/location-pagination';
import { LocationSummaryCards } from './components/location-summary-cards';
import {
    LocationMobileCards,
    LocationTable,
} from './components/location-table';
import {
    LOCATION_PARTIAL_PROPS,
    LOCATION_PLACEHOLDERS,
} from './components/location-tokens';
import type {
    DepartmentRecord,
    LocationFormData,
    LocationRecord,
    PageProps,
} from './components/types';

const EMPTY_FORM: LocationFormData = {
    code: '',
    name: '',
    building: '',
    floor_zone: '',
    department_id: '',
    is_active: true,
};

const OVERLAY_TRANSITION =
    'pointer-events-none opacity-60 transition-opacity duration-200';

const TAB_TRIGGER_CLASS = cn(
    'h-11 min-h-11 rounded-lg border-0 bg-transparent px-3 text-[12px] leading-4 font-semibold whitespace-normal text-fc-ink-muted shadow-none transition-colors duration-150 outline-none after:hidden hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 data-[state=active]:bg-fc-sky-deep data-[state=active]:text-white data-[state=active]:shadow-none dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-fc-sky-deep dark:data-[state=active]:text-white lg:h-9 lg:min-h-9 lg:px-4 lg:text-[13px] lg:leading-[18px]',
);

export default function LocationsIndex() {
    const page = usePage().props as unknown as PageProps;
    const {
        locations,
        departments,
        departmentOptions,
        stats,
        filters,
        tenant,
    } = page;
    const tenantCode = (tenant?.code ?? '') as string | number;
    const tenantName = tenant?.name?.trim() || 'organisasi';

    const { can } = useCan();
    const canCreate = can('asset.location.create');
    const canEdit = can('asset.location.edit');
    const canDelete = can('asset.location.delete');

    const [activeTab, setActiveTab] = useState<'locations' | 'units'>(
        filters.tab ?? 'locations',
    );
    const [search, setSearch] = useState(filters.search ?? '');
    const [unitSearch, setUnitSearch] = useState(filters.unit_search ?? '');
    const [sort, setSort] = useState(filters.sort ?? '');
    const [prevFilters, setPrevFilters] = useState(filters);

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<LocationRecord | null>(null);
    const [deleting, setDeleting] = useState<LocationRecord | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const isProcessing = useIsProcessing();

    const form = useForm<LocationFormData>(EMPTY_FORM);

    if (
        filters.tab !== prevFilters.tab ||
        filters.search !== prevFilters.search ||
        filters.sort !== prevFilters.sort ||
        filters.unit_search !== prevFilters.unit_search
    ) {
        setPrevFilters(filters);
        setActiveTab(filters.tab ?? 'locations');
        setSearch(filters.search ?? '');
        setUnitSearch(filters.unit_search ?? '');
        setSort(filters.sort ?? '');
    }

    useEffect(() => {
        return () => {
            if (searchTimer.current) {
                clearTimeout(searchTimer.current);
            }
        };
    }, []);

    const reload = useCallback(
        (overrides: Record<string, string> = {}) => {
            const params: Record<string, string> = {};

            if (activeTab === 'units') {
                params.tab = 'units';
            }

            if (search.trim()) {
                params.search = search.trim();
            }

            if (unitSearch.trim()) {
                params.unit_search = unitSearch.trim();
            }

            if (sort) {
                params.sort = sort;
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
                only: [...LOCATION_PARTIAL_PROPS],
            });
        },
        [activeTab, search, sort, tenantCode, unitSearch],
    );

    const handleTabChange = (value: string) => {
        const nextTab = value === 'units' ? 'units' : 'locations';

        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
            searchTimer.current = null;
        }

        setActiveTab(nextTab);
        reload({ tab: nextTab === 'units' ? 'units' : '' });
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

    const handleUnitSearchChange = (value: string) => {
        setUnitSearch(value);

        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
        }

        searchTimer.current = setTimeout(() => {
            searchTimer.current = null;
            reload({ unit_search: value.trim() });
        }, 350);
    };

    const clearUnitSearch = () => {
        setUnitSearch('');
        reload({ unit_search: '' });
    };

    const handleSortChange = (value: string) => {
        setSort(value);
        reload({ sort: value });
    };

    const resetFilters = () => {
        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
            searchTimer.current = null;
        }

        setSearch('');
        setUnitSearch('');
        setSort('');
        reload({
            search: '',
            unit_search: '',
            sort: '',
            page: '',
            unit_page: '',
        });
    };

    const handleLocationPageChange = (pageNumber: number) => {
        reload({ page: String(pageNumber), unit_page: '' });
    };

    const handleUnitPageChange = (pageNumber: number) => {
        reload({ unit_page: String(pageNumber), page: '' });
    };

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData(EMPTY_FORM);
        setFormOpen(true);
    };

    const openEdit = (location: LocationRecord) => {
        setEditing(location);
        form.clearErrors();
        form.setData({
            code: location.code ?? '',
            name: location.name,
            building: location.building ?? '',
            floor_zone: location.floor_zone ?? '',
            department_id: location.department_id ?? '',
            is_active: location.is_active,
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
        form.clearErrors();
    };

    const handleFieldChange = <K extends keyof LocationFormData>(
        key: K,
        value: LocationFormData[K],
    ) => {
        form.setData((previous) => ({ ...previous, [key]: value }));
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            only: [...LOCATION_PARTIAL_PROPS],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                setEditing(null);
                form.reset();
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
            form.patch(
                update({ tenant: tenantCode, location: editing.id }).url,
                options,
            );
        } else {
            form.post(store({ tenant: tenantCode }).url, options);
        }
    };

    const handleDelete = () => {
        if (!deleting || isDeleting) {
            return;
        }

        const target = deleting;
        setIsDeleting(true);

        router.delete(
            destroyRoute({ tenant: tenantCode, location: target.id }).url,
            {
                only: [...LOCATION_PARTIAL_PROPS],
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => {
                    setIsDeleting(false);
                    setDeleting(null);
                    toast.success('Lokasi berhasil dihapus.');
                },
                onError: () => {
                    setIsDeleting(false);
                    toast.error('Gagal menghapus lokasi.');
                },
            },
        );
    };

    const departmentUrlFor = useCallback(
        (record: DepartmentRecord) =>
            departmentShowRoute({
                tenant: tenantCode,
                department: record.id_department,
            }).url,
        [tenantCode],
    );
    const departmentsUrl = departmentsIndexRoute({ tenant: tenantCode }).url;

    const headerMeta = useMemo(
        () => ({
            title: 'Master Lokasi & Unit Kerja',
            subtitle: `Pengelolaan gedung, lantai, ruangan, dan divisi penanggung jawab pada tenant ${tenantName}`,
            action: canCreate
                ? {
                    label: 'Tambah Lokasi',
                    icon: <Plus className="size-4" aria-hidden="true" />,
                    onClick: openCreate,
                }
                : null,
        }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [canCreate, tenantName],
    );
    usePageHeader(headerMeta);

    const isUnitTab = activeTab === 'units';
    const activeSearchValue = isUnitTab ? unitSearch : search;
    const activePlaceholder = isUnitTab
        ? LOCATION_PLACEHOLDERS.unit
        : LOCATION_PLACEHOLDERS.desktop;
    const mobilePlaceholder = isUnitTab
        ? LOCATION_PLACEHOLDERS.unit
        : LOCATION_PLACEHOLDERS.mobile;

    const hasLocationFilters = search.trim() !== '' || sort !== '';
    const hasUnitFilters = unitSearch.trim() !== '';

    const locationRange = locationRangeLabel(
        locations.from,
        locations.to,
        locations.total,
        'lokasi',
    );
    const unitRange = locationRangeLabel(
        departments.from,
        departments.to,
        departments.total,
        'unit kerja',
    );

    const renderEmpty = (kind: 'locations' | 'units', compact: boolean) => {
        const isUnits = kind === 'units';
        const searching = isUnits
            ? hasUnitFilters
            : hasLocationFilters && search.trim() !== '';
        const total = isUnits ? departments.total : locations.total;
        const Icon = isUnits ? Users : MapPin;

        const title = isUnits
            ? searching
                ? 'Tidak ada unit kerja yang cocok'
                : 'Belum ada unit kerja'
            : searching
              ? 'Tidak ada lokasi yang cocok'
              : 'Belum ada lokasi';
        const description = isUnits
            ? searching
                ? 'Ubah kata kunci pencarian untuk melihat unit kerja lainnya.'
                : 'Data unit kerja mengikuti master Departemen tenant. Sinkronkan atau kelola di halaman Departemen.'
            : searching
              ? 'Ubah kata kunci pencarian atau reset filter untuk melihat lokasi lainnya.'
              : 'Buat lokasi pertama untuk mulai memetakan ruangan penyimpanan aset.';

        return (
            <div
                role="status"
                aria-live="polite"
                className={cn(
                    'flex flex-col items-center justify-center gap-3 rounded-[10px] border border-fc-border bg-card px-6 text-center shadow-fc',
                    compact ? 'py-10' : 'py-14',
                )}
            >
                <span className="flex size-12 items-center justify-center rounded-lg bg-fc-primary-tint text-fc-indigo-ink">
                    <Icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="max-w-md">
                    <p className="font-jakarta text-[15px] leading-5 font-semibold tracking-[-0.2px] text-fc-ink">
                        {title}
                    </p>
                    <p className="mt-1 text-[12px] leading-4 text-fc-ink-muted">
                        {description}
                    </p>
                </div>
                {searching ? (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={resetFilters}
                        className="min-h-11 rounded-lg font-semibold"
                    >
                        Reset Pencarian
                    </Button>
                ) : total === 0 && !isUnits && canCreate ? (
                    <Button
                        type="button"
                        onClick={openCreate}
                        className="min-h-11 rounded-lg bg-fc-primary font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                    >
                        Tambah Lokasi
                    </Button>
                ) : total === 0 && isUnits ? (
                    <Button asChild variant="outline" className="min-h-11 rounded-lg font-semibold">
                        <Link href={departmentsUrl}>Buka Halaman Departemen</Link>
                    </Button>
                ) : null}
            </div>
        );
    };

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
                {/* Judul halaman mobile/tablet (frame 18065); lg+ lewat header sticky desktop. */}
                <div className="flex items-start justify-between gap-4 lg:hidden">
                    <div className="min-w-0">
                        <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink">
                            Lokasi &amp; Unit
                        </h1>
                        <p className="mt-1 text-[12px] leading-4 font-medium tracking-[0.1px] text-fc-ink-muted">
                            Master gedung, ruangan &amp; divisi
                        </p>
                    </div>
                    {canCreate ? (
                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-fc-primary px-3 text-[13px] leading-[18px] font-semibold text-white transition-colors duration-150 outline-none hover:bg-fc-primary-hover focus-visible:ring-2 focus-visible:ring-fc-primary/45 dark:text-fc-canvas"
                        >
                            <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
                            Lokasi
                        </button>
                    ) : null}
                </div>

                <div className="hidden lg:block">
                    <LocationSummaryCards stats={stats} />
                </div>
                <div className="lg:hidden">
                    <LocationSummaryCards stats={stats} compact />
                </div>

                <Tabs
                    value={activeTab}
                    defaultValue={filters.tab ?? 'locations'}
                    onValueChange={handleTabChange}
                    className="flex flex-col gap-4 lg:gap-5"
                >
                    <TabsList className="grid h-auto w-full grid-cols-2 items-center gap-1 rounded-none bg-transparent p-0 sm:inline-flex sm:w-fit">
                        <TabsTrigger value="locations" className={TAB_TRIGGER_CLASS}>
                            1. Daftar Lokasi &amp; Ruangan
                        </TabsTrigger>
                        <TabsTrigger value="units" className={TAB_TRIGGER_CLASS}>
                            2. Unit Kerja / Divisi
                        </TabsTrigger>
                    </TabsList>

                    {/* Search + sort desktop */}
                    <div className="hidden items-center gap-2 lg:flex">
                        <LocationSearchInput
                            value={activeSearchValue}
                            onChange={
                                isUnitTab
                                    ? handleUnitSearchChange
                                    : handleSearchChange
                            }
                            onClear={isUnitTab ? clearUnitSearch : clearSearch}
                            placeholder={activePlaceholder}
                            ariaLabel={
                                isUnitTab
                                    ? 'Cari kode atau nama unit kerja'
                                    : 'Cari kode, gedung, atau ruangan'
                            }
                            inputRef={searchInputRef}
                            className="max-w-[320px]"
                        />
                        {!isUnitTab ? (
                            <LocationSortSelect
                                value={sort}
                                onChange={handleSortChange}
                            />
                        ) : null}
                    </div>

                    {/* Search + sort mobile */}
                    <div
                        className={cn(
                            'grid gap-2 lg:hidden',
                            isUnitTab
                                ? 'grid-cols-1'
                                : 'grid-cols-[minmax(0,1fr)_136px]',
                        )}
                    >
                        <LocationSearchInput
                            value={activeSearchValue}
                            onChange={
                                isUnitTab
                                    ? handleUnitSearchChange
                                    : handleSearchChange
                            }
                            onClear={isUnitTab ? clearUnitSearch : clearSearch}
                            placeholder={mobilePlaceholder}
                            ariaLabel={
                                isUnitTab
                                    ? 'Cari kode atau nama unit kerja'
                                    : 'Cari kode atau nama ruangan'
                            }
                        />
                        {!isUnitTab ? (
                            <LocationSortSelect
                                value={sort}
                                onChange={handleSortChange}
                            />
                        ) : null}
                    </div>

                    <TabsContent value="locations" className="mt-1 flex flex-col gap-4">
                        <div className="hidden lg:block" aria-busy={isProcessing}>
                            {locations.data.length === 0 ? (
                                renderEmpty('locations', false)
                            ) : (
                                <LocationTable
                                    locations={locations.data}
                                    canEdit={canEdit}
                                    canDelete={canDelete}
                                    onEdit={openEdit}
                                    onDelete={setDeleting}
                                />
                            )}
                            {locations.data.length > 0 ? (
                                <div className="mt-3">
                                    <LocationDesktopPagination
                                        from={locations.from}
                                        to={locations.to}
                                        total={locations.total}
                                        noun="lokasi"
                                        currentPage={locations.current_page}
                                        lastPage={locations.last_page}
                                        onPageChange={handleLocationPageChange}
                                    />
                                </div>
                            ) : null}
                        </div>

                        <div
                            className="flex flex-col gap-3 lg:hidden"
                            aria-busy={isProcessing}
                        >
                            {locations.data.length > 0 ? (
                                <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted tabular-nums">
                                    {locationRange}
                                </p>
                            ) : null}
                            {locations.data.length === 0 ? (
                                renderEmpty('locations', true)
                            ) : (
                                <>
                                    <LocationMobileCards
                                        locations={locations.data}
                                        canEdit={canEdit}
                                        canDelete={canDelete}
                                        onEdit={openEdit}
                                        onDelete={setDeleting}
                                    />
                                    <LocationMobilePagination
                                        currentPage={locations.current_page}
                                        lastPage={locations.last_page}
                                        noun="lokasi"
                                        onPageChange={handleLocationPageChange}
                                    />
                                </>
                            )}
                        </div>
                    </TabsContent>

                    <TabsContent value="units" className="mt-1 flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[12px] leading-4 font-medium text-fc-ink-muted">
                                Daftar unit kerja existing dari master Departemen
                                tenant.
                            </p>
                            <Button
                                asChild
                                variant="outline"
                                className="min-h-11 rounded-lg border-fc-border font-semibold lg:min-h-9"
                            >
                                <Link href={departmentsUrl}>Buka Halaman Departemen</Link>
                            </Button>
                        </div>

                        <div className="hidden lg:block" aria-busy={isProcessing}>
                            {departments.data.length === 0 ? (
                                renderEmpty('units', false)
                            ) : (
                                <DepartmentTable
                                    departments={departments.data}
                                    departmentUrlFor={departmentUrlFor}
                                />
                            )}
                            {departments.data.length > 0 ? (
                                <div className="mt-3">
                                    <LocationDesktopPagination
                                        from={departments.from}
                                        to={departments.to}
                                        total={departments.total}
                                        noun="unit kerja"
                                        currentPage={departments.current_page}
                                        lastPage={departments.last_page}
                                        onPageChange={handleUnitPageChange}
                                    />
                                </div>
                            ) : null}
                        </div>

                        <div
                            className="flex flex-col gap-3 lg:hidden"
                            aria-busy={isProcessing}
                        >
                            {departments.data.length > 0 ? (
                                <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted tabular-nums">
                                    {unitRange}
                                </p>
                            ) : null}
                            {departments.data.length === 0 ? (
                                renderEmpty('units', true)
                            ) : (
                                <>
                                    <DepartmentMobileCards
                                        departments={departments.data}
                                        departmentUrlFor={departmentUrlFor}
                                    />
                                    <LocationMobilePagination
                                        currentPage={departments.current_page}
                                        lastPage={departments.last_page}
                                        noun="unit kerja"
                                        onPageChange={handleUnitPageChange}
                                    />
                                </>
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
            </div>

            <LocationFormDialog
                open={formOpen}
                editing={editing}
                values={form.data}
                errors={form.errors}
                processing={form.processing}
                departmentOptions={departmentOptions}
                onChange={handleFieldChange}
                onSubmit={handleSubmit}
                onClose={closeForm}
            />
            <LocationDeleteDialog
                location={deleting}
                deleting={isDeleting}
                onConfirm={handleDelete}
                onClose={() => {
                    if (isDeleting) {
                        return;
                    }

                    setDeleting(null);
                }}
            />
        </div>
    );
}

LocationsIndex.layout = (props: {
    tenant?: { code: string | number } | null;
}) => ({
    breadcrumbs: [
        {
            title: 'Master Lokasi & Unit Kerja',
            href: indexRoute({ tenant: props.tenant?.code ?? '' }).url,
        },
    ],
});
