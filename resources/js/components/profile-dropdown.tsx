import { Link } from '@inertiajs/react';
import { LogOut } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export type ProfileLink = {
    label: string;
    icon: LucideIcon;
    href: string;
};

type ProfileUser = {
    name: string;
    email: string;
    initials: string;
    avatarUrl?: string | null;
};

type Props = {
    trigger: ReactElement;
    user: ProfileUser;
    links?: ProfileLink[];
    onSignOut?: () => void;
    align?: 'start' | 'center' | 'end';
};

const itemClass =
    'min-h-11 cursor-pointer gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-fc-ink focus:bg-fc-track focus:text-fc-ink';

const userInfoClass = 'flex items-center gap-3 px-3 py-2.5 font-normal';

const renderLinkItems = (items: ProfileLink[]) =>
    items.map(({ label, icon: Icon, href }) => (
        <DropdownMenuItem key={label} asChild className={itemClass}>
            <Link href={href} prefetch>
                <Icon
                    size={16}
                    className="shrink-0 text-fc-ink-muted"
                    aria-hidden="true"
                />
                <span>{label}</span>
            </Link>
        </DropdownMenuItem>
    ));

export function ProfileDropdown({
    trigger,
    user,
    links,
    onSignOut,
    align = 'end',
}: Props) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>

            <DropdownMenuContent
                className="w-72 rounded-xl border-fc-border bg-card p-1.5 text-fc-ink shadow-overlay"
                align={align}
                sideOffset={8}
            >
                <DropdownMenuGroup>
                    {/* Info pengguna */}
                    <DropdownMenuLabel className={userInfoClass}>
                        <Avatar className="size-9 shrink-0 rounded-full">
                            {user.avatarUrl ? (
                                <AvatarImage
                                    src={user.avatarUrl}
                                    alt={user.name}
                                />
                            ) : null}
                            <AvatarFallback className="bg-fc-primary text-[11px] font-semibold text-white dark:text-fc-canvas">
                                {user.initials}
                            </AvatarFallback>
                        </Avatar>

                        <div className="flex min-w-0 flex-col">
                            <span className="truncate text-[13px] font-semibold text-fc-ink">
                                {user.name}
                            </span>
                            <span className="truncate text-xs text-fc-ink-muted">
                                {user.email}
                            </span>
                        </div>
                    </DropdownMenuLabel>

                    {/* Tautan profil */}
                    {links && links.length > 0 && (
                        <>
                            <DropdownMenuSeparator className="bg-fc-border-soft" />
                            <DropdownMenuGroup>
                                {renderLinkItems(links)}
                            </DropdownMenuGroup>
                        </>
                    )}

                    {/* Keluar */}
                    {onSignOut && (
                        <>
                            <DropdownMenuSeparator className="bg-fc-border-soft" />
                            <DropdownMenuItem
                                className="min-h-11 cursor-pointer gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-fc-red-ink focus:bg-fc-red-tint focus:text-fc-red-ink"
                                onSelect={onSignOut}
                            >
                                <LogOut size={16} aria-hidden="true" />
                                <span>Keluar</span>
                            </DropdownMenuItem>
                        </>
                    )}
                </DropdownMenuGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
