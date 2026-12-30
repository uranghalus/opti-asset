<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

/**
 * Data matriks peran & hak akses (tab 2 halaman Karyawan & Pengguna).
 * Role/Permission bersifat global (tanpa scope tenant — D2).
 */
class RoleMatrixData
{
    /**
     * Semua peran beserta izin dan jumlah akun terikat, terurut nama.
     *
     * @return Collection<int, Role>
     */
    public function roles(): Collection
    {
        return Role::query()
            ->with('permissions:id,name')
            ->withCount('users')
            ->orderBy('name')
            ->get();
    }

    /**
     * Katalog izin dikelompokkan berdasarkan prefix sebelum titik terakhir.
     *
     * @return array<int, array{group: string, permissions: array<int, array{id: int, name: string}>}>
     */
    public function permissionGroups(): array
    {
        return Permission::query()
            ->orderBy('name')
            ->get()
            ->groupBy(fn (Permission $permission) => Str::beforeLast($permission->name, '.'))
            ->map(fn ($permissions, string $group) => [
                'group' => $group,
                'permissions' => $permissions
                    ->map(fn (Permission $permission) => [
                        'id' => $permission->id,
                        'name' => $permission->name,
                    ])
                    ->values()
                    ->all(),
            ])
            ->values()
            ->all();
    }

    /**
     * @param  array<int, array{group: string, permissions: array<int, array{id: int, name: string}>}>  $permissionGroups
     * @return array{total_roles: int, protected_modules: int, total_permissions: int, linked_accounts: int}
     */
    public function stats(array $permissionGroups): array
    {
        return [
            'total_roles' => Role::query()->count(),
            'protected_modules' => count($permissionGroups),
            'total_permissions' => Permission::query()->count(),
            'linked_accounts' => User::query()->whereHas('roles')->count(),
        ];
    }
}
