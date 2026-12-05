import { Link, usePage } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuItem,
    SidebarMenuButton,
    SidebarMenuSub,
    SidebarMenuSubItem,
    SidebarMenuSubButton,
} from '@/components/ui/sidebar';
import { useCan } from '@/hooks/use-can';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import type { SidebarNavGroup, SidebarNavItem } from '@/types/navigation';

export function NavMain({ groups = [] }: { groups: SidebarNavGroup[] }) {
    const { isCurrentUrl } = useCurrentUrl();
    const { can } = useCan();
    const { state } = useSidebar();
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

    const visibleGroups = groups
        .map((group) => ({
            ...group,
            items: group.items.filter((item) => {
                const permission = item.permission;

                return (
                    !permission ||
                    permission.actions.some((action) =>
                        can(`${permission.resource}.${action}`),
                    )
                );
            }),
        }))
        .filter((group) => group.items.length > 0);

    const isActiveRoute = (item: SidebarNavItem): boolean => {
        if (item.url && isCurrentUrl(tenantUrl(item.url))) {
            return true;
        }

        if (item.items) {
            return item.items.some(isActiveRoute);
        }

        return false;
    };

    // DESIGN.md v3 — nav item: baris 36px radius-md; aktif = primary-muted
    // + border + teks primary (bukan blok filled/gradient); hover = accent
    // polos tanpa lift/shadow.
    const activeItemStyles =
        'bg-primary-muted text-primary border border-primary-muted-border';
    const inactiveItemStyles =
        'text-muted-foreground hover:bg-accent hover:text-foreground';
    const itemBaseStyles =
        'group/nav-item relative h-9 w-full justify-start gap-2.5 rounded-md px-2.5 text-sm font-medium transition-colors duration-150 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0';

    const renderIcon = (icon: LucideIcon | undefined) => {
        if (!icon) {
            return null;
        }

        const Icon = icon;

        return (
            <Icon
                aria-hidden="true"
                className="size-4 shrink-0"
                strokeWidth={2}
            />
        );
    };

    const renderItemLink = (
        item: SidebarNavItem,
        href: string,
        active: boolean,
    ) => (
        <Link href={href} prefetch className="flex w-full items-center">
            {renderIcon(item.icon)}
            <span className="truncate text-sm font-medium group-data-[collapsible=icon]:hidden">
                {item.title}
            </span>
            {active && (
                <span
                    aria-hidden="true"
                    className="ml-auto size-1.5 rounded-full bg-primary group-data-[collapsible=icon]:hidden"
                />
            )}
        </Link>
    );

    const renderLeafItem = (item: SidebarNavItem, index: number) => {
        const href = tenantUrl(item.url);
        const active = isCurrentUrl(href);

        return (
            <SidebarMenuItem key={item.title ?? index}>
                <SidebarMenuButton
                    asChild
                    isActive={active}
                    tooltip={{ children: item.title }}
                    className={cn(
                        itemBaseStyles,
                        active ? activeItemStyles : inactiveItemStyles,
                    )}
                >
                    {renderItemLink(item, href, active)}
                </SidebarMenuButton>
            </SidebarMenuItem>
        );
    };

    const renderCollapsibleItem = (item: SidebarNavItem, index: number) => {
        const active = isActiveRoute(item);

        return (
            <SidebarMenuItem
                key={item.title ?? index}
                className="group/nav-sub"
            >
                <SidebarMenuSubButton
                    asChild
                    isActive={active}
                    className={cn(
                        itemBaseStyles,
                        active ? activeItemStyles : inactiveItemStyles,
                    )}
                >
                    {renderItemLink(item, item.url || '#', active)}
                </SidebarMenuSubButton>

                <SidebarMenuSub
                    className={cn(
                        'ml-4 border-l border-border pl-3',
                        isCollapse ? 'hidden' : '',
                    )}
                >
                    {item.items?.map((sub, subIndex) => {
                        const subHref = tenantUrl(sub.url);
                        const subActive = isCurrentUrl(subHref);

                        return (
                            <SidebarMenuSubItem key={sub.title ?? subIndex}>
                                <SidebarMenuSubButton
                                    asChild
                                    isActive={subActive}
                                    className={cn(
                                        'rounded-md px-2 py-1.5 text-sm font-medium transition-colors duration-150',
                                        subActive
                                            ? 'bg-primary-muted text-primary'
                                            : '',
                                    )}
                                >
                                    <Link
                                        href={subHref}
                                        prefetch
                                        className="block w-full"
                                    >
                                        <span className="truncate text-sm font-medium">
                                            {sub.title}
                                        </span>
                                    </Link>
                                </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                        );
                    })}
                </SidebarMenuSub>
            </SidebarMenuItem>
        );
    };

    const renderItem = (item: SidebarNavItem, index: number) => {
        const hasChildren = Array.isArray(item.items) && item.items.length > 0;

        if (!hasChildren) {
            return renderLeafItem(item, index);
        }

        return renderCollapsibleItem(item, index);
    };

    return (
        <>
            {visibleGroups.map((group, groupIndex) => (
                <SidebarGroup key={group.title} className="px-2.5 py-1">
                    <SidebarGroupLabel className="mt-2 mb-1.5 h-auto px-2.5 py-0 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        {group.title}
                    </SidebarGroupLabel>
                    <SidebarMenu className="space-y-1">
                        {group.items.map((item, index) =>
                            renderItem(item, index),
                        )}
                    </SidebarMenu>

                    {groupIndex < visibleGroups.length - 1 && (
                        <div className="mx-3 my-2 h-px bg-border" />
                    )}
                </SidebarGroup>
            ))}
        </>
    );
}
