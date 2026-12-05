import { sidebarData } from '@/data/sidebar';
import type { BreadcrumbItem } from '@/types';

/**
 * Resolusi judul halaman untuk top bar (desktop & mobile) agar konsisten.
 *
 * Urutan prioritas:
 * 1. Judul breadcrumb terakhir (bila halaman mendefinisikan `layout.breadcrumbs`).
 * 2. Label menu sidebar yang cocok dengan path setelah prefiks tenant.
 * 3. Fallback "Dashboard".
 *
 * Dipakai `AppSidebarHeader` (desktop) dan `AppMobileHeader` (mobile) supaya
 * keduanya menampilkan judul halaman yang sama, mis. "Daftar Aset" — bukan
 * selalu "Dashboard".
 */
export function resolvePageTitle(
    breadcrumbs: BreadcrumbItem[],
    currentUrl: string,
): string {
    const lastCrumb = breadcrumbs.at(-1)?.title;

    if (lastCrumb) {
        return lastCrumb;
    }

    const segments = currentUrl.split('/').filter(Boolean);
    const path =
        segments.length > 1
            ? `/${segments.slice(1).join('/')}`
            : currentUrl || '/';

    const match = sidebarData.navGroups
        .flatMap((group) => group.items)
        .filter((item) => path === item.url || path.startsWith(`${item.url}/`))
        .sort((a, b) => b.url.length - a.url.length)[0];

    return match?.title ?? 'Dashboard';
}
