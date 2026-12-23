import { Link, usePage } from '@inertiajs/react';
import {
    ArrowLeftRight,
    Boxes,
    LayoutDashboard,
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
    /** Latar + warna teks saat tab aktif (hue mengikuti perannya). */
    activeClass: string;
    /** Warna ikon saat tab tidak aktif. */
    iconClass: string;
    scan?: boolean;
    permission?: string;
};

const pathOf = (url: string): string =>
    new URL(url, 'http://localhost').pathname;

const isWithin = (currentUrl: string, base: string): boolean =>
    currentUrl === base || currentUrl.startsWith(`${base}/`);

/**
 * Navigasi bawah mobile — frame FigCraft "Navigasi Bawah Mobile":
 * bar 68px berisi lima tujuan (Dashboard, Aset, Scan sebagai lingkaran indigo
 * 48px di tengah, Aktivitas, Menu). Tab aktif ditandai `aria-current` +
 * latar tint sesuai perannya; tombol Menu membuka sheet sidebar.
 *
 * Catatan: frame menampilkan tab "Opname", tetapi halaman Stock Opname belum
 * ada di aplikasi (hanya endpoint backend). Tab keempat memakai modul nyata
 * "Aktivitas" (Mutasi Aset) agar tidak menjadi tautan mati.
 */
export function AppMobileNav() {
    const { can } = useCan();
    const { currentUrl } = useCurrentUrl();
    const { openMobile, setOpenMobile } = useSidebar();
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
            key: 'dashboard',
            label: 'Dashboard',
            icon: LayoutDashboard,
            href: dashboardHref,
            activeClass: 'bg-fc-primary-tint text-fc-indigo-ink',
            iconClass: 'text-fc-primary',
            active: dashboardHref
                ? currentUrl === pathOf(dashboardHref)
                : false,
        },
        {
            key: 'aset',
            label: 'Aset',
            icon: Boxes,
            href: assetsHref,
            activeClass: 'bg-fc-teal-tint text-fc-teal-ink',
            iconClass: 'text-fc-teal',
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
            activeClass: 'text-fc-indigo-ink',
            iconClass: 'text-white dark:text-fc-canvas',
            permission: 'asset.view',
            active: scanPath !== null && isWithin(currentUrl, scanPath),
            scan: true,
        },
        {
            key: 'aktivitas',
            label: 'Aktivitas',
            icon: ArrowLeftRight,
            href: transfersHref,
            activeClass: 'bg-fc-sky-tint text-fc-sky-deep',
            iconClass: 'text-fc-sky',
            permission: 'asset.transfer.view',
            active:
                transfersPath !== null && isWithin(currentUrl, transfersPath),
        },
    ];

    const visibleItems = items.filter(
        (item) => !item.permission || can(item.permission),
    );

    const tabClass = (item: NavItem): string =>
        cn(
            'group flex h-[60px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] leading-[14px] font-semibold tracking-[0.01em] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-card',
            item.scan && 'h-[66px]',
            item.active
                ? item.activeClass
                : 'text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
        );

    const tabContent = (item: NavItem) => {
        const Icon = item.icon;

        return (
            <>
                {item.scan ? (
                    <span
                        className={cn(
                            'flex size-12 items-center justify-center rounded-full bg-fc-primary text-white shadow-fab transition-transform duration-150 group-active:scale-95 dark:text-fc-canvas',
                            item.active &&
                                'ring-2 ring-fc-primary/35 ring-offset-2 ring-offset-card',
                        )}
                    >
                        <Icon
                            className={cn('size-6', item.iconClass)}
                            strokeWidth={1.9}
                            aria-hidden="true"
                        />
                    </span>
                ) : (
                    <Icon
                        className={cn(
                            'size-5 shrink-0 transition-colors duration-150',
                            item.active ? 'text-current' : item.iconClass,
                        )}
                        strokeWidth={item.active ? 2.2 : 1.8}
                        aria-hidden="true"
                    />
                )}
                <span className="max-w-full truncate">{item.label}</span>
            </>
        );
    };

    return (
        <nav
            aria-label="Navigasi utama mobile"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-fc-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
        >
            <div className="flex h-[68px] items-center gap-1 px-2">
                {visibleItems.map((item) => {
                    if (!item.href) {
                        return (
                            <span
                                key={item.key}
                                aria-disabled="true"
                                className={cn(
                                    tabClass(item),
                                    'cursor-not-allowed opacity-50',
                                )}
                            >
                                {tabContent(item)}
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
                            {tabContent(item)}
                        </Link>
                    );
                })}

                <button
                    type="button"
                    onClick={() => setOpenMobile(true)}
                    aria-label="Buka semua menu"
                    aria-haspopup="dialog"
                    aria-expanded={openMobile}
                    className={cn(
                        'group flex h-[60px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] leading-[14px] font-semibold tracking-[0.01em] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-violet/50 focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                        openMobile
                            ? 'bg-fc-violet-tint text-fc-violet-ink'
                            : 'text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
                    )}
                >
                    <LayoutGrid
                        className={cn(
                            'size-5 shrink-0 transition-colors duration-150',
                            openMobile ? 'text-current' : 'text-fc-violet-ink',
                        )}
                        strokeWidth={openMobile ? 2.2 : 1.8}
                        aria-hidden="true"
                    />
                    <span className="max-w-full truncate">Menu</span>
                </button>
            </div>
        </nav>
    );
}
