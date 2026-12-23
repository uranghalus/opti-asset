import { router, usePage } from '@inertiajs/react';
import { Building2, Check, ChevronsUpDown, Info, Loader2 } from 'lucide-react';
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
 * Kartu identitas tenant aktif sekaligus switcher — frame FigCraft
 * "Tenant Switcher Card": kartu tint indigo berlabel "ORGANISASI AKTIF" +
 * baris logo, nama, chevron. `compact` merender pill ringkas di header
 * mobile. Saat sidebar diciutkan kartu menyusut jadi tombol inisial.
 */
export function TenantSelector({ compact = false }: { compact?: boolean }) {
    const page = usePage().props as unknown as PageProps;
    const currentTenant = page.tenant;
    const availableTenants = page.availableTenants ?? [];
    const [open, setOpen] = useState(false);
    const [switchingTo, setSwitchingTo] = useState<string | null>(null);
    const { state } = useSidebar();
    const getInitials = useInitials();
    const isCollapsed = !compact && state === 'collapsed';
    const initials = getInitials(currentTenant?.name ?? '') || 'OA';

    const handleSwitch = (tenantCode: string) => {
        if (currentTenant?.code === tenantCode) {
            setOpen(false);

            return;
        }

        setSwitchingTo(tenantCode);

        router.get(
            tenantSwitchSigned.url(tenantCode),
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setSwitchingTo(null);
                    setOpen(false);
                },
            },
        );
    };

    const triggerLabel = currentTenant
        ? `Ganti tenant — aktif: ${currentTenant.name}`
        : 'Pilih tenant';

    return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
            {compact ? (
                <DropdownMenuTrigger asChild>
                    <button
                        type="button"
                        aria-label={triggerLabel}
                        className="inline-flex h-11 max-w-full cursor-pointer items-center gap-1.5 rounded-full border border-fc-primary/10 bg-fc-primary-tint px-3.5 text-left transition-colors duration-150 outline-none hover:bg-fc-primary-tint/70 focus-visible:ring-2 focus-visible:ring-fc-primary/40 data-[state=open]:bg-fc-primary-tint/70"
                    >
                        <Building2
                            className="size-4 shrink-0 text-fc-primary"
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                        <span className="max-w-[132px] min-w-0 truncate text-[13px] leading-[18px] font-semibold text-fc-indigo-ink">
                            {currentTenant
                                ? currentTenant.name
                                : 'Pilih Tenant'}
                        </span>
                        <ChevronsUpDown
                            className="size-4 shrink-0 text-fc-indigo-ink/75"
                            aria-hidden="true"
                        />
                    </button>
                </DropdownMenuTrigger>
            ) : (
                <div
                    className={cn(
                        'rounded-[10px] border',
                        isCollapsed
                            ? 'border-transparent bg-transparent p-0'
                            : 'border-fc-primary/10 bg-fc-primary-tint p-3',
                    )}
                >
                    {!isCollapsed && (
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] leading-4 font-semibold tracking-[0.04em] text-fc-primary uppercase">
                                Organisasi Aktif
                            </span>
                            <Info
                                className="size-[15px] shrink-0 text-fc-primary/70"
                                aria-hidden="true"
                            />
                        </div>
                    )}

                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            aria-label={triggerLabel}
                            className={cn(
                                'flex cursor-pointer items-center gap-2.5 rounded-lg text-left transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 data-[state=open]:bg-white/40 dark:data-[state=open]:bg-white/5',
                                isCollapsed
                                    ? 'size-11 justify-center hover:bg-fc-track'
                                    : 'mt-1 min-h-11 w-full px-1 py-1 hover:bg-white/40 dark:hover:bg-white/5',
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
                            {!isCollapsed && (
                                <>
                                    <span className="min-w-0 flex-1 truncate text-[13px] leading-[18px] font-semibold text-fc-ink">
                                        {currentTenant
                                            ? currentTenant.name
                                            : 'Pilih Tenant'}
                                    </span>
                                    <ChevronsUpDown
                                        className="size-[18px] shrink-0 text-fc-primary/70"
                                        aria-hidden="true"
                                    />
                                </>
                            )}
                        </button>
                    </DropdownMenuTrigger>
                </div>
            )}

            <DropdownMenuContent
                align="start"
                sideOffset={8}
                className="w-72 max-w-[calc(100vw-2rem)] rounded-xl border-fc-border bg-card p-1.5 text-fc-ink shadow-overlay"
            >
                <DropdownMenuLabel className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold tracking-[0.04em] text-fc-ink-muted uppercase">
                    Tenant Tersedia
                </DropdownMenuLabel>

                {availableTenants.map((tenant) => {
                    const active = currentTenant?.code === tenant.code;
                    const switching = switchingTo === tenant.code;

                    return (
                        <DropdownMenuItem
                            key={tenant.id}
                            disabled={switchingTo !== null && !switching}
                            className={cn(
                                'flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] focus:bg-fc-track focus:text-fc-ink',
                                active &&
                                    'bg-fc-primary-tint font-semibold text-fc-indigo-ink focus:bg-fc-primary-tint focus:text-fc-indigo-ink',
                            )}
                            onClick={() => handleSwitch(tenant.code)}
                        >
                            <span
                                className={cn(
                                    'flex size-7 shrink-0 items-center justify-center rounded-md text-[10px] font-semibold uppercase',
                                    active
                                        ? 'bg-fc-primary text-white dark:text-fc-canvas'
                                        : 'bg-fc-track text-fc-ink-muted',
                                )}
                                aria-hidden="true"
                            >
                                {getInitials(tenant.name)}
                            </span>
                            <span className="min-w-0 flex-1 truncate">
                                {tenant.name}
                            </span>
                            {switching ? (
                                <Loader2
                                    className="size-3.5 shrink-0 animate-spin text-fc-primary"
                                    aria-hidden="true"
                                />
                            ) : active ? (
                                <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold">
                                    <Check
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                    Aktif
                                </span>
                            ) : null}
                        </DropdownMenuItem>
                    );
                })}

                {availableTenants.length === 0 && (
                    <div className="flex flex-col items-center gap-1.5 px-4 py-6 text-center">
                        <span
                            className="flex size-9 items-center justify-center rounded-full bg-fc-track text-fc-ink-muted"
                            aria-hidden="true"
                        >
                            <Building2 className="size-4" />
                        </span>
                        <span className="text-[13px] font-semibold text-fc-ink">
                            Tidak ada tenant tersedia
                        </span>
                        <span className="text-xs text-fc-ink-muted">
                            Hubungi administrator organisasi Anda.
                        </span>
                    </div>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
