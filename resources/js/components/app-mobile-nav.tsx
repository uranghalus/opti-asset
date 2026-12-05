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
    scan?: boolean;
    permission?: string;
};

const pathOf = (url: string): string =>
    new URL(url, 'http://localhost').pathname;

const isWithin = (currentUrl: string, base: string): boolean =>
    currentUrl === base || currentUrl.startsWith(`${base}/`);

/**
 * Navigasi bawah mobile gaya Stitch: Beranda, Aset, Scan (aksi tengah),
 * Aktivitas, dan Lainnya (membuka Sheet sidebar berisi seluruh menu).
 * Hanya tampil di bawah `md`; semua URL lewat Wayfinder.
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
            active: dashboardHref
                ? currentUrl === pathOf(dashboardHref)
                : false,
        },
        {
            key: 'aset',
            label: 'Aset',
            icon: Boxes,
            href: assetsHref,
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
            permission: 'asset.view',
            active: scanPath !== null && isWithin(currentUrl, scanPath),
            scan: true,
        },
        {
            key: 'aktivitas',
            label: 'Aktivitas',
            icon: ArrowLeftRight,
            href: transfersHref,
            permission: 'asset.transfer.view',
            active:
                transfersPath !== null && isWithin(currentUrl, transfersPath),
        },
    ];

    const visibleItems = items.filter(
        (item) => !item.permission || can(item.permission),
    );
    const hasActiveTab = visibleItems.some((item) => item.active);

    const tabClass = (active: boolean, scan: boolean): string =>
        cn(
            'flex min-h-12 min-w-14 flex-col items-center justify-center rounded-lg px-1 text-[11px] leading-none transition-colors duration-150',
            scan ? '-mt-4 gap-0.5' : 'gap-1',
            active
                ? 'font-semibold text-primary'
                : 'text-muted-foreground hover:text-foreground',
        );

    return (
        <nav
            aria-label="Navigasi utama mobile"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_12px_rgba(0,0,0,0.05)] md:hidden print:hidden"
        >
            <div className="flex h-[72px] items-center justify-around gap-1 px-2">
                {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const content = (
                        <>
                            {item.scan ? (
                                <span
                                    className={cn(
                                        'flex size-12 items-center justify-center rounded-xl bg-accent-brand text-accent-brand-ink shadow-[0_4px_12px_rgba(255,122,69,0.35)] transition-transform active:scale-95',
                                        item.active &&
                                            'ring-2 ring-accent-brand/30',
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
                                    className="size-[22px]"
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
                                    tabClass(false, Boolean(item.scan)),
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
                            className={tabClass(
                                item.active,
                                Boolean(item.scan),
                            )}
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
                    className={tabClass(!hasActiveTab, false)}
                >
                    <LayoutGrid
                        className="size-[22px]"
                        strokeWidth={!hasActiveTab ? 2.2 : 1.8}
                        aria-hidden="true"
                    />
                    <span className="max-w-full truncate">Lainnya</span>
                </button>
            </div>
        </nav>
    );
}
