import { Link, usePage } from '@inertiajs/react';
import { X } from 'lucide-react';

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

/**
 * Sidebar aplikasi — frame FigCraft "Aside - LEFT SIDEBAR (260px)":
 * brand header, kartu Tenant Switcher, navigasi bergrup, dan kartu akun
 * di kaki sidebar. Saat diciutkan menjadi rail ikon 64px; di layar kecil
 * dirender shadcn sebagai Sheet dengan tombol tutup di header.
 */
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
    const { isMobile, setOpenMobile } = useSidebar();

    return (
        <Sidebar
            collapsible="icon"
            side="left"
            className="border-r border-fc-border bg-fc-panel text-fc-ink"
        >
            <SidebarHeader className="gap-3 p-4 pb-0 group-data-[state=collapsed]:items-center group-data-[state=collapsed]:px-2">
                <div className="flex w-full min-w-0 items-center gap-2 group-data-[state=collapsed]:justify-center">
                    <Link
                        href={homeHref}
                        prefetch
                        aria-label="Opti-Asset — beranda"
                        className="flex min-w-0 items-center gap-2.5 rounded-lg outline-none group-data-[state=collapsed]:justify-center focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                    >
                        <span
                            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-primary text-white shadow-fc dark:text-fc-canvas"
                            aria-hidden="true"
                        >
                            <AppLogoIcon className="size-[18px] fill-current" />
                        </span>
                        <span className="hide-menu truncate font-jakarta text-[16px] leading-6 font-bold tracking-[-0.02em] text-fc-ink">
                            Opti-Asset
                        </span>
                    </Link>

                    {isMobile && (
                        <button
                            type="button"
                            onClick={() => setOpenMobile(false)}
                            aria-label="Tutup menu navigasi"
                            className="ml-auto flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-fc-ink-muted transition-colors duration-150 outline-none hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                        >
                            <X className="size-[18px]" aria-hidden="true" />
                        </button>
                    )}
                </div>

                <TenantSelector />
            </SidebarHeader>

            <SidebarContent className="no-scrollbar px-3 py-4 group-data-[state=collapsed]:px-2">
                <NavCollapse groups={sidebarData.navGroups} stats={stats} />
            </SidebarContent>

            <SidebarFooter className="border-t border-fc-border-soft p-3 group-data-[state=collapsed]:items-center group-data-[state=collapsed]:p-2">
                <NavUser />
            </SidebarFooter>

            <SidebarRail />
        </Sidebar>
    );
}
