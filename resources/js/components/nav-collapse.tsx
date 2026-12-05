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
        <>
            {groups.map((group) => (
                <div key={group.title} className="mb-4 last:mb-0">
                    {/* Saat collapsed, judul tetap ada untuk screen reader */}
                    {!group.hideLabel &&
                        (isCollapse ? (
                            <span className="sr-only">{group.title}</span>
                        ) : (
                            <div className="mb-1.5 flex h-6 items-center px-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                {group.title}
                            </div>
                        ))}

                    <SidebarMenu className="gap-0.5">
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
                                            'h-9 gap-3 rounded-lg px-3 transition-colors duration-150 group-data-[state=collapsed]:px-2',
                                            active
                                                ? 'bg-primary font-medium text-primary-foreground shadow-sm hover:bg-primary/90 hover:text-primary-foreground data-[active=true]:bg-primary data-[active=true]:text-primary-foreground'
                                                : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                                            className,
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
                                                            'size-[18px] shrink-0',
                                                            active
                                                                ? 'text-primary-foreground'
                                                                : 'text-muted-foreground',
                                                        )}
                                                    />
                                                )}
                                                <span
                                                    className={cn(
                                                        'hide-menu flex-1 text-sm whitespace-nowrap',
                                                        active
                                                            ? 'font-medium'
                                                            : 'font-normal',
                                                    )}
                                                >
                                                    {item.title}
                                                </span>
                                                {count !== undefined && (
                                                    <span
                                                        className={cn(
                                                            'hide-menu shrink-0 text-xs font-medium tabular-nums',
                                                            active
                                                                ? 'text-primary-foreground/70'
                                                                : 'text-muted-foreground',
                                                        )}
                                                    >
                                                        {count.toLocaleString(
                                                            'id-ID',
                                                        )}
                                                    </span>
                                                )}
                                                {showAlert && (
                                                    <span
                                                        className="hide-menu size-2 shrink-0 rounded-full bg-warning"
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
            ))}
        </>
    );
}
