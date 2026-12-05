import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { relTime } from './register-types';
import type { ActivityEntry } from './register-types';

const ACTION_LABEL: Record<string, string> = {
    created: 'Dibuat',
    updated: 'Diubah',
    deleted: 'Dihapus',
};

const ACTION_DOT: Record<string, string> = {
    created: 'bg-success',
    updated: 'bg-warning',
    deleted: 'bg-destructive',
};

/**
 * Feed "Aktivitas & Audit Trail Terkini" dari tabel `activity_logs` nyata.
 * Warna titik mengikuti aksi (dibuat/diubah/dihapus); aksi lain memakai biru
 * informasi. Waktu tampil relatif (id-ID).
 */
export function ActivityFeed({
    entries,
    href,
    className,
}: {
    entries: ActivityEntry[];
    href: string | null;
    className?: string;
}) {
    return (
        <section
            aria-labelledby="activity-feed-title"
            className={cn(
                'flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-5 print:break-inside-avoid',
                className,
            )}
        >
            <div className="flex items-center justify-between gap-2">
                <h2
                    id="activity-feed-title"
                    className="text-base font-semibold text-foreground"
                >
                    Aktivitas &amp; Audit Trail Terkini
                </h2>

                {href ? (
                    <Link
                        href={href}
                        className="shrink-0 text-xs font-semibold text-accent-brand hover:text-accent-brand-hover"
                    >
                        Log Lengkap →
                    </Link>
                ) : null}
            </div>

            {entries.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                    Belum ada aktivitas tercatat di tenant ini.
                </p>
            ) : (
                <div className="flex flex-col divide-y divide-border">
                    {entries.map((entry) => {
                        const label =
                            entry.subject_label || entry.subject_type || '—';
                        const action =
                            ACTION_LABEL[entry.action] ?? entry.action;

                        return (
                            <div
                                key={entry.id}
                                className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                            >
                                <div className="flex min-w-0 items-start gap-2.5">
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            'mt-1.5 size-2 shrink-0 rounded-full',
                                            ACTION_DOT[entry.action] ??
                                                'bg-chart-2',
                                        )}
                                    />
                                    <p className="min-w-0 text-sm text-foreground">
                                        <span className="font-mono font-semibold tabular-nums">
                                            {label}
                                        </span>{' '}
                                        • {action}
                                        {entry.user_name
                                            ? ` oleh ${entry.user_name}`
                                            : ''}
                                    </p>
                                </div>
                                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                                    {relTime(entry.date)}
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
