import { Link, usePage } from '@inertiajs/react';
import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import type {
    NavAccent,
    SidebarNavGroup,
    SidebarStats,
} from '@/types/navigation';

interface NavCollapseProps {
    groups: SidebarNavGroup[];
    stats?: SidebarStats;
    className?: string;
}

const EMPTY_STATS: SidebarStats = {
    assetCount: 0,
    pendingTransfers: 0,
};

/**
 * Warna ikon per item mengikuti peran di frame FigCraft (Dashboard indigo,
 * Scan teal, Mutasi sky, Penghapusan merah, dst.). Item tanpa aksen memakai
 * tinta muted agar tetap tenang.
 */
const ICON_ACCENTS: Record<NavAccent, string> = {
    primary: 'text-fc-primary',
    teal: 'text-fc-teal',
    sky: 'text-fc-sky',
    amber: 'text-fc-amber',
    violet: 'text-fc-violet',
    green: 'text-fc-green',
    red: 'text-fc-red',
    neutral: 'text-fc-ink-muted',
};

/**
 * Warna caption kelompok: UTAMA indigo, SIKLUS HIDUP teal, MASTER & DATA
 * violet, LAPORAN & AUDIT sky, PENGATURAN netral.
 */
const GROUP_ACCENTS: Record<string, string> = {
    Utama: 'text-fc-indigo-ink',
    'Siklus Hidup': 'text-fc-teal-ink',
    'Master Data': 'text-fc-violet-ink',
    'Laporan & Audit': 'text-fc-sky-deep',
    Pengaturan: 'text-fc-ink-muted',
};

export function NavCollapse({
    groups,
    stats = EMPTY_STATS,
    className,
}: NavCollapseProps) {
    const { state } = useSidebar();
    const { isCurrentUrl } = useCurrentUrl();
    const isCollapse = state === 'collapsed';
    const page = usePage().props as { tenant?: { code?: string } | null };
    const tenantCode = page.tenant?.code;

    const tenantUrl = (url: string) => {
        if (!tenantCode) {
            return url;
        }

        const cleanUrl = url.startsWith('/') ? url.slice(1) : url;

        return `/${tenantCode}/${cleanUrl}`;
    };

    const isActiveRoute = (url: string): boolean =>
        isCurrentUrl(tenantUrl(url));

    return (
        <nav
            aria-label="Navigasi utama"
            className={cn('flex flex-col gap-4', className)}
        >
            {groups.map((group) => {
                const groupAccent =
                    GROUP_ACCENTS[group.title] ?? 'text-fc-ink-muted';

                return (
                    <div key={group.title}>
                        {/* Saat collapsed, judul tetap ada untuk screen reader */}
                        {!group.hideLabel &&
                            (isCollapse ? (
                                <span className="sr-only">{group.title}</span>
                            ) : (
                                <div
                                    className={cn(
                                        'flex h-7 items-center px-2 text-[11px] leading-4 font-semibold tracking-[0.04em] uppercase',
                                        groupAccent,
                                    )}
                                >
                                    {group.title}
                                </div>
                            ))}

                        <SidebarMenu className="mt-1 gap-0.5">
                            {group.items.map((item) => {
                                const active = isActiveRoute(item.url);
                                const count = item.countKey
                                    ? stats[item.countKey]
                                    : undefined;
                                const showAlert = item.alertKey
                                    ? stats[item.alertKey] > 0
                                    : false;
                                const iconAccent =
                                    ICON_ACCENTS[item.accent ?? 'neutral'];

                                return (
                                    <SidebarMenuItem key={item.url}>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={active}
                                            tooltip={item.title}
                                            className={cn(
                                                'relative h-[38px] w-full gap-3 rounded-lg px-3 text-[15px] leading-[22px] font-medium transition-colors duration-150 group-data-[state=collapsed]:h-11 group-data-[state=collapsed]:justify-center group-data-[state=collapsed]:px-0 focus-visible:ring-2 focus-visible:ring-fc-primary/40',
                                                active
                                                    ? 'bg-fc-primary text-white shadow-fc hover:bg-fc-primary-hover hover:text-white data-[active=true]:bg-fc-primary data-[active=true]:text-white dark:text-fc-canvas dark:hover:text-fc-canvas dark:data-[active=true]:text-fc-canvas'
                                                    : 'text-fc-ink hover:bg-fc-track hover:text-fc-ink data-[active=true]:bg-fc-track',
                                            )}
                                        >
                                            <Link
                                                href={tenantUrl(item.url)}
                                                prefetch
                                                aria-current={
                                                    active ? 'page' : undefined
                                                }
                                            >
                                                <div className="flex w-full items-center gap-3 group-data-[state=collapsed]:justify-center group-data-[state=collapsed]:gap-0">
                                                    {item.icon && (
                                                        <item.icon
                                                            className={cn(
                                                                'size-[19px] shrink-0 transition-colors duration-150',
                                                                active
                                                                    ? 'text-white dark:text-fc-canvas'
                                                                    : iconAccent,
                                                            )}
                                                            strokeWidth={1.9}
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                    <span className="hide-menu flex-1 truncate text-left">
                                                        {item.title}
                                                    </span>
                                                    {count !== undefined && (
                                                        <span
                                                            className={cn(
                                                                'hide-menu shrink-0 rounded-full px-1.5 py-0.5 text-[11px] leading-4 font-semibold tabular-nums',
                                                                active
                                                                    ? 'bg-white/15 text-white dark:bg-fc-canvas/15 dark:text-fc-canvas'
                                                                    : 'bg-fc-track text-fc-ink-muted',
                                                            )}
                                                        >
                                                            {count.toLocaleString(
                                                                'id-ID',
                                                            )}
                                                        </span>
                                                    )}
                                                    {showAlert && (
                                                        <>
                                                            <span
                                                                className={cn(
                                                                    'hide-menu size-2 shrink-0 rounded-full',
                                                                    active
                                                                        ? 'bg-white dark:bg-fc-canvas'
                                                                        : 'bg-fc-red',
                                                                )}
                                                                aria-hidden="true"
                                                            />
                                                            <span className="sr-only">
                                                                Ada tindak
                                                                lanjut
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                );
                            })}
                        </SidebarMenu>
                    </div>
                );
            })}
        </nav>
    );
}
