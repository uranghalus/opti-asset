import { Link, router, usePage } from '@inertiajs/react';
import {
    ChevronDown,
    Palette,
    PanelLeftClose,
    PanelLeftOpen,
    Plus,
    ShieldCheck,
    User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { GlobalSearch } from '@/components/global-search';
import { NotificationBell } from '@/components/notification-bell';
import {
    usePageHeaderMeta,
} from '@/components/page-header-context';
import { ProfileDropdown } from '@/components/profile-dropdown';
import { ThemeToggle } from '@/components/theme-toggle';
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
import { create as createAsset } from '@/routes/tenant/assets';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';
import type { User as AuthUser } from '@/types/auth';

type PageProps = {
    auth: {
        user: AuthUser | null;
    };
    tenant?: {
        code?: string;
        name?: string;
    } | null;
    roles?: string[];
};

/**
 * Label peran yang ramah dibaca untuk badge pengguna di header. Urutan array
 * menentukan prioritas bila pengguna memiliki lebih dari satu peran.
 */
const ROLE_PRIORITY = [
    'super-admin',
    'administrator',
    'manager',
    'staff-asset',
    'akunting',
    'guest',
] as const;

const ROLE_LABELS: Record<string, string> = {
    'super-admin': 'Super Admin',
    administrator: 'Admin Aset',
    manager: 'Manajer Aset',
    'staff-asset': 'Staf Aset',
    akunting: 'Akunting',
    guest: 'Tamu',
};

function resolveRoleLabel(roles?: string[]): string | null {
    if (!roles?.length) {
        return null;
    }

    const matched = ROLE_PRIORITY.find((role) => roles.includes(role));

    return matched ? ROLE_LABELS[matched] : null;
}

/**
 * Top bar desktop — frame FigCraft "Header - STICKY TOP HEADER":
 * judul halaman di kiri, lalu satu klaster aksi di kanan: pencarian global,
 * CTA indigo "Tambah Aset", pemilih tema pill amber, notifikasi, dan blok
 * pengguna (badge peran + avatar). Sticky 72px dengan bayangan saat digulir.
 *
 * Hanya tampil pada `md` ke atas; di bawahnya `AppMobileHeader` yang tampil.
 * Judul halaman memakai `resolvePageTitle` (breadcrumb terakhir → label menu
 * sidebar → "Dashboard") agar konsisten dengan header mobile.
 */
export function AppSidebarHeader({
    breadcrumbs = [],
    className,
}: {
    breadcrumbs?: BreadcrumbItemType[];
    className?: string;
}) {
    const { toggleSidebar, open } = useSidebar();
    const page = usePage();
    const { auth, tenant, roles } = page.props as unknown as PageProps;
    const user = auth.user;
    const getInitials = useInitials();
    const can = useCan();
    const canCreateAsset = can.can('asset.create');
    const { currentUrl } = useCurrentUrl();
    const [scrolled, setScrolled] = useState(false);

    const pageTitle = resolvePageTitle(breadcrumbs, currentUrl);
    const roleLabel = resolveRoleLabel(roles);
    const headerMeta = usePageHeaderMeta();
    const hasCustomHeader = headerMeta !== null;

    // Bayangan sticky saat halaman digulir. Dependensi `page.url` untuk cek
    // ulang setelah navigasi Inertia karena posisi scroll direset tanpa
    // memicu event scroll.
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

    const userTriggerLabel = user
        ? `Menu pengguna — ${user.name}${roleLabel ? ` (${roleLabel})` : ''}`
        : 'Menu pengguna';

    return (
        <header
            data-scrolled={scrolled}
            aria-label="Bilah atas aplikasi"
            className={cn(
                'sticky top-0 z-30 border-b border-fc-border bg-card transition-shadow duration-150 data-[scrolled=true]:shadow-sticky',
                className,
            )}
        >
            <div className="flex h-[72px] items-center gap-2.5 px-5 xl:gap-3 xl:px-6">
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-9 min-h-9 min-w-9 shrink-0 cursor-pointer rounded-lg text-fc-ink-muted transition-colors duration-150 outline-none hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/45"
                    onClick={toggleSidebar}
                    aria-expanded={open}
                    aria-label={open ? 'Ciutkan sidebar' : 'Buka sidebar'}
                    title={
                        open
                            ? 'Ciutkan sidebar (Ctrl+B)'
                            : 'Buka sidebar (Ctrl+B)'
                    }
                >
                    {open ? (
                        <PanelLeftClose
                            className="size-[18px]"
                            strokeWidth={1.9}
                            aria-hidden="true"
                        />
                    ) : (
                        <PanelLeftOpen
                            className="size-[18px]"
                            strokeWidth={1.9}
                            aria-hidden="true"
                        />
                    )}
                </Button>

                {hasCustomHeader ? (
                    <>
                        <span className="min-w-0 flex-1 truncate font-jakarta text-[16px] leading-5 font-semibold tracking-[-0.015em] text-fc-ink lg:hidden">
                            {pageTitle}
                        </span>
                        <div className="hidden min-w-0 flex-1 flex-col justify-center lg:flex">
                            <div className="flex min-w-0 items-center gap-2">
                                <h1 className="truncate font-jakarta text-[20px] leading-7 font-semibold tracking-[-0.5px] text-fc-ink xl:text-[22px]">
                                    {headerMeta.title}
                                </h1>
                                {headerMeta.tag ? (
                                    <span className="inline-flex h-[22px] shrink-0 items-center rounded-md bg-fc-teal-tint px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-teal-ink">
                                        {headerMeta.tag}
                                    </span>
                                ) : null}
                            </div>
                            {headerMeta.subtitle ? (
                                <p className="truncate text-[13px] leading-[18px] text-fc-ink-muted">
                                    {headerMeta.subtitle}
                                </p>
                            ) : null}
                        </div>
                    </>
                ) : (
                    <span className="min-w-0 flex-1 truncate font-jakarta text-[16px] leading-5 font-semibold tracking-[-0.015em] text-fc-ink">
                        {pageTitle}
                    </span>
                )}

                <div className="flex shrink-0 items-center gap-1.5 xl:gap-2.5">
                    <GlobalSearch barClassName="lg:w-[200px] xl:w-[240px] 2xl:w-[300px]" />

                    {hasCustomHeader ? (
                        headerMeta.action ? (
                            <button
                                type="button"
                                onClick={headerMeta.action.onClick}
                                aria-label={headerMeta.action.label}
                                title={headerMeta.action.label}
                                className={cn(
                                    'hidden h-9 min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold shadow-none transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/45 lg:inline-flex xl:px-4',
                                    headerMeta.action.tone === 'teal'
                                        ? 'bg-fc-teal-ink text-white hover:bg-fc-teal dark:bg-fc-teal dark:text-fc-canvas dark:hover:bg-fc-teal-ink'
                                        : 'bg-fc-primary text-white hover:bg-fc-primary-hover dark:text-fc-canvas',
                                )}
                            >
                                {headerMeta.action.icon ?? (
                                    <Plus
                                        className="size-[18px] shrink-0"
                                        strokeWidth={2.2}
                                        aria-hidden="true"
                                    />
                                )}
                                <span className="hidden xl:inline">
                                    {headerMeta.action.label}
                                </span>
                            </button>
                        ) : null
                    ) : canCreateAsset && tenant?.code ? (
                        <Button
                            asChild
                            className="h-9 min-h-9 shrink-0 gap-1.5 rounded-lg bg-fc-primary px-2.5 text-[13px] font-semibold text-white shadow-none hover:bg-fc-primary-hover focus-visible:ring-2 focus-visible:ring-fc-primary/45 xl:px-4 dark:text-fc-canvas"
                        >
                            <Link
                                href={createAsset.url({
                                    tenant: tenant.code,
                                })}
                                prefetch
                                aria-label="Tambah Aset"
                                title="Tambah Aset"
                            >
                                <Plus
                                    className="size-[18px] shrink-0"
                                    strokeWidth={2.2}
                                    aria-hidden="true"
                                />
                                <span className="hidden xl:inline">
                                    Tambah Aset
                                </span>
                            </Link>
                        </Button>
                    ) : null}

                    <ThemeToggle />
                    <NotificationBell />

                    {user ? (
                        <ProfileDropdown
                            trigger={
                                <button
                                    type="button"
                                    aria-label={userTriggerLabel}
                                    className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border-l border-fc-border-soft pr-1 pl-3 text-left transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-2 focus-visible:ring-fc-primary/45"
                                >
                                    {roleLabel ? (
                                        <span className="hidden max-w-[96px] truncate text-[13px] leading-[18px] font-semibold text-fc-ink xl:inline">
                                            {roleLabel}
                                        </span>
                                    ) : null}
                                    <Avatar className="size-8 shrink-0 rounded-full">
                                        {user.avatar ? (
                                            <AvatarImage
                                                src={user.avatar}
                                                alt={user.name}
                                            />
                                        ) : null}
                                        <AvatarFallback className="bg-fc-primary text-[11px] font-semibold text-white dark:text-fc-canvas">
                                            {getInitials(user.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <ChevronDown
                                        className="hidden size-4 shrink-0 text-fc-ink-muted xl:block"
                                        aria-hidden="true"
                                    />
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
            </div>
        </header>
    );
}
