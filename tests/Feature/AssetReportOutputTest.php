<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\Department;
use App\Models\Employee;
use App\Models\Tenant;
use App\Models\User;
use App\Services\EmployeeSessionResolver;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class AssetReportOutputTest extends TestCase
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

        app()[PermissionRegistrar::class]->forgetCachedPermissions();
        Permission::findOrCreate('asset.view', 'web');
        $role = Role::findOrCreate('super-admin', 'web');
        $role->givePermissionTo('asset.view');

        $department = Department::create([
            'id_department' => 'dept-utama',
            'tenant_id' => $this->tenant->id,
            'kode_department' => 'UTM',
            'nama_department' => 'Departemen Utama',
        ]);

        $employee = Employee::create([
            'id_employee' => 'emp-utama',
            'tenant_id' => $this->tenant->id,
            'nik_employee' => 'NIK-UTM',
            'nama_employee' => 'Pegawai Utama',
            'email' => 'utama@example.com',
            'id_department' => $department->id_department,
        ]);

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);
        $this->user->assignRole($role);
        $this->user->update(['employee_id' => $employee->id_employee]);
        (new EmployeeSessionResolver)->resolve($this->user);
    }

    public function test_index_page_renders_report_table(): void
    {
        Asset::factory()->count(3)->create([
            'department_id' => 'dept-utama',
            'purchase_price' => 1_500_000,
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.reports.assets.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('assets.total', 3)
                ->where('summary.total_assets', 3)
                ->etc());
    }

    public function test_print_page_renders_all_rows_without_pagination(): void
    {
        Asset::factory()->count(3)->create(['department_id' => 'dept-utama']);
        $asset = Asset::factory()->create([
            'department_id' => 'dept-utama',
            'kode_asset' => 'AST-PRINT-01',
        ]);

        $response = $this->actingAs($this->user)
            ->get(route('tenant.reports.assets.print', ['tenant' => $this->tenant->code]));

        $response->assertOk();
        $response->assertSee('Laporan Daftar Aset', false);
        $response->assertSee($asset->kode_asset, false);
        $response->assertSee('Acme Corp', false);
    }

    public function test_export_pdf_returns_downloadable_pdf(): void
    {
        Asset::factory()->count(2)->create(['department_id' => 'dept-utama']);

        $response = $this->actingAs($this->user)
            ->get(route('tenant.reports.assets.export', [
                'tenant' => $this->tenant->code,
                'format' => 'pdf',
                'columns' => ['kode_asset', 'brand'],
            ]));

        $response->assertOk();
        $response->assertHeader('content-type', 'application/pdf');
        $this->assertStringContainsString('attachment; filename=laporan_daftar_aset_', $response->headers->get('content-disposition'));
    }

    public function test_export_xlsx_returns_downloadable_spreadsheet(): void
    {
        Asset::factory()->count(2)->create(['department_id' => 'dept-utama']);

        $response = $this->actingAs($this->user)
            ->get(route('tenant.reports.assets.export', [
                'tenant' => $this->tenant->code,
                'format' => 'xlsx',
                'columns' => ['kode_asset', 'brand'],
            ]));

        $response->assertOk();
    }

    public function test_export_without_columns_is_rejected(): void
    {
        $this->actingAs($this->user)
            ->get(route('tenant.reports.assets.export', [
                'tenant' => $this->tenant->code,
                'format' => 'xlsx',
            ]))
            ->assertStatus(422);
    }

    public function test_user_without_permission_cannot_open_report(): void
    {
        $outsider = User::factory()->create(['tenant_id' => $this->tenant->id]);

        $this->actingAs($outsider)
            ->get(route('tenant.reports.assets.index', ['tenant' => $this->tenant->code]))
            ->assertForbidden();
    }
}
