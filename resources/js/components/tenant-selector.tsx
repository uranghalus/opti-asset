import { router, usePage } from '@inertiajs/react';
import { Building2, ChevronsUpDown } from 'lucide-react';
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
 * Kartu identitas tenant aktif sekaligus switcher di header sidebar
 * (pola Stitch: avatar inisial + nama + status + chevron). `compact`
 * merender pill ringkas untuk header mobile.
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
            <DropdownMenuTrigger asChild>
                {compact ? (
                    <button
                        type="button"
                        aria-label={
                            currentTenant
                                ? `Ganti tenant — aktif: ${currentTenant.name}`
                                : 'Pilih tenant'
                        }
                        className="inline-flex max-w-full cursor-pointer items-center gap-1.5 self-start rounded-full bg-muted px-2 py-0.5 text-left transition-colors duration-150 outline-none hover:bg-accent focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent"
                    >
                        <span
                            className="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
                            aria-hidden="true"
                        >
                            <span className="text-[8px] font-bold tracking-wide">
                                {initials}
                            </span>
                        </span>
                        <span className="max-w-[112px] truncate text-[11px] leading-4 font-semibold text-foreground">
                            {currentTenant
                                ? currentTenant.name
                                : 'Pilih Tenant'}
                        </span>
                        <ChevronsUpDown
                            className="size-3.5 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                        />
                    </button>
                ) : (
                    <button
                        type="button"
                        aria-label={
                            currentTenant
                                ? `Ganti tenant — aktif: ${currentTenant.name}`
                                : 'Pilih tenant'
                        }
                        className={cn(
                            'flex w-full cursor-pointer items-center gap-2.5 rounded-lg text-left transition-colors duration-150 outline-none hover:bg-sidebar-accent focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-sidebar-accent',
                            isCollapsed ? 'justify-center p-1' : 'p-1.5',
                        )}
                    >
                        <span
                            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground ring-1 ring-primary/20"
                            aria-hidden="true"
                        >
                            <span className="text-[11px] font-bold tracking-wide">
                                {initials}
                            </span>
                        </span>
                        <span
                            className={cn(
                                'min-w-0 flex-1',
                                isCollapsed && 'hidden',
                            )}
                        >
                            <span className="block truncate text-sm leading-tight font-semibold text-sidebar-foreground">
                                {currentTenant
                                    ? currentTenant.name
                                    : 'Pilih Tenant'}
                            </span>
                            <span className="block truncate text-xs leading-tight text-muted-foreground">
                                {availableTenants.length > 1
                                    ? `${availableTenants.length} tenant tersedia`
                                    : 'Multi-Tenant • Aktif'}
                            </span>
                        </span>
                        <ChevronsUpDown
                            className={cn(
                                'size-[18px] shrink-0 text-muted-foreground',
                                isCollapsed && 'hidden',
                            )}
                            aria-hidden="true"
                        />
                    </button>
                )}
            </DropdownMenuTrigger>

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
                                    'bg-primary-muted text-primary focus:bg-primary-muted focus:text-primary',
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
                                        className="size-2 rounded-full bg-primary"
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
