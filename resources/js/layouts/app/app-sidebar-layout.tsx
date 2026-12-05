import type { ReactNode } from 'react';
import { AppContent } from '@/components/app-content';
import { AppMobileHeader } from '@/components/app-mobile-header';
import { AppMobileNav } from '@/components/app-mobile-nav';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItemType[];
}) {
    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent
                variant="sidebar"
                className="overflow-x-clip pb-[calc(72px+env(safe-area-inset-bottom))] md:pb-0"
            >
                <AppMobileHeader breadcrumbs={breadcrumbs} />
                <AppSidebarHeader
                    breadcrumbs={breadcrumbs}
                    className="hidden md:block"
                />
                {children}
            </AppContent>
            <AppMobileNav />
        </AppShell>
    );
}
