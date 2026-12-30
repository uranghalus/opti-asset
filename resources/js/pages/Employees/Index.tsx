import { router, usePage } from '@inertiajs/react';
import { Inbox, RefreshCw, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { usePageHeader } from '@/components/page-header-context';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { useCan } from '@/hooks/use-can';
import { useIsProcessing } from '@/hooks/use-is-processing';
import { cn } from '@/lib/utils';
import { sync as syncRolePermissions } from '@/routes/roles/permissions';
import { index as indexRoute, sync } from '@/routes/tenant/employees';

import {
    EmployeeAccountChips,
    EmployeeDivisionSelect,
    EmployeeRoleSelect,
    EmployeeSearchInput,
} from './components/employee-filters';
import { EmployeeMobileCards } from './components/employee-mobile-cards';
import {
    EmployeeDesktopPagination,
    EmployeeMobilePagination,
} from './components/employee-pagination';
import { EmployeeRoleDialog } from './components/employee-role-dialog';
import { EmployeeSummaryCards } from './components/employee-summary-cards';
import { EmployeeTable } from './components/employee-table';
import {
    MOBILE_SEARCH_PLACEHOLDER,
    SEARCH_PLACEHOLDER,
    numId,
} from './components/employee-tokens';
import type { AccountRelation } from './components/employee-tokens';
import { RoleDeleteDialog, RoleFormDialog } from './components/role-dialogs';
import { RoleList } from './components/role-list';
import { RoleMobilePanel } from './components/role-mobile-cards';
import { RolePermissionMatrix } from './components/role-permission-matrix';
import { RoleSelectorPills } from './components/role-selector-pills';
import { RoleSummaryCards } from './components/role-summary-cards';
import {
    isSystemRole,
    roleLabel,
    rolePermissionsSignature,
} from './components/role-tokens';
import type { MatrixRole } from './components/role-types';
import {
    EMPLOYEE_PARTIAL_PROPS,
    ROLE_MATRIX_PARTIAL_PROPS,
} from './components/types';
import type {
    EmployeeFilters,
    EmployeeRecord,
    PageProps,
} from './components/types';

const OVERLAY_TRANSITION =
    'pointer-events-none opacity-60 transition-opacity duration-200';

const TAB_ACTIVE_CLASS =
    'flex h-11 min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg bg-fc-primary px-3 text-center text-[12px] leading-4 font-semibold text-white transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:h-[42px] lg:min-h-[42px] lg:text-[13px] lg:leading-[18px] dark:text-fc-canvas';

const TAB_INACTIVE_CLASS =
    'flex h-11 min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg px-3 text-center text-[12px] leading-4 font-semibold text-fc-ink-muted transition-colors duration-150 outline-none hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:h-[42px] lg:min-h-[42px] lg:text-[13px] lg:leading-[18px]';

const TAB_DISABLED_CLASS =
    'flex h-11 min-h-11 flex-1 cursor-not-allowed items-center justify-center rounded-lg px-3 text-center text-[12px] leading-4 font-semibold text-fc-ink-muted opacity-70 lg:h-[42px] lg:min-h-[42px] lg:text-[13px] lg:leading-[18px]';

export default function EmployeesIndex() {
    const page = usePage().props as unknown as PageProps;
    const {
        employees,
        stats,
        divisions,
        roles: allRoles,
        filters,
        roleMatrix,
        permissionGroups,
        roleStats,
        tenant,
    } = page;
    const tenantCode = (tenant?.code ?? '') as string | number;
    const tenantName = tenant?.name?.trim() || String(tenantCode || 'Tenant');

    const { can } = useCan();
    const canEdit = can('employee.edit');
    const canViewMatrix = can('role.view');
    const canEditRole = can('role.edit');
    const canCreateRole = can('role.create');
    const canDeleteRole = can('role.delete');
    const isProcessing = useIsProcessing();

    const activeTab: 'data' | 'matrix' =
        filters.tab === 'matrix' && canViewMatrix ? 'matrix' : 'data';
    const matrixRoles = useMemo(() => roleMatrix ?? [], [roleMatrix]);
    const matrixGroups = useMemo(
        () => permissionGroups ?? [],
        [permissionGroups],
    );
    const matrixStats = roleStats ?? {
        total_roles: 0,
        protected_modules: 0,
        total_permissions: 0,
        linked_accounts: 0,
    };
    const selectedMatrixRole = useMemo(
        () =>
            matrixRoles.find((role) => role.name === filters.matrix_role) ??
            matrixRoles[0] ??
            null,
        [matrixRoles, filters.matrix_role],
    );

    const [search, setSearch] = useState(filters.search ?? '');
    const [division, setDivision] = useState(filters.division ?? '');
    const [role, setRole] = useState(filters.role ?? '');
    const [account, setAccount] = useState<AccountRelation>(
        (filters.account ?? '') as AccountRelation,
    );
    const [perPage, setPerPage] = useState(Number(filters.per_page ?? 8));
    const [prevFilters, setPrevFilters] = useState<EmployeeFilters>(filters);

    const [syncOpen, setSyncOpen] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [assignTarget, setAssignTarget] = useState<EmployeeRecord | null>(
        null,
    );

    const [roleSearch, setRoleSearch] = useState('');
    const [roleLocked, setRoleLocked] = useState(false);
    const [matrixDraft, setMatrixDraft] = useState<Set<string>>(new Set());
    const [roleFormOpen, setRoleFormOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<MatrixRole | null>(null);
    const [deletingRole, setDeletingRole] = useState<MatrixRole | null>(null);
    const [savingPermissions, setSavingPermissions] = useState(false);
    const [prevRoleId, setPrevRoleId] = useState<number | null>(null);
    const [prevRoleSignature, setPrevRoleSignature] = useState('');

    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    if (
        filters.search !== prevFilters.search ||
        filters.department !== prevFilters.department ||
        filters.division !== prevFilters.division ||
        filters.role !== prevFilters.role ||
        filters.account !== prevFilters.account ||
        filters.per_page !== prevFilters.per_page
    ) {
        setPrevFilters(filters);
        setSearch(filters.search ?? '');
        setDivision(filters.division ?? '');
        setRole(filters.role ?? '');
        setAccount((filters.account ?? '') as AccountRelation);
        setPerPage(Number(filters.per_page ?? 8));
    }

    const selectedRoleId = selectedMatrixRole?.id ?? null;
    const roleSignature = selectedMatrixRole
        ? `${selectedMatrixRole.id}:${rolePermissionsSignature(selectedMatrixRole.permissions)}`
        : '';

    if (selectedRoleId !== prevRoleId) {
        setPrevRoleId(selectedRoleId);
        setPrevRoleSignature(roleSignature);
        setMatrixDraft(
            new Set(
                selectedMatrixRole?.permissions.map(
                    (permission) => permission.name,
                ) ?? [],
            ),
        );
        setRoleLocked(false);
    } else if (roleSignature !== prevRoleSignature) {
        setPrevRoleSignature(roleSignature);
        setMatrixDraft(
            new Set(
                selectedMatrixRole?.permissions.map(
                    (permission) => permission.name,
                ) ?? [],
            ),
        );
    }

    const visibleRoles = useMemo(() => {
        const query = roleSearch.trim().toLowerCase();

        if (!query) {
            return matrixRoles;
        }

        return matrixRoles.filter(
            (role) =>
                role.name.toLowerCase().includes(query) ||
                roleLabel(role.name).toLowerCase().includes(query),
        );
    }, [matrixRoles, roleSearch]);

    const roleSystemCount = useMemo(
        () => matrixRoles.filter((role) => isSystemRole(role.name)).length,
        [matrixRoles],
    );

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

    const headerMeta = useMemo(
        () => ({
            title: 'Direktori Karyawan & Konfigurasi Pengguna',
            subtitle:
                'Kelola master karyawan, relasi akun login aplikasi, 7 peran RBAC, dan akses multi-tenant (FR-11)',
        }),
        [],
    );
    usePageHeader(headerMeta);

    const employeeParams = (): Record<string, string> => {
        const params: Record<string, string> = {};

        if (search.trim()) {
            params.search = search.trim();
        }

        if (filters.department) {
            params.department = filters.department;
        }

        if (division) {
            params.division = division;
        }

        if (role) {
            params.role = role;
        }

        if (account) {
            params.account = account;
        }

        if (perPage !== 8) {
            params.per_page = String(perPage);
        }

        return params;
    };

    const reload = (overrides: Record<string, string> = {}) => {
        const params = employeeParams();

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
            only: [...EMPLOYEE_PARTIAL_PROPS],
        });
    };

    const switchTab = (nextTab: 'data' | 'matrix') => {
        if (nextTab === activeTab) {
            return;
        }

        if (nextTab === 'matrix' && !canViewMatrix) {
            return;
        }

        if (nextTab === 'matrix') {
            setRoleSearch('');

            router.get(
                indexRoute({ tenant: tenantCode }).url,
                { ...employeeParams(), tab: 'matrix' },
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                    only: [...ROLE_MATRIX_PARTIAL_PROPS],
                },
            );

            return;
        }

        router.get(indexRoute({ tenant: tenantCode }).url, employeeParams(), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: [...EMPLOYEE_PARTIAL_PROPS],
        });
    };

    const handleSelectMatrixRole = (nextRole: MatrixRole) => {
        if (nextRole.id === selectedMatrixRole?.id) {
            return;
        }

        router.get(
            indexRoute({ tenant: tenantCode }).url,
            {
                ...employeeParams(),
                tab: 'matrix',
                matrix_role: nextRole.name,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: [...ROLE_MATRIX_PARTIAL_PROPS],
            },
        );
    };

    const handleSavePermissions = () => {
        if (!selectedMatrixRole || !canEditRole) {
            return;
        }

        setSavingPermissions(true);

        router.put(
            syncRolePermissions(selectedMatrixRole.id).url,
            { permissions: Array.from(matrixDraft) },
            {
                preserveScroll: true,
                preserveState: true,
                only: [...ROLE_MATRIX_PARTIAL_PROPS],
                onSuccess: () => {
                    toast.success('Hak akses peran berhasil disimpan.');
                },
                onError: () => {
                    toast.error('Gagal menyimpan hak akses peran.');
                },
                onFinish: () => {
                    setSavingPermissions(false);
                },
            },
        );
    };

    const openCreateRole = () => {
        setEditingRole(null);
        setRoleFormOpen(true);
    };

    const openEditRole = () => {
        if (!selectedMatrixRole) {
            return;
        }

        setEditingRole(selectedMatrixRole);
        setRoleFormOpen(true);
    };

    const openDeleteRole = () => {
        if (!selectedMatrixRole) {
            return;
        }

        setDeletingRole(selectedMatrixRole);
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
        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
            searchTimer.current = null;
        }

        setSearch('');
        reload({ search: '' });
    };

    const handleAccountChange = (value: AccountRelation) => {
        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
            searchTimer.current = null;
        }

        setAccount(value);
        reload({ account: value, page: '' });
    };

    const handleDivisionChange = (value: string) => {
        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
            searchTimer.current = null;
        }

        setDivision(value);
        reload({ division: value, page: '' });
    };

    const handleRoleChange = (value: string) => {
        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
            searchTimer.current = null;
        }

        setRole(value);
        reload({ role: value, page: '' });
    };

    const handlePerPageChange = (value: number) => {
        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
            searchTimer.current = null;
        }

        setPerPage(value);
        reload({
            per_page: value === 8 ? '' : String(value),
            page: '',
        });
    };

    const handlePageChange = (pageNumber: number) => {
        reload({ page: String(pageNumber) });
    };

    const resetFilters = () => {
        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
            searchTimer.current = null;
        }

        setSearch('');
        setDivision('');
        setRole('');
        setAccount('');
        setPerPage(8);

        reload({
            search: '',
            division: '',
            role: '',
            account: '',
            department: '',
            per_page: '',
            page: '',
        });

        searchInputRef.current?.focus();
    };

    const hasActiveFilters =
        search.trim() !== '' ||
        division !== '' ||
        role !== '' ||
        account !== '' ||
        Boolean(filters.department);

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

    const emptyTitle = search.trim()
        ? `Tidak ditemukan karyawan untuk "${search.trim()}"`
        : hasActiveFilters
          ? 'Tidak ada karyawan yang cocok dengan filter'
          : 'Belum ada karyawan';

    const emptyDescription = search.trim()
        ? 'Coba kata kunci lain atau reset filter untuk melihat seluruh karyawan.'
        : hasActiveFilters
          ? 'Ubah pilihan filter atau reset untuk melihat seluruh karyawan.'
          : 'Sinkronkan data dari Portal Optigate untuk memuat karyawan organisasi Anda.';

    const syncButton = (compact: boolean) => (
        <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSyncOpen(true)}
            disabled={syncing}
            className={cn(
                'shrink-0 gap-1.5 rounded-lg border-fc-border bg-card font-semibold text-fc-ink hover:bg-fc-track',
                compact ? 'h-8 px-2.5 text-[11px]' : 'h-8 px-3 text-[12px]',
            )}
        >
            <RefreshCw
                className={cn('size-3.5', syncing && 'animate-spin')}
                aria-hidden="true"
            />
            {compact ? 'Sinkron' : 'Sinkronkan'}
        </Button>
    );

    const renderEmpty = (compact: boolean) => (
        <div
            role="status"
            aria-live="polite"
            className={cn(
                'flex flex-col items-center justify-center gap-3 rounded-[10px] border border-fc-border bg-card px-6 text-center shadow-fc',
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
            {hasActiveFilters || search.trim() ? (
                <Button
                    type="button"
                    variant="outline"
                    onClick={resetFilters}
                    className="min-h-11 rounded-lg border-fc-border font-semibold"
                >
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Reset Filter
                </Button>
            ) : (
                <Button
                    type="button"
                    onClick={() => setSyncOpen(true)}
                    className="min-h-11 rounded-lg bg-fc-primary font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    Sinkronkan Karyawan
                </Button>
            )}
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
                aria-busy={isProcessing}
                className={cn(
                    'mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-4 md:p-6 lg:gap-5',
                    isProcessing && OVERLAY_TRANSITION,
                )}
            >
                {/* Judul halaman mobile/tablet (frame `30357`); di lg+ judul
                    tampil lewat header sticky desktop. */}
                <div className="flex items-start justify-between gap-4 lg:hidden">
                    <div className="min-w-0">
                        <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink">
                            Karyawan &amp; Pengguna
                        </h1>
                        <p className="mt-1 text-[12px] leading-4 font-medium tracking-[0.1px] text-fc-ink-muted">
                            Relasi SDM &amp; Akun RBAC (FR-11)
                        </p>
                    </div>
                </div>

                <div className="hidden lg:block">
                    {activeTab === 'matrix' ? (
                        <RoleSummaryCards
                            stats={matrixStats}
                            activePermissions={matrixDraft.size}
                        />
                    ) : (
                        <EmployeeSummaryCards stats={stats} />
                    )}
                </div>
                <div className="lg:hidden">
                    {activeTab === 'matrix' ? (
                        <RoleSummaryCards
                            stats={matrixStats}
                            activePermissions={matrixDraft.size}
                            compact
                        />
                    ) : (
                        <EmployeeSummaryCards stats={stats} compact />
                    )}
                </div>

                <div
                    role="tablist"
                    aria-label="Bagian halaman karyawan dan pengguna"
                    className="flex gap-1 rounded-[10px] bg-fc-panel p-1"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'data'}
                        onClick={() => switchTab('data')}
                        className={
                            activeTab === 'data'
                                ? TAB_ACTIVE_CLASS
                                : TAB_INACTIVE_CLASS
                        }
                    >
                        1. Data Karyawan &amp; Relasi Akun
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'matrix'}
                        aria-disabled={canViewMatrix ? undefined : 'true'}
                        disabled={!canViewMatrix}
                        onClick={() => switchTab('matrix')}
                        title={
                            canViewMatrix
                                ? 'Matriks 7 peran & hak akses'
                                : 'Anda tidak punya akses matriks peran'
                        }
                        className={
                            canViewMatrix
                                ? activeTab === 'matrix'
                                    ? TAB_ACTIVE_CLASS
                                    : TAB_INACTIVE_CLASS
                                : TAB_DISABLED_CLASS
                        }
                    >
                        2. Matriks 7 Peran &amp; Hak Akses (FR-11.5)
                    </button>
                </div>

                {activeTab === 'data' ? (
                    <>
                        {/* Panel desktop (frame `30587`) */}
                        <section
                            aria-labelledby="employees-panel-heading"
                            className="hidden flex-col gap-4 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc lg:flex"
                        >
                            <h2
                                id="employees-panel-heading"
                                className="sr-only"
                            >
                                Data karyawan dan relasi akun
                            </h2>

                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <EmployeeAccountChips
                                    value={account}
                                    onChange={handleAccountChange}
                                />
                                <div className="flex items-center gap-3">
                                    <p className="text-[12px] leading-4 font-medium text-fc-ink-muted tabular-nums">
                                        Menampilkan {numId(employees.total)}{' '}
                                        karyawan
                                    </p>
                                    {syncButton(false)}
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <EmployeeSearchInput
                                    value={search}
                                    onChange={handleSearchChange}
                                    onClear={clearSearch}
                                    placeholder={SEARCH_PLACEHOLDER}
                                    inputRef={searchInputRef}
                                    className="max-w-[575px]"
                                />
                                <EmployeeDivisionSelect
                                    value={division}
                                    onChange={handleDivisionChange}
                                    divisions={divisions}
                                />
                                <EmployeeRoleSelect
                                    value={role}
                                    onChange={handleRoleChange}
                                    roles={allRoles}
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={resetFilters}
                                    disabled={!hasActiveFilters}
                                    className="h-10! shrink-0 rounded-lg border-fc-border bg-card px-3 text-[13px] font-semibold text-fc-ink hover:bg-fc-track"
                                >
                                    Reset
                                </Button>
                            </div>

                            {employees.data.length === 0 ? (
                                renderEmpty(false)
                            ) : (
                                <div className="overflow-hidden rounded-[10px] border border-fc-border bg-card shadow-fc">
                                    <EmployeeTable
                                        employees={employees.data}
                                        tenantCode={tenantCode}
                                        tenantName={tenantName}
                                        canEdit={canEdit}
                                        onConfigure={setAssignTarget}
                                    />
                                    <EmployeeDesktopPagination
                                        from={employees.from}
                                        to={employees.to}
                                        total={employees.total}
                                        perPage={perPage}
                                        currentPage={employees.current_page}
                                        lastPage={employees.last_page}
                                        onPageChange={handlePageChange}
                                        onPerPageChange={handlePerPageChange}
                                    />
                                </div>
                            )}
                        </section>

                        {/* Panel mobile (frame `30357`) */}
                        <section
                            aria-label="Data karyawan dan relasi akun"
                            className="flex flex-col gap-3 lg:hidden"
                        >
                            <div className="flex flex-col gap-3 rounded-[10px] border border-fc-border bg-fc-panel p-3 shadow-fc">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted tabular-nums">
                                        Menampilkan {numId(employees.total)}{' '}
                                        karyawan
                                    </p>
                                    {syncButton(true)}
                                </div>

                                <EmployeeAccountChips
                                    value={account}
                                    onChange={handleAccountChange}
                                    compact
                                />

                                <EmployeeSearchInput
                                    value={search}
                                    onChange={handleSearchChange}
                                    onClear={clearSearch}
                                    placeholder={MOBILE_SEARCH_PLACEHOLDER}
                                    inputRef={searchInputRef}
                                />

                                <div className="grid grid-cols-2 gap-2">
                                    <EmployeeDivisionSelect
                                        value={division}
                                        onChange={handleDivisionChange}
                                        divisions={divisions}
                                    />
                                    <EmployeeRoleSelect
                                        value={role}
                                        onChange={handleRoleChange}
                                        roles={allRoles}
                                    />
                                </div>

                                {hasActiveFilters ? (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-fc-border bg-card text-[12px] font-semibold text-fc-ink transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                                    >
                                        <RotateCcw
                                            className="size-3.5"
                                            aria-hidden="true"
                                        />
                                        Reset Filter
                                    </button>
                                ) : null}
                            </div>

                            {employees.data.length === 0 ? (
                                renderEmpty(true)
                            ) : (
                                <>
                                    <EmployeeMobileCards
                                        employees={employees.data}
                                        tenantCode={tenantCode}
                                        tenantName={tenantName}
                                        canEdit={canEdit}
                                        onConfigure={setAssignTarget}
                                    />
                                    <EmployeeMobilePagination
                                        from={employees.from}
                                        to={employees.to}
                                        total={employees.total}
                                        currentPage={employees.current_page}
                                        lastPage={employees.last_page}
                                        onPageChange={handlePageChange}
                                    />
                                </>
                            )}
                        </section>
                    </>
                ) : (
                    <div
                        role="tabpanel"
                        aria-label="Matriks 7 peran dan hak akses"
                        className="flex flex-col gap-4"
                    >
                        <section
                            aria-label="Matriks peran dan hak akses"
                            className="hidden grid-cols-[313px_minmax(0,1fr)] gap-3 lg:grid"
                        >
                            <RoleList
                                roles={visibleRoles}
                                selectedRoleId={selectedMatrixRole?.id ?? null}
                                search={roleSearch}
                                onSearchChange={setRoleSearch}
                                onSelect={handleSelectMatrixRole}
                                onCreate={openCreateRole}
                                canCreate={canCreateRole}
                                totalPermissions={matrixStats.total_permissions}
                                systemCount={roleSystemCount}
                                customCount={
                                    matrixRoles.length - roleSystemCount
                                }
                            />

                            {selectedMatrixRole ? (
                                <RolePermissionMatrix
                                    role={selectedMatrixRole}
                                    permissionGroups={matrixGroups}
                                    draft={matrixDraft}
                                    onDraftChange={setMatrixDraft}
                                    locked={roleLocked}
                                    onToggleLocked={() =>
                                        setRoleLocked((value) => !value)
                                    }
                                    canEdit={canEditRole}
                                    canDelete={canDeleteRole}
                                    saving={savingPermissions}
                                    onSave={handleSavePermissions}
                                    onEditRole={openEditRole}
                                    onDeleteRole={openDeleteRole}
                                    tenantCode={tenantCode}
                                    totalPermissions={
                                        matrixStats.total_permissions
                                    }
                                />
                            ) : (
                                <div
                                    role="status"
                                    className="flex flex-col items-center justify-center gap-2 rounded-[10px] border border-fc-border bg-card px-6 py-12 text-center shadow-fc"
                                >
                                    <p className="font-jakarta text-[15px] leading-5 font-semibold text-fc-ink">
                                        Belum ada peran
                                    </p>
                                    <p className="max-w-md text-[12px] leading-4 text-fc-ink-muted">
                                        Tambah peran kustom pertama untuk mulai
                                        mengatur hak akses modul.
                                    </p>
                                    <Button
                                        type="button"
                                        onClick={openCreateRole}
                                        disabled={!canCreateRole}
                                        className="mt-2 min-h-11 rounded-lg bg-fc-primary px-3 text-[12px] font-semibold text-white hover:bg-fc-primary-hover disabled:cursor-not-allowed disabled:opacity-50 dark:text-fc-canvas"
                                    >
                                        Tambah Peran
                                    </Button>
                                </div>
                            )}
                        </section>

                        <div className="flex flex-col gap-3 lg:hidden">
                            <RoleSelectorPills
                                roles={matrixRoles}
                                selectedRoleId={selectedMatrixRole?.id ?? null}
                                onSelect={handleSelectMatrixRole}
                            />
                            {selectedMatrixRole ? (
                                <RoleMobilePanel
                                    role={selectedMatrixRole}
                                    permissionGroups={matrixGroups}
                                    draft={matrixDraft}
                                    onDraftChange={setMatrixDraft}
                                    locked={roleLocked}
                                    onToggleLocked={() =>
                                        setRoleLocked((value) => !value)
                                    }
                                    canEdit={canEditRole}
                                    canDelete={canDeleteRole}
                                    saving={savingPermissions}
                                    onSave={handleSavePermissions}
                                    onEditRole={openEditRole}
                                    onDeleteRole={openDeleteRole}
                                    totalPermissions={
                                        matrixStats.total_permissions
                                    }
                                />
                            ) : (
                                <div
                                    role="status"
                                    className="flex flex-col items-center justify-center gap-2 rounded-[10px] border border-fc-border bg-card px-4 py-8 text-center shadow-fc"
                                >
                                    <p className="text-[13px] leading-[18px] font-semibold text-fc-ink">
                                        Belum ada peran
                                    </p>
                                    <p className="text-[11px] leading-4 text-fc-ink-muted">
                                        Tambah peran kustom pertama untuk mulai
                                        mengatur hak akses modul.
                                    </p>
                                    <Button
                                        type="button"
                                        onClick={openCreateRole}
                                        disabled={!canCreateRole}
                                        className="mt-1 min-h-11 rounded-lg bg-fc-primary px-3 text-[12px] font-semibold text-white hover:bg-fc-primary-hover disabled:cursor-not-allowed disabled:opacity-50 dark:text-fc-canvas"
                                    >
                                        Tambah Peran
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <Dialog
                open={syncOpen}
                onOpenChange={(open) => !open && setSyncOpen(false)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Sinkronisasi Karyawan</DialogTitle>
                        <DialogDescription>
                            Data karyawan akan diperbarui dari Portal Optigate.
                            Proses ini dapat mengubah data yang ada.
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
                            className="min-w-24 bg-fc-primary text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                        >
                            <RefreshCw
                                className="mr-2 size-4"
                                aria-hidden="true"
                            />
                            Sinkronkan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {assignTarget ? (
                <EmployeeRoleDialog
                    key={assignTarget.id_employee}
                    employee={assignTarget}
                    roles={allRoles}
                    tenantCode={tenantCode}
                    onClose={() => setAssignTarget(null)}
                />
            ) : null}

            {roleFormOpen ? (
                <RoleFormDialog
                    key={editingRole?.id ?? 'create'}
                    open
                    role={editingRole}
                    onClose={() => {
                        setRoleFormOpen(false);
                        setEditingRole(null);
                    }}
                />
            ) : null}

            <RoleDeleteDialog
                role={deletingRole}
                onClose={() => setDeletingRole(null)}
            />
        </div>
    );
}

EmployeesIndex.layout = (props: {
    tenant?: { code: string | number } | null;
}) => ({
    breadcrumbs: [
        {
            title: 'Karyawan',
            href: indexRoute({ tenant: props.tenant?.code ?? '' }).url,
        },
    ],
});
