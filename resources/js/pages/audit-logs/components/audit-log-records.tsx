import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

import {
    ACTION_BADGE_TONES,
    ACTION_FALLBACK_TONE,
    actionLabel,
    detailEntries,
    detailFallback,
    formatDateTime,
    moduleLabel,
    roleLabel,
} from './audit-log-tokens';
import type { ActivityLogEntry } from './audit-log-tokens';

const HEADER_CELL =
    'px-4 py-3 text-left text-[11px] leading-[14px] font-semibold tracking-[0.3px] whitespace-nowrap text-fc-ink-muted uppercase';

export function ActionBadge({
    action,
    compact = false,
}: {
    action: string;
    compact?: boolean;
}) {
    return (
        <span
            className={cn(
                'inline-flex h-[22px] shrink-0 items-center rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
                ACTION_BADGE_TONES[action] ?? ACTION_FALLBACK_TONE,
            )}
        >
            {actionLabel(action, compact)}
        </span>
    );
}

export function ChangePreview({
    log,
    onShowDetail,
    className,
}: {
    log: ActivityLogEntry;
    onShowDetail: (log: ActivityLogEntry) => void;
    className?: string;
}) {
    const entries = detailEntries(log);

    if (entries.length === 0) {
        return (
            <p
                className={cn(
                    'truncate text-[11px] leading-4 font-semibold text-fc-ink-muted md:text-[12px] md:font-medium',
                    className,
                )}
            >
                {detailFallback(log)}
            </p>
        );
    }

    const first = entries[0];
    const rest = entries.length - 1;
    const fullText = entries
        .map((entry) => `${entry.label}: ${entry.oldValue} → ${entry.newValue}`)
        .join('; ');

    return (
        <div
            className={cn('flex min-w-0 items-center gap-1.5', className)}
            title={fullText}
        >
            <p className="min-w-0 flex-1 truncate text-[11px] leading-4 font-semibold text-fc-ink-muted md:text-[12px] md:font-medium">
                {first.label}: {first.oldValue}{' '}
                <span aria-hidden="true">→</span>
                <span className="sr-only"> menjadi </span>
                {first.newValue}
            </p>
            {rest > 0 ? (
                <button
                    type="button"
                    onClick={() => onShowDetail(log)}
                    aria-label={`Lihat ${rest} perubahan lainnya untuk ${moduleLabel(log.subject_type)} ${log.subject_label ?? ''}`}
                    className="inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded text-[11px] leading-[14px] font-semibold text-fc-indigo-ink underline underline-offset-2 transition-colors outline-none hover:text-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/40 md:min-h-7"
                >
                    +{rest} lainnya
                </button>
            ) : null}
        </div>
    );
}

