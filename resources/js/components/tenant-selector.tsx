import { router, usePage } from '@inertiajs/react';
import { Building2, ChevronsUpDown, Info } from 'lucide-react';
import { useState } from 'react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSidebar } from '@/components/ui/sidebar';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { signed as tenantSwitchSigned } from '@/routes/tenant/switch';

type Tenant = {
    id: string;
    code: string;
    name: string;
    is_active: boolean;
};

type PageProps = {
    tenant?: Tenant | null;
    availableTenants: Tenant[];
    auth: {
        user?: {
            roles?: string[];
        };
    };
};

/**
 * Kartu identitas tenant aktif sekaligus switcher (frame FigCraft:
 * kartu tint indigo berlabel "ORGANISASI AKTIF" + baris nama + chevron).
 * `compact` merender pill ringkas untuk header mobile.
 */
export function TenantSelector({ compact = false }: { compact?: boolean }) {
    const page = usePage().props as unknown as PageProps;
    const currentTenant = page.tenant;
    const availableTenants = page.availableTenants ?? [];
    const [open, setOpen] = useState(false);
    const { state } = useSidebar();
    const getInitials = useInitials();
    const isCollapsed = !compact && state === 'collapsed';
    const initials = getInitials(currentTenant?.name ?? '') || 'OA';

    const handleSwitch = (tenantCode: string) => {
        if (currentTenant?.code === tenantCode) {
            setOpen(false);

            return;
        }

        router.get(
            tenantSwitchSigned.url(tenantCode),
            {},
            {
                preserveScroll: true,
                onFinish: () => setOpen(false),
            },
        );
    };

    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            {compact ? (
                <DropdownMenuTrigger asChild>
                    <button
                        type="button"
                        aria-label={
                            currentTenant
                                ? `Ganti tenant — aktif: ${currentTenant.name}`
                                : 'Pilih tenant'
                        }
                        className="inline-flex h-7 max-w-full cursor-pointer items-center gap-1.5 rounded-full border border-fc-primary/10 bg-fc-primary-tint px-3 text-left transition-colors duration-150 outline-none hover:bg-fc-primary-tint/70 focus-visible:ring-2 focus-visible:ring-fc-primary/40 data-[state=open]:bg-fc-primary-tint/70"
                    >
                        <span
                            className="flex size-4 shrink-0 items-center justify-center rounded-full bg-fc-primary text-white dark:text-fc-canvas"
                            aria-hidden="true"
                        >
                            <Building2 className="size-2.5" strokeWidth={2.4} />
                        </span>
                        <span className="max-w-[132px] truncate text-[13px] leading-[18px] font-semibold text-fc-ink">
                            {currentTenant
                                ? currentTenant.name
                                : 'Pilih Tenant'}
                        </span>
                        <ChevronsUpDown
                            className="size-4 shrink-0 text-fc-primary/80"
                            aria-hidden="true"
                        />
                    </button>
                </DropdownMenuTrigger>
            ) : (
                <div
                    className={cn(
                        'rounded-[10px] border border-fc-primary/10 bg-fc-primary-tint',
                        isCollapsed ? 'p-1.5' : 'p-3',
                    )}
                >
                    {!isCollapsed && (
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] leading-[14px] font-semibold tracking-[0.04em] text-fc-primary uppercase">
                                Organisasi Aktif
                            </span>
                            <Info
                                className="size-[15px] shrink-0 text-fc-primary/80"
                                aria-hidden="true"
                            />
                        </div>
                    )}

                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            aria-label={
                                currentTenant
                                    ? `Ganti tenant — aktif: ${currentTenant.name}`
                                    : 'Pilih tenant'
                            }
                            className={cn(
                                'flex w-full cursor-pointer items-center gap-2 rounded-md text-left transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 data-[state=open]:bg-white/40 dark:data-[state=open]:bg-white/5',
                                isCollapsed
                                    ? 'justify-center'
                                    : 'mt-1 hover:bg-white/40 dark:hover:bg-white/5',
                            )}
                        >
                            <span
                                className="flex size-7 shrink-0 items-center justify-center rounded-md bg-fc-primary text-white ring-1 ring-fc-primary/20 dark:text-fc-canvas"
                                aria-hidden="true"
                            >
                                <span className="text-[10px] leading-none font-bold tracking-wide">
                                    {initials}
                                </span>
                            </span>
                            <span
                                className={cn(
                                    'min-w-0 flex-1 truncate text-[13px] leading-[18px] font-semibold text-fc-ink',
                                    isCollapsed && 'hidden',
                                )}
                            >
                                {currentTenant
                                    ? currentTenant.name
                                    : 'Pilih Tenant'}
                            </span>
                            <ChevronsUpDown
                                className={cn(
                                    'size-[18px] shrink-0 text-fc-primary/80',
                                    isCollapsed && 'hidden',
                                )}
                                aria-hidden="true"
                            />
                        </button>
                    </DropdownMenuTrigger>
                </div>
            )}

            <DropdownMenuContent
                align="start"
                sideOffset={8}
                className="w-72 p-0 shadow-overlay"
            >
                <DropdownMenuLabel className="px-4 py-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Tenant Tersedia
                </DropdownMenuLabel>

                {availableTenants.map((tenant) => {
                    const active = currentTenant?.code === tenant.code;

                    return (
                        <DropdownMenuItem
                            key={tenant.id}
                            className={cn(
                                'flex min-h-[44px] cursor-pointer items-center gap-2 px-4 py-2 text-sm',
                                active &&
                                    'bg-fc-primary-tint text-fc-primary focus:bg-fc-primary-tint focus:text-fc-primary',
                            )}
                            onClick={() => handleSwitch(tenant.code)}
                        >
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-[10px] font-semibold text-muted-foreground uppercase">
                                {getInitials(tenant.name)}
                            </span>
                            <span className="min-w-0 flex-1 truncate">
                                {tenant.name}
                            </span>
                            {active && (
                                <span className="flex shrink-0 items-center gap-1 text-xs">
                                    <span
                                        className="size-2 rounded-full bg-fc-primary"
                                        aria-hidden="true"
                                    />
                                    Aktif
                                </span>
                            )}
                        </DropdownMenuItem>
                    );
                })}

                {availableTenants.length === 0 && (
                    <div className="flex flex-col items-center gap-2 px-4 py-6 text-center text-sm text-muted-foreground">
                        <Building2
                            className="size-5 text-muted-foreground"
                            aria-hidden="true"
                        />
                        Tidak ada tenant tersedia
                    </div>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
