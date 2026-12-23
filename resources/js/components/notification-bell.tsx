import { Bell } from 'lucide-react';
import { useState } from 'react';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

/**
 * Lonceng notifikasi — mengikuti token `fc-*` header. Isi popover jujur:
 * belum ada sumber notifikasi di backend, jadi tampil empty state tanpa data
 * contoh dan tanpa aksi mati. Target sentuh 36px di desktop, 44px di mobile.
 */
export function NotificationBell({
    variant = 'default',
}: {
    variant?: 'default' | 'mobile';
}) {
    const [open, setOpen] = useState(false);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-label="Notifikasi"
                    aria-expanded={open}
                    title={variant === 'mobile' ? undefined : 'Notifikasi'}
                    className={cn(
                        'flex shrink-0 cursor-pointer items-center justify-center text-fc-ink-muted transition-colors duration-150 outline-none hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/45 data-[state=open]:bg-fc-track data-[state=open]:text-fc-ink',
                        variant === 'mobile'
                            ? 'size-11 rounded-full'
                            : 'size-9 rounded-lg',
                    )}
                >
                    <Bell
                        className="size-[18px]"
                        strokeWidth={1.9}
                        aria-hidden="true"
                    />
                    <span className="sr-only">Notifikasi</span>
                </button>
            </PopoverTrigger>

            <PopoverContent
                align="end"
                sideOffset={8}
                className="w-80 max-w-[calc(100vw-2rem)] rounded-xl border-fc-border bg-card p-0 text-fc-ink shadow-overlay"
            >
                <div className="border-b border-fc-border-soft px-4 py-3">
                    <span className="text-[13px] leading-[18px] font-semibold text-fc-ink">
                        Notifikasi
                    </span>
                </div>

                {/* Empty state jujur — tidak ada data mock, tidak ada aksi mati */}
                <div className="flex flex-col items-center gap-1.5 px-6 py-9 text-center">
                    <span
                        className="flex size-10 items-center justify-center rounded-full bg-fc-track text-fc-ink-muted"
                        aria-hidden="true"
                    >
                        <Bell className="size-[18px]" strokeWidth={1.8} />
                    </span>
                    <p className="text-[13px] leading-[18px] font-semibold text-fc-ink">
                        Belum ada notifikasi
                    </p>
                    <p className="text-xs leading-4 text-fc-ink-muted">
                        Pemberitahuan tindak lanjut aset akan tampil di sini.
                    </p>
                </div>
            </PopoverContent>
        </Popover>
    );
}
