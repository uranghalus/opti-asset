import { router, usePage } from '@inertiajs/react';
import {
    Boxes,
    Building2,
    Loader2,
    MapPin,
    Package,
    Plus,
    Search,
    Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
    Command,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { sidebarData } from '@/data/sidebar';
import { useCan } from '@/hooks/use-can';
import { cn } from '@/lib/utils';
import type { SidebarNavItem } from '@/types/navigation';

type AssetSearchResult = {
    id: string;
    kode_asset: string | null;
    title: string;
    subtitle: string;
};

type NamedSearchResult = {
    id: string;
    name: string;
    subtitle: string | null;
};

type SearchResults = {
    assets: AssetSearchResult[];
    locations: NamedSearchResult[];
    departments: NamedSearchResult[];
    employees: NamedSearchResult[];
    items: NamedSearchResult[];
};

const EMPTY_RESULTS: SearchResults = {
    assets: [],
    locations: [],
    departments: [],
    employees: [],
    items: [],
};

const commandItemClass =
    'cursor-pointer gap-3 rounded-lg px-2 py-2 text-fc-ink data-[selected=true]:bg-fc-track data-[selected=true]:text-fc-ink';

const commandIconClass =
    'flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-primary-tint text-fc-primary';

const kbdClass =
    'rounded border border-fc-border bg-card px-1 py-0.5 text-[10px] leading-4 font-semibold text-fc-ink-muted';

function ResultRow({
    value,
    icon: Icon,
    title,
    subtitle,
    onSelect,
}: {
    value: string;
    icon: LucideIcon;
    title: string;
    subtitle?: string;
    onSelect: () => void;
}) {
    return (
        <CommandItem
            value={value}
            onSelect={onSelect}
            className={commandItemClass}
        >
            <span className={commandIconClass} aria-hidden="true">
                <Icon className="size-4 text-fc-primary" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] leading-[18px] font-medium text-fc-ink">
                    {title}
                </span>
                {subtitle ? (
                    <span className="block truncate text-xs leading-4 text-fc-ink-muted">
                        {subtitle}
                    </span>
                ) : null}
            </span>
        </CommandItem>
    );
}

/**
 * Pencarian global header (palette `Ctrl/Cmd+K`): mencari halaman dari
 * navigasi sidebar (terfilter izin), aksi cepat, aset, lokasi, departemen,
 * pegawai, dan item dari endpoint `assets/global-search`. Trigger berbentuk
 * input di `lg` ke atas dan tombol ikon di bawahnya; satu dialog dipakai
 * bersama agar shortcut tidak membuka dialog ganda.
 */