/** Tabel audit trail desktop (frame FigCraft `25482`). */
export function AuditLogTable({
    logs,
    onShowDetail,
}: {
    logs: ActivityLogEntry[];
    onShowDetail: (log: ActivityLogEntry) => void;
}) {
    return (
        <div className="hidden overflow-hidden rounded-[10px] border border-fc-border bg-fc-panel shadow-fc md:block">
            <div
                role="region"
                aria-label="Tabel audit trail"
                tabIndex={0}
                className="overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40"
            >
                <table className="w-full min-w-[900px] border-collapse text-left">
                    <caption className="sr-only">
                        Audit trail aktivitas tambah, ubah, dan hapus data
                        beserta waktu, pengguna, peran, modul, target, dan
                        detail perubahan
                    </caption>
                    <thead>
                        <tr className="h-[41px] border-b border-fc-border bg-card">
                            <th
                                scope="col"
                                className={cn(HEADER_CELL, 'w-[182px]')}
                            >
                                WAKTU (FR-12.2)
                            </th>
                            <th
                                scope="col"
                                className={cn(HEADER_CELL, 'w-[136px]')}
                            >
                                PENGGUNA (FR-12.3)
                            </th>
                            <th
                                scope="col"
                                className={cn(HEADER_CELL, 'w-[126px]')}
                            >
                                AKSI
                            </th>
                            <th
                                scope="col"
                                className={cn(HEADER_CELL, 'w-[161px]')}
                            >
                                MODUL &amp; TARGET
                            </th>
                            <th scope="col" className={HEADER_CELL}>
                                DETAIL PERUBAHAN
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {logs.map((log) => {
                            const role = roleLabel(log.user_role);
                            const module = moduleLabel(log.subject_type);
                            const target = log.subject_label ?? '—';

                            return (
                                <tr
                                    key={log.id}
                                    className="border-b border-fc-border-soft transition-colors duration-150 last:border-b-0 hover:bg-fc-track/60"
                                >
                                    <td className="px-4 py-3 align-middle text-[13px] leading-[18px] whitespace-nowrap text-fc-ink tabular-nums">
                                        {formatDateTime(log.created_at)}
                                    </td>
                                    <td className="px-4 py-3 align-middle">
                                        <p className="truncate text-[13px] leading-[18px] font-semibold text-fc-ink">
                                            {log.user_name ?? 'Sistem'}
                                        </p>
                                        {role ? (
                                            <p className="mt-0.5 truncate text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted">
                                                {role}
                                            </p>
                                        ) : null}
                                    </td>
                                    <td className="px-4 py-3 align-middle">
                                        <ActionBadge action={log.action} />
                                    </td>
                                    <td className="px-4 py-3 align-middle">
                                        <p
                                            title={`${module} · ${target}`}
                                            className="truncate text-[13px] leading-[18px] text-fc-ink"
                                        >
                                            {module}
                                            <span className="mx-1 text-fc-ink-muted">
                                                ·
                                            </span>
                                            {target}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3 align-middle">
                                        <ChangePreview
                                            log={log}
                                            onShowDetail={onShowDetail}
                                        />
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

/** Daftar kartu audit trail mobile (frame FigCraft `26735`). */
export function AuditLogMobileCards({
    logs,
    onShowDetail,
}: {
    logs: ActivityLogEntry[];
    onShowDetail: (log: ActivityLogEntry) => void;
}) {
    return (
        <div
            role="list"
            aria-label="Daftar audit trail"
            className="flex flex-col gap-3 md:hidden"
        >
            {logs.map((log) => {
                const role = roleLabel(log.user_role);
                const module = moduleLabel(log.subject_type);
                const target = log.subject_label ?? '—';

                return (
                    <article
                        key={log.id}
                        role="listitem"
                        className="rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                                <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted tabular-nums">
                                    {formatDateTime(log.created_at)}
                                </p>
                                <h2
                                    title={`${module} · ${target}`}
                                    className="mt-1 truncate text-[13px] leading-[18px] font-semibold text-fc-ink"
                                >
                                    {module}
                                    <span className="mx-1 text-fc-ink-muted">
                                        ·
                                    </span>
                                    {target}
                                </h2>
                                <ChangePreview
                                    log={log}
                                    onShowDetail={onShowDetail}
                                    className="mt-1"
                                />
                            </div>
                            <ActionBadge action={log.action} compact />
                        </div>
                        <div className="mt-3 border-t border-fc-border-soft pt-2">
                            <p className="truncate text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted">
                                Oleh: {log.user_name ?? 'Sistem'}
                                {role ? ` (${role})` : ''}
                            </p>
                        </div>
                    </article>
                );
            })}
        </div>
    );
}

/** Sheet detail lengkap satu entri audit log (semua field perubahan). */
export function AuditLogDetailSheet({
    log,
    open,
    onOpenChange,
}: {
    log: ActivityLogEntry | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const entries = log ? detailEntries(log) : [];
    const role = log ? roleLabel(log.user_role) : null;

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            {log ? (
                <SheetContent
                    side="right"
                    className="flex w-full flex-col gap-0 border-l border-fc-border bg-card p-0 sm:max-w-md"
                >
                    <SheetHeader className="border-b border-fc-border-soft px-5 py-4 pr-12">
                        <div className="flex flex-wrap items-center gap-2">
                            <SheetTitle className="font-jakarta text-[15px] leading-6 font-semibold tracking-[-0.2px] text-fc-ink">
                                {moduleLabel(log.subject_type)} ·{' '}
                                {log.subject_label ?? '—'}
                            </SheetTitle>
                            <ActionBadge action={log.action} />
                        </div>
                        <SheetDescription className="text-[12px] leading-4 text-fc-ink-muted">
                            {formatDateTime(log.created_at)} · Oleh{' '}
                            {log.user_name ?? 'Sistem'}
                            {role ? ` (${role})` : ''}
                        </SheetDescription>
                    </SheetHeader>

                    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
                        <dl className="grid grid-cols-[88px_1fr] gap-x-3 gap-y-2.5 text-[13px] leading-[18px]">
                            <dt className="text-fc-ink-muted">Waktu</dt>
                            <dd className="text-fc-ink tabular-nums">
                                {formatDateTime(log.created_at)}
                            </dd>
                            <dt className="text-fc-ink-muted">Pengguna</dt>
                            <dd className="text-fc-ink">
                                {log.user_name ?? 'Sistem'}
                            </dd>
                            <dt className="text-fc-ink-muted">Peran</dt>
                            <dd className="text-fc-ink">{role ?? '—'}</dd>
                            <dt className="text-fc-ink-muted">Aksi</dt>
                            <dd className="text-fc-ink">
                                {actionLabel(log.action)}
                            </dd>
                            <dt className="text-fc-ink-muted">Modul</dt>
                            <dd className="text-fc-ink">
                                {moduleLabel(log.subject_type)}
                            </dd>
                            <dt className="text-fc-ink-muted">Target</dt>
                            <dd className="text-fc-ink">
                                {log.subject_label ?? '—'}
                            </dd>
                        </dl>

                        <section className="mt-6 border-t border-fc-border-soft pt-4">
                            <h3 className="font-jakarta text-[14px] leading-5 font-semibold text-fc-ink">
                                Detail Perubahan
                            </h3>
                            {entries.length === 0 ? (
                                <p className="mt-2 text-[12px] leading-4 text-fc-ink-muted">
                                    {detailFallback(log)}
                                </p>
                            ) : (
                                <ul className="mt-3 flex flex-col gap-2.5">
                                    {entries.map((entry) => (
                                        <li
                                            key={entry.field}
                                            className="rounded-lg border border-fc-border-soft bg-fc-panel p-3"
                                        >
                                            <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted uppercase">
                                                {entry.label}
                                            </p>
                                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[12px] leading-4">
                                                <span className="max-w-full rounded bg-fc-track px-1.5 py-0.5 font-mono break-words text-fc-ink-muted">
                                                    {entry.oldValue}
                                                </span>
                                                <span
                                                    aria-hidden="true"
                                                    className="text-fc-ink-muted"
                                                >
                                                    →
                                                </span>
                                                <span className="sr-only">
                                                    menjadi
                                                </span>
                                                <span className="max-w-full rounded bg-fc-teal-tint px-1.5 py-0.5 font-mono break-words text-fc-teal-ink">
                                                    {entry.newValue}
                                                </span>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    </div>
                </SheetContent>
            ) : null}
        </Sheet>
    );
}
