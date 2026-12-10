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

    const showEmptyState =
        trimmedQuery.length > 0 &&
        !loading &&
        filteredPages.length === 0 &&
        !hasServerResults &&
        !canViewAssets;

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Cari halaman atau aset"
                className={cn(
                    'hidden h-9 items-center gap-2 rounded-[13px] border border-fc-border bg-fc-panel pr-2 pl-3 text-left transition-colors duration-150 outline-none hover:border-fc-primary/50 hover:bg-white focus-visible:ring-2 focus-visible:ring-fc-primary/30 lg:flex',
                    barClassName,
                )}
            >
                <Search
                    className="size-[18px] shrink-0 text-fc-ink-muted"
                    aria-hidden="true"
                />
                <span className="flex-1 truncate text-[13px] text-fc-ink-muted">
                    Cari halaman, aset, lokasi…
                </span>
                <kbd className="shrink-0 rounded-md border border-fc-border bg-card px-1.5 py-0.5 text-[10px] leading-4 font-semibold text-fc-ink-muted">
                    Ctrl K
                </kbd>
            </button>

            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Cari halaman atau aset"
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-fc-border bg-fc-panel text-fc-ink-muted transition-colors duration-150 outline-none hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:hidden"
            >
                <Search className="size-[18px]" aria-hidden="true" />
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
                <DialogContent className="max-w-xl gap-0 overflow-hidden p-0">
                    <DialogHeader className="sr-only">
                        <DialogTitle>Pencarian global</DialogTitle>
                        <DialogDescription>
                            Cari halaman, aset, lokasi, departemen, pegawai,
                            atau item.
                        </DialogDescription>
                    </DialogHeader>

                    <Command shouldFilter={false} loop>
                        <CommandInput
                            placeholder="Cari halaman, aset, lokasi, departemen, pegawai, item…"
                            value={query}
                            onValueChange={setQuery}
                        />
                        <CommandList className="max-h-[440px]">
                            {loading ? (
                                <div className="flex items-center justify-center gap-2 px-3 py-8 text-sm text-fc-ink-muted">
                                    <Loader2 className="size-4 animate-spin" />
                                    Mencari di server…
                                </div>
                            ) : null}

                            {trimmedQuery.length === 0 &&
                            can.can('asset.create') ? (
                                <CommandGroup heading="Aksi Cepat">
                                    <CommandItem
                                        value="quick-create-asset"
                                        onSelect={() =>
                                            navigate(
                                                tenantUrl('/assets/create'),
                                            )
                                        }
                                        className="gap-3 px-2 py-2"
                                    >
                                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-track text-fc-primary">
                                            <Plus className="size-4" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-medium">
                                                Tambah Aset
                                            </span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                Daftarkan aset baru
                                            </span>
                                        </span>
                                    </CommandItem>
                                </CommandGroup>
                            ) : null}

                            {filteredPages.length > 0 ? (
                                <CommandGroup heading="Halaman">
                                    {filteredPages.map((page) => (
                                        <CommandItem
                                            key={page.url}
                                            value={`page-${page.url}`}
                                            onSelect={() =>
                                                navigate(tenantUrl(page.url))
                                            }
                                            className="gap-3 px-2 py-2"
                                        >
                                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-track text-fc-primary">
                                                <page.icon className="size-4" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-medium">
                                                    {page.title}
                                                </span>
                                                <span className="block truncate text-xs text-muted-foreground">
                                                    {page.group}
                                                </span>
                                            </span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            ) : null}

                            {canViewAssets && trimmedQuery.length >= 1 ? (
                                <CommandGroup heading="Aset">
                                    <CommandItem
                                        value="assets-browse-search"
                                        onSelect={() =>
                                            navigate(
                                                tenantUrl(
                                                    `/assets/browse?search=${encodeURIComponent(trimmedQuery)}`,
                                                ),
                                            )
                                        }
                                        className="gap-3 px-2 py-2"
                                    >
                                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-track text-fc-primary">
                                            <Search className="size-4" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-medium">
                                                Lihat semua aset “{trimmedQuery}
                                                ”
                                            </span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                Buka Data Aset dengan kata kunci
                                                ini
                                            </span>
                                        </span>
                                    </CommandItem>

                                    {visibleResults.assets.map((asset) => (
                                        <CommandItem
                                            key={asset.id}
                                            value={`asset-${asset.id}`}
                                            onSelect={() =>
                                                navigate(
                                                    tenantUrl(
                                                        `/assets/${asset.id}`,
                                                    ),
                                                )
                                            }
                                            className="gap-3 px-2 py-2"
                                        >
                                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-track text-fc-primary">
                                                <Boxes className="size-4" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-medium">
                                                    {asset.title}
                                                </span>
                                                <span className="block truncate text-xs text-muted-foreground">
                                                    {[
                                                        asset.kode_asset,
                                                        asset.subtitle,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </span>
                                            </span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            ) : null}

                            {visibleResults.locations.length > 0 ? (
                                <CommandGroup heading="Lokasi">
                                    {visibleResults.locations.map(
                                        (location) => (
                                            <CommandItem
                                                key={location.id}
                                                value={`location-${location.id}`}
                                                onSelect={() =>
                                                    navigate(
                                                        searchHref(
                                                            '/locations',
                                                        ),
                                                    )
                                                }
                                                className="gap-3 px-2 py-2"
                                            >
                                                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-track text-fc-primary">
                                                    <MapPin className="size-4" />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate text-sm font-medium">
                                                        {location.name}
                                                    </span>
                                                    <span className="block truncate text-xs text-muted-foreground">
                                                        {location.subtitle ??
                                                            'Lokasi'}
                                                    </span>
                                                </span>
                                            </CommandItem>
                                        ),
                                    )}
                                </CommandGroup>
                            ) : null}

                            {visibleResults.departments.length > 0 ? (
                                <CommandGroup heading="Departemen">
                                    {visibleResults.departments.map(
                                        (department) => (
                                            <CommandItem
                                                key={department.id}
                                                value={`department-${department.id}`}
                                                onSelect={() =>
                                                    navigate(
                                                        searchHref(
                                                            '/departments',
                                                        ),
                                                    )
                                                }
                                                className="gap-3 px-2 py-2"
                                            >
                                                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-track text-fc-primary">
                                                    <Building2 className="size-4" />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate text-sm font-medium">
                                                        {department.name}
                                                    </span>
                                                    <span className="block truncate text-xs text-muted-foreground">
                                                        {department.subtitle ??
                                                            'Departemen'}
                                                    </span>
                                                </span>
                                            </CommandItem>
                                        ),
                                    )}
                                </CommandGroup>
                            ) : null}

                            {visibleResults.employees.length > 0 ? (
                                <CommandGroup heading="Pegawai">
                                    {visibleResults.employees.map(
                                        (employee) => (
                                            <CommandItem
                                                key={employee.id}
                                                value={`employee-${employee.id}`}
                                                onSelect={() =>
                                                    navigate(
                                                        searchHref(
                                                            '/employees',
                                                        ),
                                                    )
                                                }
                                                className="gap-3 px-2 py-2"
                                            >
                                                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-track text-fc-primary">
                                                    <Users className="size-4" />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate text-sm font-medium">
                                                        {employee.name}
                                                    </span>
                                                    <span className="block truncate text-xs text-muted-foreground">
                                                        {employee.subtitle ??
                                                            'Pegawai'}
                                                    </span>
                                                </span>
                                            </CommandItem>
                                        ),
                                    )}
                                </CommandGroup>
                            ) : null}

                            {visibleResults.items.length > 0 ? (
                                <CommandGroup heading="Item">
                                    {visibleResults.items.map((item) => (
                                        <CommandItem
                                            key={item.id}
                                            value={`item-${item.id}`}
                                            onSelect={() =>
                                                navigate(searchHref('/items'))
                                            }
                                            className="gap-3 px-2 py-2"
                                        >
                                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-track text-fc-primary">
                                                <Package className="size-4" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-medium">
                                                    {item.name}
                                                </span>
                                                <span className="block truncate text-xs text-muted-foreground">
                                                    {item.subtitle ?? 'Item'}
                                                </span>
                                            </span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            ) : null}

                            {showEmptyState ? (
                                <div className="px-3 py-10 text-center text-sm text-fc-ink-muted">
                                    Tidak ada hasil untuk “{trimmedQuery}”.
                                </div>
                            ) : null}
                        </CommandList>

                        <div className="flex items-center gap-4 border-t px-3 py-2 text-[11px] text-fc-ink-muted">
                            <span>Enter membuka hasil</span>
                            <span>↑↓ navigasi</span>
                            <span>Esc menutup</span>
                        </div>
                    </Command>
                </DialogContent>
            </Dialog>
        </>
    );
}
