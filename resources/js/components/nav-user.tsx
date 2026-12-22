import { router, usePage } from '@inertiajs/react';
import { ChevronDown, Palette, ShieldCheck, User } from 'lucide-react';
import { ProfileDropdown } from '@/components/profile-dropdown';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    SidebarMenu,
    SidebarMenuItem,
    useSidebar,
} from '@/components/ui/sidebar';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { logout } from '@/routes';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { User as AuthUser } from '@/types/auth';

/**
 * Kartu akun di kaki sidebar — frame FigCraft menempatkan kartu info di
 * footer; identitas pengguna aktif dipakai di sini agar menu profil dan
 * keluar selalu dapat dijangkau dari sidebar (termasuk saat diciutkan).
 */
export function NavUser() {
    const { auth } = usePage().props as unknown as {
        auth: { user: AuthUser | null };
    };
    const user = auth.user;
    const getInitials = useInitials();
    const { state } = useSidebar();
    const isCollapsed = state === 'collapsed';

    if (!user) {
        return null;
    }

    const profileLinks = [
        { label: 'Profil Saya', icon: User, href: editProfile().url },
        { label: 'Keamanan', icon: ShieldCheck, href: editSecurity().url },
        { label: 'Tampilan', icon: Palette, href: editAppearance().url },
    ];

    const avatar = (
        <Avatar className="size-8 shrink-0 rounded-full">
            {user.avatar ? (
                <AvatarImage src={user.avatar} alt={user.name} />
            ) : null}
            <AvatarFallback className="bg-fc-primary text-[10px] font-semibold text-white dark:text-fc-canvas">
                {getInitials(user.name)}
            </AvatarFallback>
        </Avatar>
    );

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <ProfileDropdown
                    align="start"
                    trigger={
                        <button
                            type="button"
                            aria-label={`Menu pengguna — ${user.name}`}
                            title={isCollapsed ? 'Menu pengguna' : undefined}
                            className={cn(
                                'cursor-pointer transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 data-[state=open]:bg-fc-track',
                                isCollapsed
                                    ? 'flex size-11 items-center justify-center rounded-lg hover:bg-fc-track'
                                    : 'flex w-full items-center gap-2.5 rounded-[10px] border border-fc-border-soft bg-card p-2 text-left hover:bg-fc-track dark:bg-fc-panel',
                            )}
                        >
                            {avatar}
                            {!isCollapsed && (
                                <>
                                    <span className="grid min-w-0 flex-1 text-left">
                                        <span className="truncate text-[12.5px] leading-4 font-semibold text-fc-ink">
                                            {user.name}
                                        </span>
                                        <span className="truncate text-[11px] leading-4 text-fc-ink-muted">
                                            {user.email}
                                        </span>
                                    </span>
                                    <ChevronDown
                                        className="size-4 shrink-0 text-fc-ink-muted"
                                        aria-hidden="true"
                                    />
                                </>
                            )}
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
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
