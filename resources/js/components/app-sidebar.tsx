import { usePage } from '@inertiajs/react';

import { NavCollapse } from '@/components/nav-collapse';
import { NavUser } from '@/components/nav-user';
import { TenantSelector } from '@/components/tenant-selector';

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
} from '@/components/ui/sidebar';

import { sidebarData } from '@/data/sidebar';
import type { SidebarStats } from '@/types/navigation';

export function AppSidebar() {
    const page = usePage().props as {
        sidebarStats?: SidebarStats;
    };
    const stats = page.sidebarStats ?? {
        assetCount: 0,
        pendingTransfers: 0,
    };

    return (
        <Sidebar
            collapsible="icon"
            side="left"
            className="border-r border-border bg-sidebar"
        >
            <SidebarHeader className="border-b border-border p-3 group-data-[state=collapsed]:p-2">
                <TenantSelector />
            </SidebarHeader>

            <SidebarContent className="px-2 py-3">
                <NavCollapse groups={sidebarData.navGroups} stats={stats} />
            </SidebarContent>

            <SidebarFooter className="p-2">
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
