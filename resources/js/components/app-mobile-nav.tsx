import { Link, usePage } from '@inertiajs/react';
import {
    ArrowLeftRight,
    Boxes,
    Home,
    LayoutGrid,
    ScanLine,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';
import { useCan } from '@/hooks/use-can';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes/tenant';
import { index as transfersIndex } from '@/routes/tenant/asset-transfers';
import {
    index as assetsIndex,
    scan as assetsScan,
} from '@/routes/tenant/assets';

type NavItem = {
    key: string;
    label: string;
    icon: LucideIcon;
    href: string | null;
    active: boolean;
    accent: string;
    scan?: boolean;
    permission?: string;
};

const pathOf = (url: string): string =>
    new URL(url, 'http://localhost').pathname;

const isWithin = (currentUrl: string, base: string): boolean =>
    currentUrl === base || currentUrl.startsWith(`${base}/`);

/**
 * Navigasi bawah mobile — frame FigCraft "Dashboard Mobile (390px)":
 * bar 68px dengan ikon 20px + label 11px berwarna per tujuan, dan aksi Scan
 * sebagai lingkaran indigo 48px di tengah. Hanya tampil di bawah `md`;
 * semua URL lewat Wayfinder.
 */
export function AppMobileNav() {
    const { can } = useCan();
    const { currentUrl } = useCurrentUrl();
    const { setOpenMobile } = useSidebar();
    const page = usePage().props as { tenant?: { code?: string } | null };
    const tenantCode = page.tenant?.code;

    const href = (
        route: (args: { tenant: string }) => { url: string },
    ): string | null => (tenantCode ? route({ tenant: tenantCode }).url : null);

    const dashboardHref = href(dashboard);
    const assetsHref = href(assetsIndex);
    const scanHref = href(assetsScan);
    const transfersHref = href(transfersIndex);

    const assetsPath = assetsHref ? pathOf(assetsHref) : null;
    const scanPath = scanHref ? pathOf(scanHref) : null;
    const transfersPath = transfersHref ? pathOf(transfersHref) : null;

    const items: NavItem[] = [
        {
            key: 'beranda',
            label: 'Beranda',
            icon: Home,
            href: dashboardHref,
            accent: 'text-fc-primary',
            active: dashboardHref
                ? currentUrl === pathOf(dashboardHref)
                : false,
        },
        {
            key: 'aset',
            label: 'Aset',
            icon: Boxes,
            href: assetsHref,
            accent: 'text-fc-teal-ink',
            permission: 'asset.view',
            active:
                assetsPath !== null &&
                isWithin(currentUrl, assetsPath) &&
                !(scanPath !== null && isWithin(currentUrl, scanPath)),
        },
        {
            key: 'scan',
            label: 'Scan',
            icon: ScanLine,
            href: scanHref,
            accent: 'text-fc-primary',
            permission: 'asset.view',
            active: scanPath !== null && isWithin(currentUrl, scanPath),
            scan: true,
        },
        {
            key: 'aktivitas',
            label: 'Aktivitas',
            icon: ArrowLeftRight,
            href: transfersHref,
            accent: 'text-fc-sky-ink',
            permission: 'asset.transfer.view',
            active:
                transfersPath !== null && isWithin(currentUrl, transfersPath),
        },
    ];

    const visibleItems = items.filter(
        (item) => !item.permission || can(item.permission),
    );
    const hasActiveTab = visibleItems.some((item) => item.active);

    const tabClass = (item: NavItem): string =>
        cn(
            'flex min-w-14 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] leading-none font-semibold transition-colors duration-150',
            item.scan ? 'h-[66px]' : 'h-[60px]',
            item.accent,
            item.active ? 'opacity-100' : 'opacity-75 hover:opacity-100',
        );

    return (
        <nav
            aria-label="Navigasi utama mobile"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-fc-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
        >
            <div className="flex h-[68px] items-center justify-around gap-1 px-3">
                {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const content = (
                        <>
                            {item.scan ? (
                                <span
                                    className={cn(
                                        'flex size-12 items-center justify-center rounded-full bg-fc-primary text-white transition-transform active:scale-95 dark:text-fc-canvas',
                                        item.active &&
                                            'ring-2 ring-fc-primary/30 ring-offset-2 ring-offset-card',
                                    )}
                                >
                                    <Icon
                                        className="size-6"
                                        strokeWidth={1.9}
                                        aria-hidden="true"
                                    />
                                </span>
                            ) : (
                                <Icon
                                    className="size-5"
                                    strokeWidth={item.active ? 2.2 : 1.8}
                                    aria-hidden="true"
                                />
                            )}
                            <span className="max-w-full truncate">
                                {item.label}
                            </span>
                        </>
                    );

                    if (!item.href) {
                        return (
                            <span
                                key={item.key}
                                aria-disabled="true"
                                className={cn(
                                    tabClass(item),
                                    'cursor-not-allowed opacity-40',
                                )}
                            >
                                {content}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={item.key}
                            href={item.href}
                            prefetch
                            aria-current={item.active ? 'page' : undefined}
                            className={tabClass(item)}
                        >
                            {content}
                        </Link>
                    );
                })}

                <button
                    type="button"
                    onClick={() => setOpenMobile(true)}
                    aria-label="Buka semua menu"
                    aria-current={!hasActiveTab ? 'page' : undefined}
                    className={cn(
                        'flex h-[60px] min-w-14 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] leading-none font-semibold text-fc-violet transition-colors duration-150',
                        hasActiveTab
                            ? 'opacity-75 hover:opacity-100'
                            : 'opacity-100',
                    )}
                >
                    <LayoutGrid
                        className="size-5"
                        strokeWidth={!hasActiveTab ? 2.2 : 1.8}
                        aria-hidden="true"
                    />
                    <span className="max-w-full truncate">Menu</span>
                </button>
            </div>
        </nav>
    );
}
