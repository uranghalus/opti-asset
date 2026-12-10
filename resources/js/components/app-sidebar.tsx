import { Link, usePage } from '@inertiajs/react';
import { PanelLeft } from 'lucide-react';

import AppLogoIcon from '@/components/app-logo-icon';
import { NavCollapse } from '@/components/nav-collapse';
import { NavUser } from '@/components/nav-user';
import { TenantSelector } from '@/components/tenant-selector';

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarRail,
    useSidebar,
} from '@/components/ui/sidebar';

import { sidebarData } from '@/data/sidebar';
import { dashboard } from '@/routes/tenant';
import type { SidebarStats } from '@/types/navigation';

export function AppSidebar() {
    const page = usePage().props as {
        sidebarStats?: SidebarStats;
        tenant?: { code?: string } | null;
    };
    const stats = page.sidebarStats ?? {
        assetCount: 0,
        pendingTransfers: 0,
    };
    const tenantCode = page.tenant?.code;
    const homeHref = tenantCode ? dashboard({ tenant: tenantCode }).url : '/';
    const { toggleSidebar } = useSidebar();

    return (
        <Sidebar
            collapsible="icon"
            side="left"
            className="border-r border-fc-border bg-sidebar"
        >
            {/* Brand header — frame FigCraft: Aside LEFT SIDEBAR (260px) */}
            <SidebarHeader className="gap-4 p-4 pb-0 group-data-[state=collapsed]:items-center group-data-[state=collapsed]:p-2">
                <div className="flex w-full items-center justify-between gap-2 group-data-[state=collapsed]:justify-center">
                    <Link
                        href={homeHref}
                        prefetch
                        className="flex min-w-0 items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                        aria-label="Opti-Asset — beranda"
                    >
                        <span
                            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-primary text-white dark:text-fc-canvas"
                            aria-hidden="true"
                        >
                            <AppLogoIcon className="size-[18px] fill-current" />
                        </span>
                        <span className="hide-menu truncate font-jakarta text-base leading-[22px] font-semibold text-fc-ink">
                            Opti-Asset
                        </span>
                    </Link>

                    <button
                        type="button"
                        onClick={toggleSidebar}
                        aria-label="Ciutkan sidebar"
                        title="Ciutkan sidebar"
                        className="hidden size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-fc-ink-muted transition-colors duration-150 outline-none group-data-[state=collapsed]:hidden hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 md:flex"
                    >
                        <PanelLeft className="size-[18px]" aria-hidden="true" />
                    </button>
                </div>

                <TenantSelector />
            </SidebarHeader>

            <SidebarContent className="px-4 py-4 group-data-[state=collapsed]:px-2">
                <NavCollapse groups={sidebarData.navGroups} stats={stats} />
            </SidebarContent>

            {/* Bottom card — FigCraft memakai kartu panduan; di sini identitas
                pengguna aktif karena tidak ada rute dokumentasi. */}
            <SidebarFooter className="border-t border-fc-border-soft p-4 pt-3 group-data-[state=collapsed]:items-center group-data-[state=collapsed]:p-2">
                <NavUser />
            </SidebarFooter>

            <SidebarRail />
        </Sidebar>
    );
}
