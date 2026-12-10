import { Link } from '@inertiajs/react';
import { ArrowRight, CircleAlert, ListChecks } from 'lucide-react';
import { cn } from '@/lib/utils';
import { show as assetShow } from '@/routes/tenant/assets';
import type { PriorityItem } from './register-types';

/**
 * Daftar "Prioritas Hari Ini" (Figcraft mobile) — aset rusak berat dan
 * garansi yang sudah lewat tempo, diurutkan dari yang paling mendesak.
 * Semua baris berasal dari payload nyata `priority_items`.
 */
export function PriorityList({
    items,
    tenantCode,
    className,
}: {
    items: PriorityItem[];
    tenantCode: string | null;
    className?: string;
}) {
    return (
        <section
            aria-labelledby="priority-title"
            className={cn(
                'flex flex-col gap-3 rounded-xl border border-fc-border bg-fc-panel p-4 shadow-fc',
                className,
            )}
        >
            <div className="flex items-center gap-2">
                <ListChecks aria-hidden="true" className="size-4 text-fc-red" />
                <h3
                    id="priority-title"
                    className="font-jakarta text-[13px] font-bold tracking-tight text-fc-ink"
                >
                    Prioritas Hari Ini
                </h3>
            </div>

            {items.length === 0 ? (
                <p className="rounded-lg border border-dashed border-fc-border bg-fc-canvas/60 px-3 py-6 text-center text-[12px] text-fc-ink-muted">
                    Tidak ada prioritas mendesak hari ini.
                </p>
            ) : (
                <ul className="flex flex-col divide-y divide-fc-border-soft">
                    {items.map((item) => {
                        const href = tenantCode
                            ? assetShow({
                                  tenant: tenantCode,
                                  asset: item.id,
                              }).url
                            : null;

                        const content = (
                            <>
                                <span
                                    className={cn(
                                        'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full',
                                        item.tone === 'danger'
                                            ? 'bg-fc-red-tint text-fc-red'
                                            : 'bg-fc-amber-tint text-fc-amber',
                                    )}
                                >
                                    <CircleAlert
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[13px] font-medium text-fc-ink">
                                        {item.title}
                                    </span>
                                    {item.subtitle ? (
                                        <span className="block truncate text-[11px] text-fc-ink-muted">
                                            {item.subtitle}
                                        </span>
                                    ) : null}
                                    <span
                                        className={cn(
                                            'mt-1 inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold',
                                            item.tone === 'danger'
                                                ? 'border-fc-red/20 bg-fc-red-tint text-fc-red-ink'
                                                : 'border-fc-amber/20 bg-fc-amber-tint text-fc-amber',
                                        )}
                                    >
                                        {item.tag}
                                    </span>
                                </span>
                                {href ? (
                                    <ArrowRight
                                        aria-hidden="true"
                                        className="mt-1 size-4 shrink-0 text-fc-ink-muted"
                                    />
                                ) : null}
                            </>
                        );

                        return (
                            <li key={`${item.id}-${item.tag}`}>
                                {href ? (
                                    <Link
                                        href={href}
                                        className="flex items-start gap-3 py-3 transition-colors first:pt-0 last:pb-0 hover:text-fc-primary"
                                    >
                                        {content}
                                    </Link>
                                ) : (
                                    <div className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                                        {content}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
