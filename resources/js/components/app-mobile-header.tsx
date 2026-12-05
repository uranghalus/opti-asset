import { router, usePage } from '@inertiajs/react';
import { Palette, ShieldCheck, User } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { NotificationBell } from '@/components/notification-bell';
import { ProfileDropdown } from '@/components/profile-dropdown';
import { TenantSelector } from '@/components/tenant-selector';
import { ThemeToggle } from '@/components/theme-toggle';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { sidebarData } from '@/data/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useInitials } from '@/hooks/use-initials';
import { logout } from '@/routes';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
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
};

/**
 * Judul halaman untuk header mobile. Breadcrumb halaman dipakai lebih dulu;
 * jika tidak ada (mis. halaman pengaturan), cari label sidebar yang cocok
 * dengan path setelah prefiks tenant.
 */
function resolvePageTitle(
    breadcrumbs: BreadcrumbItemType[],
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

    return match?.title ?? 'Beranda';
}

/**
 * Header mobile gaya Stitch: logo + judul halaman + pill tenant, dengan
 * aksi tema, notifikasi, dan menu pengguna. Hanya tampil di bawah `md`.
 */
export function AppMobileHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const page = usePage();
    const { auth } = page.props as unknown as PageProps;
    const user = auth.user;
    const getInitials = useInitials();
    const { currentUrl } = useCurrentUrl();
    const pageTitle = resolvePageTitle(breadcrumbs, currentUrl);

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
        <header className="sticky top-0 z-30 border-b border-border bg-card pt-[env(safe-area-inset-top)] md:hidden">
            <div className="flex h-14 items-center justify-between gap-2 px-4">
                <div className="flex min-w-0 items-center gap-2">
                    <div
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-hero text-hero-foreground ring-1 ring-hero/20"
                        aria-hidden="true"
                    >
                        <AppLogoIcon className="size-4 fill-current" />
                    </div>

                    <div className="flex min-w-0 flex-col">
                        <span className="truncate text-[15px] leading-tight font-semibold text-foreground">
                            {pageTitle}
                        </span>
                        <TenantSelector compact />
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                    <ThemeToggle iconOnly />
                    <NotificationBell variant="mobile" />

                    {user && (
                        <ProfileDropdown
                            trigger={
                                <button
                                    aria-label="Menu pengguna"
                                    className="flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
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
                    )}
                </div>
            </div>
        </header>
    );
}
