import { cn } from '@/lib/utils';

import { roleLabel } from './role-tokens';
import type { MatrixRole } from './role-types';

/** Pemilih peran horizontal (frame FigCraft mobile `31687`). */
export function RoleSelectorPills({
    roles,
    selectedRoleId,
    onSelect,
}: {
    roles: MatrixRole[];
    selectedRoleId: number | null;
    onSelect: (role: MatrixRole) => void;
}) {
    return (
        <div
            role="group"
            aria-label="Pilih peran"
            className="flex gap-2 overflow-x-auto pb-1"
        >
            {roles.map((role) => {
                const selected = role.id === selectedRoleId;

                return (
                    <button
                        key={role.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onSelect(role)}
                        className={cn(
                            'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-3.5 text-[12px] leading-4 font-semibold transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40',
                            selected
                                ? 'border-fc-primary bg-fc-primary text-white dark:text-fc-canvas'
                                : 'border-fc-border bg-card text-fc-ink hover:bg-fc-track',
                        )}
                    >
                        {roleLabel(role.name)}
                    </button>
                );
            })}
        </div>
    );
}