export function GlobalSearch({ barClassName }: { barClassName?: string }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [resultsState, setResultsState] = useState<{
        forQuery: string;
        data: SearchResults;
    }>({ forQuery: '', data: EMPTY_RESULTS });
    const [loading, setLoading] = useState(false);

    const tenantCode = (
        usePage().props as { tenant?: { code?: string } | null }
    ).tenant?.code;
    const can = useCan();
    const canViewAssets = can.can('asset.view');

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                setOpen(true);
            }
        };

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const tenantUrl = (url: string): string => {
        if (!tenantCode) {
            return url;
        }

        const cleanUrl = url.startsWith('/') ? url.slice(1) : url;

        return `/${tenantCode}/${cleanUrl}`;
    };

    const trimmedQuery = query.trim();
    const normalizedQuery = trimmedQuery.toLowerCase();

    const pages = useMemo(() => {
        const canViewItem = (item: SidebarNavItem): boolean => {
            if (!item.permission) {
                return true;
            }

            const resource =
                item.permission.resource === 'organization.department'
                    ? 'department'
                    : item.permission.resource;

            return can.canAny(
                item.permission.actions.map(
                    (action) => `${resource}.${action}`,
                ),
            );
        };

        return sidebarData.navGroups.flatMap((group) =>
            group.items
                .filter(canViewItem)
                .map((item) => ({ ...item, group: group.title })),
        );
    }, [can]);

    const filteredPages = useMemo(
        () =>
            pages.filter(
                (page) =>
                    normalizedQuery.length === 0 ||
                    `${page.title} ${page.group} ${page.url}`
                        .toLowerCase()
                        .includes(normalizedQuery),
            ),
        [normalizedQuery, pages],
    );

    useEffect(() => {
        if (!open || !tenantCode || !canViewAssets || trimmedQuery.length < 2) {
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(() => {
            setLoading(true);
            void (async () => {
                try {
                    const response = await fetch(
                        `${tenantUrl('/assets/global-search')}?q=${encodeURIComponent(trimmedQuery)}`,
                        {
                            headers: { Accept: 'application/json' },
                            signal: controller.signal,
                        },
                    );

                    if (response.ok) {
                        setResultsState({
                            forQuery: trimmedQuery,
                            data: (await response.json()) as SearchResults,
                        });
                    } else {
                        setResultsState({
                            forQuery: trimmedQuery,
                            data: EMPTY_RESULTS,
                        });
                    }
                } catch {
                    if (!controller.signal.aborted) {
                        setResultsState({
                            forQuery: trimmedQuery,
                            data: EMPTY_RESULTS,
                        });
                    }
                } finally {
                    if (!controller.signal.aborted) {
                        setLoading(false);
                    }
                }
            })();
        }, 250);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
        // tenantUrl hanya bergantung pada tenantCode.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [canViewAssets, open, tenantCode, trimmedQuery]);

    const navigate = (url: string) => {
        setOpen(false);
        setQuery('');
        router.visit(url);
    };

    const searchHref = (path: string): string =>
        `${tenantUrl(path)}?search=${encodeURIComponent(trimmedQuery)}`;

    const visibleResults =
        resultsState.forQuery === trimmedQuery
            ? resultsState.data
            : EMPTY_RESULTS;

    const hasServerResults =
        visibleResults.assets.length > 0 ||
        visibleResults.locations.length > 0 ||
        visibleResults.departments.length > 0 ||
        visibleResults.employees.length > 0 ||
        visibleResults.items.length > 0;

    // Server baru dipanggil untuk query ≥ 2 huruf; selama jeda debounce atau
    // fetch berjalan, jangan tampilkan empty state "tidak ada hasil" lebih dulu.
    const awaitingServer =
        Boolean(tenantCode) &&
        canViewAssets &&
        trimmedQuery.length >= 2 &&
        resultsState.forQuery !== trimmedQuery;

    const isSearching = loading || awaitingServer;

    const showEmptyState =
        trimmedQuery.length > 0 &&
        !isSearching &&
        filteredPages.length === 0 &&
        !hasServerResults;

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Cari halaman atau aset"
                aria-haspopup="dialog"
                aria-expanded={open}
                className={cn(
                    'hidden h-9 cursor-pointer items-center gap-2 rounded-[13px] border border-fc-border bg-fc-panel pr-2.5 pl-3 text-left transition-colors duration-150 outline-none hover:border-fc-primary/40 hover:bg-card focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:flex',
                    barClassName,
                )}
            >
                <Search
                    className="size-[18px] shrink-0 text-fc-ink-muted"
                    strokeWidth={1.9}
                    aria-hidden="true"
                />
                <span className="flex-1 truncate text-[13px] leading-[18px] text-fc-ink-muted">
                    Cari halaman, aset, lokasi…
                </span>
                <kbd className={kbdClass}>Ctrl K</kbd>
            </button>

            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Cari halaman atau aset"
                aria-haspopup="dialog"
                aria-expanded={open}
                title="Cari (Ctrl+K)"
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-fc-border bg-fc-panel text-fc-ink-muted transition-colors duration-150 outline-none hover:border-fc-primary/40 hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:hidden"
            >
                <Search
                    className="size-[18px]"
                    strokeWidth={1.9}
                    aria-hidden="true"
                />
            </button>

            <Dialog
                open={open}
                onOpenChange={(nextOpen) => {
                    setOpen(nextOpen);

                    if (!nextOpen) {
                        setQuery('');
                    }
                }}
            >
                <DialogContent className="max-w-xl gap-0 overflow-hidden border-fc-border bg-card p-0 [&_[data-slot=command-input-wrapper]]:h-[52px] [&_[data-slot=command-input-wrapper]]:border-fc-border-soft [&_[data-slot=command-input-wrapper]]:pr-11 [&_[data-slot=command-input-wrapper]]:pl-4 [&_[data-slot=command-input-wrapper]_svg]:text-fc-ink-muted [&_[data-slot=command-input-wrapper]_svg]:opacity-100 [&_[data-slot=command-input]]:text-[14px] [&_[data-slot=command-input]]:text-fc-ink [&_[data-slot=command-input]]:placeholder:text-fc-ink-muted [&_[data-slot=dialog-close]]:text-fc-ink-muted [&_[data-slot=dialog-close]]:hover:text-fc-ink">
                    <DialogHeader className="sr-only">
                        <DialogTitle>Pencarian global</DialogTitle>
                        <DialogDescription>
                            Cari halaman, aset, lokasi, departemen, pegawai,
                            atau item.
                        </DialogDescription>
                    </DialogHeader>

                    <Command
                        shouldFilter={false}
                        loop
                        className="bg-card text-fc-ink"
                    >
                        <CommandInput
                            placeholder="Cari halaman, aset, lokasi, departemen, pegawai, item…"
                            value={query}
                            onValueChange={setQuery}
                        />
                        <CommandList className="max-h-[440px] p-1.5">
                            {isSearching ? (
                                <div className="flex items-center justify-center gap-2 px-3 py-6 text-[13px] text-fc-ink-muted">
                                    <Loader2
                                        className="size-4 animate-spin text-fc-primary"
                                        aria-hidden="true"
                                    />
                                    Mencari di server…
                                </div>
                            ) : null}

                            {trimmedQuery.length === 0 &&
                            can.can('asset.create') ? (
                                <CommandGroup heading="Aksi Cepat">
                                    <ResultRow
                                        value="quick-create-asset"
                                        icon={Plus}
                                        title="Tambah Aset"
                                        subtitle="Daftarkan aset baru"
                                        onSelect={() =>
                                            navigate(
                                                tenantUrl('/assets/create'),
                                            )
                                        }
                                    />
                                </CommandGroup>
                            ) : null}

                            {filteredPages.length > 0 ? (
                                <CommandGroup heading="Halaman">
                                    {filteredPages.map((page) => (
                                        <ResultRow
                                            key={page.url}
                                            value={`page-${page.url}`}
                                            icon={page.icon}
                                            title={page.title}
                                            subtitle={page.group}
                                            onSelect={() =>
                                                navigate(tenantUrl(page.url))
                                            }
                                        />
                                    ))}
                                </CommandGroup>
                            ) : null}

                            {canViewAssets && trimmedQuery.length >= 1 ? (
                                <CommandGroup heading="Aset">
                                    <ResultRow
                                        value="assets-browse-search"
                                        icon={Search}
                                        title={`Lihat semua aset “${trimmedQuery}”`}
                                        subtitle="Buka Data Aset dengan kata kunci ini"
                                        onSelect={() =>
                                            navigate(
                                                tenantUrl(
                                                    `/assets/browse?search=${encodeURIComponent(trimmedQuery)}`,
                                                ),
                                            )
                                        }
                                    />

                                    {visibleResults.assets.map((asset) => (
                                        <ResultRow
                                            key={asset.id}
                                            value={`asset-${asset.id}`}
                                            icon={Boxes}
                                            title={asset.title}
                                            subtitle={[
                                                asset.kode_asset,
                                                asset.subtitle,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                            onSelect={() =>
                                                navigate(
                                                    tenantUrl(
                                                        `/assets/${asset.id}`,
                                                    ),
                                                )
                                            }
                                        />
                                    ))}
                                </CommandGroup>
                            ) : null}

                            {visibleResults.locations.length > 0 ? (
                                <CommandGroup heading="Lokasi">
                                    {visibleResults.locations.map(
                                        (location) => (
                                            <ResultRow
                                                key={location.id}
                                                value={`location-${location.id}`}
                                                icon={MapPin}
                                                title={location.name}
                                                subtitle={
                                                    location.subtitle ??
                                                    'Lokasi'
                                                }
                                                onSelect={() =>
                                                    navigate(
                                                        searchHref(
                                                            '/locations',
                                                        ),
                                                    )
                                                }
                                            />
                                        ),
                                    )}
                                </CommandGroup>
                            ) : null}

                            {visibleResults.departments.length > 0 ? (
                                <CommandGroup heading="Departemen">
                                    {visibleResults.departments.map(
                                        (department) => (
                                            <ResultRow
                                                key={department.id}
                                                value={`department-${department.id}`}
                                                icon={Building2}
                                                title={department.name}
                                                subtitle={
                                                    department.subtitle ??
                                                    'Departemen'
                                                }
                                                onSelect={() =>
                                                    navigate(
                                                        searchHref(
                                                            '/departments',
                                                        ),
                                                    )
                                                }
                                            />
                                        ),
                                    )}
                                </CommandGroup>
                            ) : null}

                            {visibleResults.employees.length > 0 ? (
                                <CommandGroup heading="Pegawai">
                                    {visibleResults.employees.map(
                                        (employee) => (
                                            <ResultRow
                                                key={employee.id}
                                                value={`employee-${employee.id}`}
                                                icon={Users}
                                                title={employee.name}
                                                subtitle={
                                                    employee.subtitle ??
                                                    'Pegawai'
                                                }
                                                onSelect={() =>
                                                    navigate(
                                                        searchHref(
                                                            '/employees',
                                                        ),
                                                    )
                                                }
                                            />
                                        ),
                                    )}
                                </CommandGroup>
                            ) : null}

                            {visibleResults.items.length > 0 ? (
                                <CommandGroup heading="Item">
                                    {visibleResults.items.map((item) => (
                                        <ResultRow
                                            key={item.id}
                                            value={`item-${item.id}`}
                                            icon={Package}
                                            title={item.name}
                                            subtitle={item.subtitle ?? 'Item'}
                                            onSelect={() =>
                                                navigate(searchHref('/items'))
                                            }
                                        />
                                    ))}
                                </CommandGroup>
                            ) : null}

                            {showEmptyState ? (
                                <div className="flex flex-col items-center gap-1.5 px-4 py-9 text-center">
                                    <span
                                        className="flex size-10 items-center justify-center rounded-full bg-fc-track text-fc-ink-muted"
                                        aria-hidden="true"
                                    >
                                        <Search className="size-[18px]" />
                                    </span>
                                    <p className="text-[13px] leading-[18px] font-semibold text-fc-ink">
                                        Tidak ada hasil untuk “{trimmedQuery}”
                                    </p>
                                    <p className="text-xs leading-4 text-fc-ink-muted">
                                        {trimmedQuery.length < 2 &&
                                        canViewAssets
                                            ? 'Ketik minimal 2 huruf untuk mencari aset, lokasi, dan data lain.'
                                            : 'Coba kata kunci lain atau periksa ejaan.'}
                                    </p>
                                </div>
                            ) : null}
                        </CommandList>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-fc-border-soft bg-fc-panel px-4 py-2.5 text-[11px] leading-4 text-fc-ink-muted">
                            <span className="inline-flex items-center gap-1.5">
                                <kbd className={kbdClass}>Enter</kbd>
                                buka
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <kbd className={kbdClass}>↑↓</kbd>
                                navigasi
                            </span>
                            <span className="ml-auto inline-flex items-center gap-1.5">
                                <kbd className={kbdClass}>Esc</kbd>
                                tutup
                            </span>
                        </div>
                    </Command>
                </DialogContent>
            </Dialog>
        </>
    );
}
