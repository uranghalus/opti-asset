import { Link, usePage } from '@inertiajs/react';
import {
    SidebarMenu,
    SidebarMenuItem,
    SidebarMenuButton,
    useSidebar,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import type { SidebarNavGroup, SidebarStats } from '@/types/navigation';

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
 * Warna label/ikon per kelompok, mengikuti frame FigCraft
 * (UTAMA indigo, SIKLUS HIDUP teal, MASTER & AUDIT violet). Kelompok tambahan
 * memakai sky dan netral agar hierarki tetap terbaca tanpa warna baru.
 */
const GROUP_ACCENTS: Record<string, { label: string; icon: string }> = {
    Utama: { label: 'text-fc-primary', icon: 'text-fc-primary' },
    'Siklus Hidup': { label: 'text-fc-teal-ink', icon: 'text-fc-teal' },
    'Master Data': { label: 'text-fc-violet', icon: 'text-fc-violet' },
    'Laporan & Audit': { label: 'text-fc-sky-ink', icon: 'text-fc-sky' },
    Pengaturan: { label: 'text-fc-ink-muted', icon: 'text-fc-ink-muted' },
};

const DEFAULT_ACCENT = {
    label: 'text-fc-ink-muted',
    icon: 'text-fc-ink-muted',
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
        <div className={cn('flex flex-col gap-4', className)}>
            {groups.map((group) => {
                const accent = GROUP_ACCENTS[group.title] ?? DEFAULT_ACCENT;

                return (
                    <div key={group.title}>
                        {/* Saat collapsed, judul tetap ada untuk screen reader */}
                        {!group.hideLabel &&
                            (isCollapse ? (
                                <span className="sr-only">{group.title}</span>
                            ) : (
                                <div
                                    className={cn(
                                        'flex h-7 items-center px-2 text-[11px] font-semibold tracking-[0.04em] uppercase',
                                        accent.label,
                                    )}
                                >
                                    {group.title}
                                </div>
                            ))}

                        <SidebarMenu className="mt-1 gap-1">
                            {group.items.map((item) => {
                                const active = isActiveRoute(item.url);
                                const count = item.countKey
                                    ? stats[item.countKey]
                                    : undefined;
                                const showAlert = item.alertKey
                                    ? stats[item.alertKey] > 0
                                    : false;

                                return (
                                    <SidebarMenuItem key={item.url}>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={active}
                                            tooltip={item.title}
                                            className={cn(
                                                'h-[38px] gap-3 rounded-lg px-3 transition-colors duration-150 group-data-[state=collapsed]:px-2',
                                                active
                                                    ? 'bg-fc-primary font-medium text-white hover:bg-fc-primary-hover hover:text-white data-[active=true]:bg-fc-primary data-[active=true]:text-white dark:text-fc-canvas dark:hover:text-fc-canvas dark:data-[active=true]:text-fc-canvas'
                                                    : 'text-fc-ink hover:bg-fc-track hover:text-fc-ink data-[active=true]:bg-fc-track',
                                            )}
                                        >
                                            <Link
                                                href={tenantUrl(item.url)}
                                                prefetch
                                            >
                                                <div className="flex w-full items-center gap-3">
                                                    {item.icon && (
                                                        <item.icon
                                                            className={cn(
                                                                'size-[19px] shrink-0',
                                                                active
                                                                    ? 'text-white dark:text-fc-canvas'
                                                                    : accent.icon,
                                                            )}
                                                        />
                                                    )}
                                                    <span
                                                        className={cn(
                                                            'hide-menu flex-1 text-[15px] leading-[22px] font-medium whitespace-nowrap',
                                                        )}
                                                    >
                                                        {item.title}
                                                    </span>
                                                    {count !== undefined && (
                                                        <span
                                                            className={cn(
                                                                'hide-menu shrink-0 text-xs font-medium tabular-nums',
                                                                active
                                                                    ? 'text-white/80 dark:text-fc-canvas/70'
                                                                    : 'text-fc-ink-muted',
                                                            )}
                                                        >
                                                            {count.toLocaleString(
                                                                'id-ID',
                                                            )}
                                                        </span>
                                                    )}
                                                    {showAlert && (
                                                        <span
                                                            className={cn(
                                                                'hide-menu size-2 shrink-0 rounded-full',
                                                                active
                                                                    ? 'bg-white dark:bg-fc-canvas'
                                                                    : 'bg-fc-red',
                                                            )}
                                                            aria-hidden="true"
                                                        />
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
        </div>
    );
}
