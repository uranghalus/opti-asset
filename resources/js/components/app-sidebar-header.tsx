import { Link, router, usePage } from '@inertiajs/react';
import { Palette, PanelLeft, ScanLine, ShieldCheck, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { NotificationBell } from '@/components/notification-bell';
import { ProfileDropdown } from '@/components/profile-dropdown';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useSidebar } from '@/components/ui/sidebar';
import { useCan } from '@/hooks/use-can';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useInitials } from '@/hooks/use-initials';
import { resolvePageTitle } from '@/lib/page-title';
import { cn } from '@/lib/utils';
import { logout } from '@/routes';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import { scan } from '@/routes/tenant/assets';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';
import type { User as AuthUser } from '@/types/auth';
import { SearchBar } from './search-bar';
import { SearchDialog } from './search-dialog';
import { ThemeToggle } from './theme-toggle';

type PageProps = {
    auth: {
        user: AuthUser | null;
    };
    tenant?: {
        code?: string;
        name?: string;
    } | null;
};

/**
 * Top bar desktop gaya Stitch:
 * - kiri: trigger sidebar, lalu konteks halaman "Tenant / Judul Halaman"
 *   (mis. "Tenant A Demo / Daftar Aset"). Judul diambil dari breadcrumb
 *   halaman atau label menu sidebar — bukan selalu "Dashboard".
 * - kanan: pencarian, aksi Scan Aset, pemilih tema, notifikasi, menu pengguna.
 *
 * Hanya tampil pada `md` ke atas; di bawahnya `AppMobileHeader` yang tampil.
 */
export function AppSidebarHeader({
    breadcrumbs = [],
    className,
}: {
    breadcrumbs?: BreadcrumbItemType[];
    className?: string;
}) {
    const { toggleSidebar } = useSidebar();
    const page = usePage();
    const { auth, tenant } = page.props as unknown as PageProps;
    const user = auth.user;
    const getInitials = useInitials();
    const can = useCan();
    const canScan = can.can('asset.view');
    const { currentUrl } = useCurrentUrl();
    const [scrolled, setScrolled] = useState(false);

    const pageTitle = resolvePageTitle(breadcrumbs, currentUrl);

    // Bayangan sticky saat halaman digulir (DESIGN.md — Top Bar).
    // Dependensi `page.url` untuk cek ulang setelah navigasi Inertia karena
    // posisi scroll direset tanpa memicu event scroll.
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 0);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    }, [page.url]);

    const profileLinks = [
        {
            label: 'Profil Saya',
            icon: User,
            href: editProfile().url,
        },
        {
            label: 'Keamanan',
            icon: ShieldCheck,
            href: editSecurity().url,
        },
        {
            label: 'Tampilan',
            icon: Palette,
            href: editAppearance().url,
        },
    ];

    return (
        <header
            data-scrolled={scrolled}
            className={cn(
                'sticky top-0 z-30 border-b border-border bg-card data-[scrolled=true]:shadow-sticky',
                className,
            )}
        >
            <div className="flex h-16 items-center gap-2 px-4">
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-9 shrink-0 cursor-pointer rounded-lg transition-colors duration-150 hover:bg-accent"
                    onClick={toggleSidebar}
                    aria-label="Buka menu navigasi"
                >
                    <PanelLeft className="size-5" />
                </Button>

                {/* Konteks halaman gaya Stitch: "Tenant / Judul Halaman" */}
                <div className="flex min-w-0 items-center gap-1.5 text-sm">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-hero text-hero-foreground ring-1 ring-hero/20">
                        <AppLogoIcon className="size-5 fill-current" />
                    </div>
                    {tenant?.name ? (
                        <>
                            <span className="hidden max-w-40 truncate text-muted-foreground lg:inline">
                                {tenant.name}
                            </span>
                            <span
                                className="hidden text-muted-foreground/60 lg:inline"
                                aria-hidden="true"
                            >
                                /
                            </span>
                        </>
                    ) : null}
                    <span className="min-w-0 truncate font-semibold text-foreground">
                        {pageTitle}
                    </span>
                </div>

                <div className="flex-1" />

                {/* Entry search mobile/tablet: ikon dialog */}
                <div className="lg:hidden">
                    <SearchDialog />
                </div>

                <div className="hidden lg:block">
                    <SearchBar className="lg:w-56 lg:flex-none xl:w-64" />
                </div>

                {canScan && tenant?.code ? (
                    <Button
                        asChild
                        variant="brand"
                        className="hidden h-9 min-h-9 gap-2 rounded-lg px-3 shadow-none xl:inline-flex"
                    >
                        <Link href={scan.url({ tenant: tenant.code })}>
                            <ScanLine className="size-[18px]" />
                            Scan Aset
                        </Link>
                    </Button>
                ) : null}

                <ThemeToggle />
                <NotificationBell />

                {user ? (
                    <ProfileDropdown
                        trigger={
                            <button
                                aria-label="Menu pengguna"
                                className="flex h-10 max-w-full cursor-pointer items-center gap-2 rounded-lg px-1.5 transition-colors duration-150 outline-none hover:bg-accent focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:h-9"
                            >
                                <Avatar className="size-8 rounded-full">
                                    {user.avatar ? (
                                        <AvatarImage
                                            src={user.avatar}
                                            alt={user.name}
                                        />
                                    ) : null}
                                    <AvatarFallback>
                                        {getInitials(user.name)}
                                    </AvatarFallback>
                                </Avatar>
                                <span className="hidden max-w-36 truncate text-sm font-medium text-foreground xl:block">
                                    {user.name}
                                </span>
                            </button>
                        }
                        user={{
                            name: user.name,
                            email: user.email,
                            initials: getInitials(user.name),
                            avatarUrl: user.avatar ?? null,
                        }}
                        links={profileLinks}
                        onSignOut={() => router.post(logout.url())}
                    />
                ) : null}
            </div>
        </header>
    );
}
