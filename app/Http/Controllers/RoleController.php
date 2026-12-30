<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreRoleRequest;
use App\Http\Requests\UpdateRoleRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    public function store(StoreRoleRequest $request): RedirectResponse
    {
        Gate::authorize('role.create');

        $role = Role::create(['name' => $request->validated()['name'], 'guard_name' => 'web']);

        if ($permissions = $request->input('permissions')) {
            $role->syncPermissions($permissions);
        }

        return back();
    }

    public function update(UpdateRoleRequest $request, Role $role): RedirectResponse
    {
        Gate::authorize('role.edit');

        $role->update(['name' => $request->validated()['name']]);

        if ($request->has('permissions')) {
            $role->syncPermissions($request->input('permissions', []));
        }

        return back();
    }

    public function destroy(Role $role): RedirectResponse
    {
        Gate::authorize('role.delete');

        if ($role->name === User::ROLE_SUPER_ADMIN) {
            return back()->withErrors(['role' => 'Peran super-admin tidak dapat dihapus.']);
        }

        $role->delete();

        return back();
    }

    public function syncPermissions(Request $request, Role $role): RedirectResponse
    {
        Gate::authorize('role.edit');

        $validated = $request->validate([
            'permissions' => ['present', 'array'],
            'permissions.*' => ['exists:permissions,name'],
        ]);

        $role->syncPermissions($validated['permissions']);

        return back();
    }
}
