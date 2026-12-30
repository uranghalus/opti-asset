<?php

namespace Tests\Feature;

use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class RolePermissionTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::getDriverName() === 'sqlite') {
            DB::statement('PRAGMA foreign_keys = ON');
        }

        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $this->tenant = Tenant::create(['id' => 'acme', 'code' => 'acme', 'name' => 'Acme Corp']);
        $this->tenant->makeCurrent();

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);

        // The rebuilt feature authorizes these endpoints; grant the test user
        // the admin permissions directly (super-admin bypasses via Gate::before).
        foreach ([
            'role.view', 'role.create', 'role.edit', 'role.delete',
            'permission.view', 'permission.create', 'permission.edit', 'permission.delete',
            'employee.edit',
        ] as $name) {
            Permission::create(['name' => $name, 'guard_name' => 'web']);
        }

        $this->user->givePermissionTo([
            'role.view', 'role.create', 'role.edit', 'role.delete',
            'permission.view', 'permission.create', 'permission.edit', 'permission.delete',
            'employee.edit',
        ]);
    }

    private function makePermission(string $name): Permission
    {
        return Permission::create(['name' => $name, 'guard_name' => 'web']);
    }

    private function makeRole(string $name): Role
    {
        return Role::create(['name' => $name, 'guard_name' => 'web']);
    }

    public function test_employees_matrix_tab_renders_role_matrix_with_permission_groups(): void
    {
        $this->makePermission('asset.location.view');
        $this->makePermission('asset.location.delete');
        $this->makePermission('inventory.view');
        $this->makeRole('manager');
        $this->makeRole('administrator');

        $this->actingAs($this->user)
            ->get(route('tenant.employees.index', [
                'tenant' => $this->tenant->code,
                'tab' => 'matrix',
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Employees/Index')
                ->where('filters.tab', 'matrix')
                ->where('filters.matrix_role', 'administrator')
                ->where('filters.role', '')
                ->has('roleMatrix', 2)
                ->where('roleMatrix.0.name', 'administrator')
                ->where('roleMatrix.0.users_count', 0)
                ->has('roleMatrix.0.permissions', 0)
                ->where('roleMatrix.1.name', 'manager')
                ->has('permissionGroups', 6)
                ->where('permissionGroups.0.group', 'asset.location')
                ->where('permissionGroups.2.group', 'inventory')
                ->where('roleStats.total_roles', 2)
                ->where('roleStats.protected_modules', 6)
                ->where('roleStats.total_permissions', 13)
                ->where('roleStats.linked_accounts', 0));
    }

    public function test_matrix_tab_selects_requested_role_and_falls_back_to_first(): void
    {
        $this->makeRole('administrator');
        $manager = $this->makeRole('manager');
        $manager->syncPermissions(['role.view']);
        $this->user->assignRole($manager);

        $this->actingAs($this->user)
            ->get(route('tenant.employees.index', [
                'tenant' => $this->tenant->code,
                'tab' => 'matrix',
                'matrix_role' => 'manager',
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.matrix_role', 'manager')
                ->where('filters.role', '')
                ->where('roleStats.linked_accounts', 1)
                ->where('roleMatrix.1.name', 'manager')
                ->has('roleMatrix.1.permissions', 1));

        $this->actingAs($this->user)
            ->get(route('tenant.employees.index', [
                'tenant' => $this->tenant->code,
                'tab' => 'matrix',
                'matrix_role' => 'ghost-role',
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.matrix_role', 'administrator'));
    }

    public function test_matrix_tab_falls_back_to_data_without_role_view_permission(): void
    {
        $this->makeRole('manager');
        $viewer = User::factory()->create(['tenant_id' => $this->tenant->id]);

        $this->actingAs($viewer)
            ->get(route('tenant.employees.index', [
                'tenant' => $this->tenant->code,
                'tab' => 'matrix',
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Employees/Index')
                ->where('filters.tab', 'data')
                ->where('filters.matrix_role', '')
                ->missing('roleMatrix')
                ->missing('permissionGroups')
                ->missing('roleStats'));
    }

    public function test_roles_index_route_is_removed(): void
    {
        $this->assertFalse(Route::has('roles.index'));

        $this->actingAs($this->user)
            ->get('/roles')
            ->assertStatus(405);
    }

    public function test_role_can_be_created(): void
    {
        $this->actingAs($this->user)
            ->post(route('roles.store'), ['name' => 'supervisor'])
            ->assertRedirect();

        $this->assertSame(1, Role::count());
        $this->assertSame('supervisor', Role::first()?->name);
        $this->assertSame('web', Role::first()?->guard_name);
    }

    public function test_role_name_must_be_unique(): void
    {
        $this->makeRole('manager');

        $this->actingAs($this->user)
            ->from(route('tenant.employees.index', ['tenant' => $this->tenant->code, 'tab' => 'matrix']))
            ->post(route('roles.store'), ['name' => 'manager'])
            ->assertSessionHasErrors('name');
    }

    public function test_role_can_be_updated_keeping_own_name(): void
    {
        $role = $this->makeRole('manager');

        $this->actingAs($this->user)
            ->patch(route('roles.update', $role->id), ['name' => 'manager'])
            ->assertRedirect();
    }

    public function test_role_can_be_updated(): void
    {
        $role = $this->makeRole('manager');

        $this->actingAs($this->user)
            ->patch(route('roles.update', $role->id), ['name' => 'supervisor'])
            ->assertRedirect();

        $this->assertSame('supervisor', $role->fresh()?->name);
    }

    public function test_super_admin_role_cannot_be_deleted(): void
    {
        $role = $this->makeRole('super-admin');

        $this->actingAs($this->user)
            ->delete(route('roles.destroy', $role->id))
            ->assertRedirect()
            ->assertSessionHasErrors('role');

        $this->assertSame(1, Role::count());
    }

    public function test_role_can_be_deleted(): void
    {
        $role = $this->makeRole('manager');

        $this->actingAs($this->user)
            ->delete(route('roles.destroy', $role->id))
            ->assertRedirect();

        $this->assertSame(0, Role::count());
    }

    public function test_permissions_can_be_synced_to_role(): void
    {
        $role = $this->makeRole('manager');
        $this->makePermission('asset.view');
        $this->makePermission('asset.edit');

        $this->actingAs($this->user)
            ->put(route('roles.permissions.sync', $role->id), [
                'permissions' => ['asset.view', 'asset.edit'],
            ])
            ->assertRedirect();

        $this->assertSame(2, $role->fresh()->permissions()->count());
    }

    public function test_permissions_index_renders_and_filters_by_group(): void
    {
        $this->makePermission('asset.location.view');
        $this->makePermission('inventory.view');

        $this->actingAs($this->user)
            ->get(route('permissions.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('permissions/Index')
                ->where('permissions.total', Permission::count())
                ->has('groups', 6)
                ->where('groups.0.name', 'asset.location')
                ->where('groups.2.name', 'inventory'));

        $this->actingAs($this->user)
            ->get(route('permissions.index', ['group' => 'inventory']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('permissions.total', 1)
                ->where('permissions.data.0.name', 'inventory.view'));
    }

    public function test_permission_can_be_created_with_valid_format(): void
    {
        $this->actingAs($this->user)
            ->post(route('permissions.store'), [
                'resource' => 'asset',
                'actions' => ['view', 'create'],
            ])
            ->assertRedirect();

        $this->assertSame(2, Permission::whereIn('name', ['asset.view', 'asset.create'])->count());
        $this->assertTrue(Permission::where('name', 'asset.view')->exists());
        $this->assertTrue(Permission::where('name', 'asset.create')->exists());
    }

    public function test_permission_batch_create_is_idempotent(): void
    {
        $this->makePermission('asset.view');

        $this->actingAs($this->user)
            ->post(route('permissions.store'), [
                'resource' => 'asset',
                'actions' => ['view', 'edit'],
            ])
            ->assertRedirect();

        $this->assertSame(2, Permission::whereIn('name', ['asset.view', 'asset.edit'])->count());
        $this->assertTrue(Permission::where('name', 'asset.view')->exists());
        $this->assertTrue(Permission::where('name', 'asset.edit')->exists());
    }

    public function test_permission_requires_resource_and_actions(): void
    {
        $this->actingAs($this->user)
            ->from(route('permissions.index'))
            ->post(route('permissions.store'), ['resource' => '', 'actions' => []])
            ->assertSessionHasErrors(['resource', 'actions']);

        $this->actingAs($this->user)
            ->from(route('permissions.index'))
            ->post(route('permissions.store'), [
                'resource' => 'Not Valid!',
                'actions' => ['view'],
            ])
            ->assertSessionHasErrors('resource');

        $this->actingAs($this->user)
            ->from(route('permissions.index'))
            ->post(route('permissions.store'), [
                'resource' => 'asset',
                'actions' => ['bad action!'],
            ])
            ->assertSessionHasErrors('actions.0');
    }

    public function test_permission_can_be_updated_and_deleted(): void
    {
        $permission = $this->makePermission('asset.view');

        $this->actingAs($this->user)
            ->patch(route('permissions.update', $permission->id), [
                'name' => 'asset.browse',
            ])
            ->assertRedirect();

        $this->assertSame('asset.browse', $permission->fresh()?->name);

        $this->actingAs($this->user)
            ->delete(route('permissions.destroy', $permission->id))
            ->assertRedirect();

        $this->assertFalse(Permission::where('name', 'asset.browse')->exists());
    }
}
