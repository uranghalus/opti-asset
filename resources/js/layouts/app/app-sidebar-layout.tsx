import type { ReactNode } from 'react';
import { AppContent } from '@/components/app-content';
import { AppMobileHeader } from '@/components/app-mobile-header';
import { AppMobileNav } from '@/components/app-mobile-nav';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { PageHeaderProvider } from '@/components/page-header-context';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

/**
 * Kerangka aplikasi — susunan frame FigCraft "Opti-Asset — Dashboard":
 * sidebar kiri 260px (desktop), header sticky 72px, header mobile 60px,
 * dan navigasi bawah mobile 68px. Semua chrome memakai token `fc-*`.
 */
export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItemType[];
}) {
    return (
        <PageHeaderProvider>
            <AppShell variant="sidebar">
                <a
                    href="#main-content"
                    className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:rounded-lg focus:bg-fc-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-overlay focus:ring-2 focus:ring-fc-primary/40 focus:outline-none dark:text-fc-canvas"
                >
                    Lewati ke konten utama
                </a>

                <AppSidebar />

                <AppContent variant="sidebar">
                    <AppMobileHeader />
                    <AppSidebarHeader
                        breadcrumbs={breadcrumbs}
                        className="hidden md:block"
                    />
                    {children}
                </AppContent>

                <AppMobileNav />
            </AppShell>
        </PageHeaderProvider>
    );
}
