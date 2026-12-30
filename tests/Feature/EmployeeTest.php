<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Division;
use App\Models\Employee;
use App\Models\Position;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class EmployeeTest extends TestCase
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

        $this->tenant = Tenant::create(['id' => 'acme', 'code' => 'acme', 'name' => 'Acme Corp']);
        $this->tenant->makeCurrent();

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);

        // Assigning employee roles is gated behind employee.edit (FR-11).
        Permission::create(['name' => 'employee.edit', 'guard_name' => 'web']);
        $this->user->givePermissionTo('employee.edit');
    }

    public function test_employee_gets_tenant_id_on_create(): void
    {
        $employee = Employee::create([
            'nama_employee' => 'Budi',
            'nik_employee' => 'NIK-001',
        ]);

        $this->assertSame('acme', $employee->tenant_id);
    }

    public function test_employees_scoped_to_current_tenant(): void
    {
        Employee::create(['nama_employee' => 'Budi', 'nik_employee' => 'NIK-001']);

        $other = Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        Employee::withoutGlobalScopes()->create([
            'tenant_id' => $other->id,
            'nama_employee' => 'Agus',
            'nik_employee' => 'NIK-002',
        ]);

        $this->assertSame(1, Employee::count());
    }

    public function test_same_nik_allowed_across_tenants(): void
    {
        Employee::create(['nama_employee' => 'Budi', 'nik_employee' => 'NIK-001']);

        $other = Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        Employee::withoutGlobalScopes()->create([
            'tenant_id' => $other->id,
            'nama_employee' => 'Budi',
            'nik_employee' => 'NIK-001',
        ]);

        $this->assertSame(1, Employee::count());
    }

    public function test_index_renders_employees(): void
    {
        Employee::create(['nama_employee' => 'Budi', 'nik_employee' => 'NIK-001']);
        Employee::create(['nama_employee' => 'Agus', 'nik_employee' => 'NIK-002']);

        $this->actingAs($this->user)
            ->get(route('tenant.employees.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Employees/Index')
                ->has('employees.data', 2)
                ->where('employees.data.0.nama_employee', 'Agus'));
    }

    public function test_roles_can_be_assigned_to_employee(): void
    {
        $employee = Employee::factory()->create();
        $role = Role::create(['name' => 'manager', 'guard_name' => 'web']);

        $this->actingAs($this->user)
            ->from(route('tenant.employees.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.employees.roles.update', ['tenant' => $this->tenant->code, 'employee' => $employee]), ['roles' => ['manager']])
            ->assertRedirect(route('tenant.employees.index', ['tenant' => $this->tenant->code]));

        $this->assertTrue($employee->fresh()->hasRole('manager'));
        $this->assertSame(1, $employee->fresh()->roles()->count());
    }

    public function test_roles_can_be_synced_on_employee(): void
    {
        $employee = Employee::factory()->create();
        $manager = Role::create(['name' => 'manager', 'guard_name' => 'web']);
        $staff = Role::create(['name' => 'staff', 'guard_name' => 'web']);
        $employee->assignRole($manager);

        $this->actingAs($this->user)
            ->from(route('tenant.employees.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.employees.roles.update', ['tenant' => $this->tenant->code, 'employee' => $employee]), ['roles' => ['staff']])
            ->assertRedirect(route('tenant.employees.index', ['tenant' => $this->tenant->code]));

        $this->assertTrue($employee->fresh()->hasRole('staff'));
        $this->assertFalse($employee->fresh()->hasRole('manager'));
    }

    public function test_roles_can_be_cleared_on_employee(): void
    {
        $employee = Employee::factory()->create();
        $role = Role::create(['name' => 'staff', 'guard_name' => 'web']);
        $employee->assignRole($role);

        // Linked user mirror: role non-protected employee + guest milik user.
        $guest = Role::create(['name' => User::ROLE_GUEST, 'guard_name' => 'web']);
        $this->user->update(['employee_id' => $employee->id_employee]);
        $this->user->assignRole($role);
        $this->user->assignRole($guest);

        $this->actingAs($this->user)
            ->from(route('tenant.employees.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.employees.roles.update', ['tenant' => $this->tenant->code, 'employee' => $employee]), ['roles' => []])
            ->assertRedirect(route('tenant.employees.index', ['tenant' => $this->tenant->code]));

        $this->assertSame(0, $employee->fresh()->roles()->count());

        // User-side: role non-protected ikut tercabut, `guest` tetap menempel.
        $fresh = $this->user->fresh();
        $this->assertFalse($fresh->hasRole('staff'));
        $this->assertTrue($fresh->hasRole(User::ROLE_GUEST));
    }

    public function test_roles_must_exist_when_assigned_to_employee(): void
    {
        $employee = Employee::factory()->create();

        $this->actingAs($this->user)
            ->from(route('tenant.employees.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.employees.roles.update', ['tenant' => $this->tenant->code, 'employee' => $employee]), ['roles' => ['ghost-role']])
            ->assertSessionHasErrors('roles.0');

        $this->assertSame(0, $employee->fresh()->roles()->count());
    }

    public function test_employee_show_renders_roles(): void
    {
        $employee = Employee::factory()->create();
        $role = Role::create(['name' => 'staff', 'guard_name' => 'web']);
        $employee->assignRole($role);

        $this->actingAs($this->user)
            ->get(route('tenant.employees.show', ['tenant' => $this->tenant->code, 'employee' => $employee]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Employees/Show')
                ->where('employee.nama_employee', $employee->nama_employee)
                ->where('employee.roles.0.name', 'staff'));
    }

    public function test_index_searches_employees(): void
    {
        Employee::create(['nama_employee' => 'Budi', 'nik_employee' => 'NIK-001']);
        Employee::create(['nama_employee' => 'Agus', 'email' => 'agus@example.com']);

        $this->actingAs($this->user)
            ->get(route('tenant.employees.index', array_merge(['tenant' => $this->tenant->code], ['search' => 'agus@example.com'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('employees.total', 1)
                ->where('employees.data.0.nama_employee', 'Agus')
                ->where('filters.search', 'agus@example.com'));
    }

    public function test_index_filters_by_department(): void
    {
        $it = Department::create(['kode_department' => 'IT', 'nama_department' => 'Teknologi']);
        Employee::create(['nama_employee' => 'Budi', 'id_department' => $it->id_department]);
        Employee::create(['nama_employee' => 'Agus']);

        $this->actingAs($this->user)
            ->get(route('tenant.employees.index', array_merge(['tenant' => $this->tenant->code], ['department' => $it->id_department])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('employees.total', 1)
                ->where('employees.data.0.nama_employee', 'Budi')
                ->where('filters.department', $it->id_department));
    }

    public function test_show_renders_employee_with_department(): void
    {
        $department = Department::create(['kode_department' => 'IT', 'nama_department' => 'Teknologi']);
        $employee = Employee::create([
            'nama_employee' => 'Budi',
            'nik_employee' => 'NIK-001',
            'id_department' => $department->id_department,
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.employees.show', ['tenant' => $this->tenant->code, 'employee' => $employee]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Employees/Show')
                ->where('employee.nama_employee', 'Budi')
                ->where('employee.department.nama_department', 'Teknologi'));
    }

    public function test_sync_imports_employees_from_portal(): void
    {
        config([
            'services.optigate_portal.url' => 'https://portal.example',
            'services.optigate_portal.token' => 'secret',
        ]);

        Http::fake([
            'https://portal.example/api/users' => Http::response([
                'data' => [
                    [
                        'id' => 'emp-1',
                        'name' => 'Budi',
                        'nik' => 'NIK-001',
                        'email' => 'budi@example.com',
                        'whatsapp_number' => '0812345678',
                        'department' => 'dept-1',
                        'position' => 'pos-1',
                    ],
                ],
            ]),
        ]);

        $this->actingAs($this->user)
            ->post(route('tenant.employees.sync', ['tenant' => $this->tenant->code]))
            ->assertRedirect(route('tenant.employees.index', ['tenant' => $this->tenant->code]));

        $employee = Employee::where('nik_employee', 'NIK-001')->first();
        $this->assertNotNull($employee);
        $this->assertSame('Budi', $employee->nama_employee);
        $this->assertSame('0812345678', $employee->number);
        $this->assertSame('dept-1', $employee->id_department);
        $this->assertSame($this->tenant->id, $employee->tenant_id);
    }

    public function test_sync_after_switching_tenant_does_not_duplicate(): void
    {
        config([
            'services.optigate_portal.url' => 'https://portal.example',
            'services.optigate_portal.token' => 'secret',
        ]);

        $payload = fn () => Http::response([
            'data' => [
                [
                    'id' => 'emp-1',
                    'name' => 'Budi',
                    'nik' => 'NIK-001',
                ],
            ],
        ]);

        Http::fake([
            'https://portal.example/api/users' => $payload(),
        ]);

        $this->actingAs($this->user)
            ->post(route('tenant.employees.sync', ['tenant' => $this->tenant->code]));

        $other = Tenant::create(['id' => 'other', 'code' => 'other', 'name' => 'Other Corp']);
        $this->user->update(['is_super_admin' => true]);

        $this->actingAs($this->user)
            ->post(route('tenant.employees.sync', ['tenant' => $other->code]))
            ->assertRedirect(route('tenant.employees.index', ['tenant' => $other->code]));

        $this->assertSame(1, Employee::count());
        $employee = Employee::withoutGlobalScopes()->first();
        $this->assertSame('other', $employee->tenant_id);
    }

    public function test_sync_command_targets_specific_tenant(): void
    {
        config([
            'services.optigate_portal.url' => 'https://portal.example',
            'services.optigate_portal.token' => 'secret',
        ]);

        Http::fake([
            'https://portal.example/api/users' => Http::response([
                'data' => [
                    [
                        'id' => 'emp-1',
                        'name' => 'Budi',
                        'nik' => 'NIK-001',
                    ],
                ],
            ]),
        ]);

        $other = Tenant::create(['id' => 'other', 'name' => 'Other Corp']);

        $this->artisan('app:sync-employees', ['--tenant' => $other->id])
            ->assertExitCode(Command::SUCCESS);

        $employee = Employee::withoutGlobalScopes()->where('nik_employee', 'NIK-001')->first();
        $this->assertNotNull($employee);
        $this->assertSame($other->id, $employee->tenant_id);
    }

    public function test_unique_tenant_email_index_rejects_duplicate(): void
    {
        $email = 'duplikat@example.com';

        Employee::factory()->create([
            'tenant_id' => $this->tenant->id,
            'email' => $email,
        ]);

        // Index unik (tenant_id, email) menolak duplikat dalam satu tenant —
        // query backfill Task 2 mengandalkan keunikan ini.
        $this->expectException(QueryException::class);

        Employee::factory()->create([
            'tenant_id' => $this->tenant->id,
            'email' => $email,
        ]);
    }

    public function test_index_exposes_stats_and_relations(): void
    {
        $division = Division::factory()->create(['tenant_id' => $this->tenant->id]);
        $position = Position::factory()->create([
            'tenant_id' => $this->tenant->id,
            'division_id' => $division->id_division,
            'nama_position' => 'Kepala Gudang',
        ]);
        $employee = Employee::factory()->create([
            'division_id' => $division->id_division,
            'id_position' => $position->id_position,
        ]);
        $role = Role::create(['name' => 'staff', 'guard_name' => 'web']);
        $employee->assignRole($role);
        $this->user->update(['employee_id' => $employee->id_employee]);

        $this->actingAs($this->user)
            ->get(route('tenant.employees.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Employees/Index')
                ->where('stats.total_employees', 1)
                ->where('stats.linked_accounts', 1)
                ->where('stats.unlinked_accounts', 0)
                ->where('stats.total_roles', 1)
                ->where('employees.data.0.division.nama_division', $division->nama_division)
                ->where('employees.data.0.position.nama_position', 'Kepala Gudang')
                ->where('employees.data.0.user.email', $this->user->email)
                ->where('employees.data.0.roles.0.name', 'staff'));
    }

    public function test_index_filters_by_account_relation_and_privileged_roles(): void
    {
        $linked = Employee::factory()->create(['nama_employee' => 'Budi']);
        $unlinked = Employee::factory()->create(['nama_employee' => 'Agus']);
        User::factory()->create([
            'tenant_id' => $this->tenant->id,
            'employee_id' => $linked->id_employee,
        ]);

        $auditor = Employee::factory()->create(['nama_employee' => 'Sari']);
        $auditorRole = Role::create(['name' => 'auditor', 'guard_name' => 'web']);
        $auditor->assignRole($auditorRole);

        $index = route('tenant.employees.index', ['tenant' => $this->tenant->code]);

        $this->actingAs($this->user)
            ->get($index.'?account=linked')
            ->assertInertia(fn (Assert $page) => $page
                ->where('employees.total', 1)
                ->where('employees.data.0.nama_employee', 'Budi'));

        $this->actingAs($this->user)
            ->get($index.'?account=unlinked')
            ->assertInertia(fn (Assert $page) => $page
                ->where('employees.total', 2)
                ->where('employees.data.0.nama_employee', 'Agus'));

        $this->actingAs($this->user)
            ->get($index.'?account=admin_auditor')
            ->assertInertia(fn (Assert $page) => $page
                ->where('employees.total', 1)
                ->where('employees.data.0.nama_employee', 'Sari'));
    }

    public function test_index_filters_by_division_and_role(): void
    {
        $division = Division::factory()->create([
            'tenant_id' => $this->tenant->id,
            'nama_division' => 'IT & Sistem',
        ]);
        $staff = Employee::factory()->create([
            'nama_employee' => 'Budi',
            'division_id' => $division->id_division,
        ]);
        $other = Employee::factory()->create(['nama_employee' => 'Agus']);

        $staffRole = Role::create(['name' => 'staff', 'guard_name' => 'web']);
        $managerRole = Role::create(['name' => 'manager', 'guard_name' => 'web']);
        $staff->assignRole($staffRole);
        $other->assignRole($managerRole);

        $index = route('tenant.employees.index', ['tenant' => $this->tenant->code]);

        $this->actingAs($this->user)
            ->get($index.'?division='.$division->id_division)
            ->assertInertia(fn (Assert $page) => $page
                ->where('employees.total', 1)
                ->where('employees.data.0.nama_employee', 'Budi')
                ->where('filters.division', $division->id_division));

        $this->actingAs($this->user)
            ->get($index.'?role=staff')
            ->assertInertia(fn (Assert $page) => $page
                ->where('employees.total', 1)
                ->where('employees.data.0.nama_employee', 'Budi')
                ->where('filters.role', 'staff'));
    }

    public function test_index_searches_by_position_and_linked_account_email(): void
    {
        $position = Position::factory()->create([
            'tenant_id' => $this->tenant->id,
            'nama_position' => 'Kepala Gudang',
        ]);
        $employee = Employee::factory()->create([
            'nama_employee' => 'Agus',
            'email' => 'agus@example.com',
            'id_position' => $position->id_position,
        ]);
        User::factory()->create([
            'tenant_id' => $this->tenant->id,
            'employee_id' => $employee->id_employee,
            'email' => 'akun.khusus@example.com',
        ]);

        $index = route('tenant.employees.index', ['tenant' => $this->tenant->code]);

        $this->actingAs($this->user)
            ->get($index.'?search=Kepala')
            ->assertInertia(fn (Assert $page) => $page
                ->where('employees.total', 1)
                ->where('employees.data.0.nama_employee', 'Agus'));

        $this->actingAs($this->user)
            ->get($index.'?search=akun.khusus@example.com')
            ->assertInertia(fn (Assert $page) => $page
                ->where('employees.total', 1)
                ->where('employees.data.0.nama_employee', 'Agus'));
    }

    public function test_index_supports_per_page_and_defaults_to_eight(): void
    {
        Employee::factory()->count(9)->create();

        $index = route('tenant.employees.index', ['tenant' => $this->tenant->code]);

        $this->actingAs($this->user)
            ->get($index)
            ->assertInertia(fn (Assert $page) => $page
                ->has('employees.data', 8)
                ->where('filters.per_page', 8));

        $this->actingAs($this->user)
            ->get($index.'?per_page=16')
            ->assertInertia(fn (Assert $page) => $page
                ->has('employees.data', 9)
                ->where('filters.per_page', 16));
    }
}
