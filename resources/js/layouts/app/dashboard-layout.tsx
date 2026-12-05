import { usePage } from '@inertiajs/react';
import { isValidElement } from 'react';
import type { ReactNode } from 'react';
import AppSidebarLayout from '@/layouts/app/app-sidebar-layout';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

type PageLayoutMeta = {
    breadcrumbs?: BreadcrumbItemType[];
};

/**
 * Membaca metadata `breadcrumbs` dari static `Page.layout` (konvensi halaman:
 * `PageName.layout = { breadcrumbs: [...] }` atau fungsi yang menerima page props).
 */
function resolveBreadcrumbs(
    children: ReactNode,
    pageProps: Record<string, unknown>,
): BreadcrumbItemType[] {
    if (!isValidElement(children)) {
        return [];
    }

    const layout = (children.type as { layout?: unknown }).layout;

    if (!layout) {
        return [];
    }

    const meta = (
        typeof layout === 'function'
            ? (layout as (props: Record<string, unknown>) => PageLayoutMeta)(
                  pageProps,
              )
            : layout
    ) as PageLayoutMeta | null;

    return Array.isArray(meta?.breadcrumbs) ? meta.breadcrumbs : [];
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
    const { props } = usePage();
    const breadcrumbs = resolveBreadcrumbs(children, props);

    return (
        <AppSidebarLayout breadcrumbs={breadcrumbs}>
            {children}
        </AppSidebarLayout>
    );
}
