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
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class AssetBrowsePresetTest extends TestCase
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

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);
        $this->user->givePermissionTo('asset.view');

        $department = Department::create([
            'id_department' => 'dept-preset',
            'tenant_id' => $this->tenant->id,
            'kode_department' => 'PR',
            'nama_department' => 'Preset Dept',
        ]);

        $employee = Employee::create([
            'id_employee' => 'emp-preset',
            'tenant_id' => $this->tenant->id,
            'nik_employee' => 'NIK-PRESET',
            'nama_employee' => 'Preset Employee',
            'email' => 'preset@example.com',
            'id_department' => $department->id_department,
        ]);

        $this->user->update(['employee_id' => $employee->id_employee]);
        (new EmployeeSessionResolver)->resolve($this->user);
    }

    public function test_preset_counts_match_filtered_rows(): void
    {
        Asset::factory()->count(2)->create([
            'department_id' => 'dept-preset',
            'asset_type' => 'equipment',
            'condition' => 'Rusak Berat',
        ]);
        Asset::factory()->count(3)->create([
            'department_id' => 'dept-preset',
            'asset_type' => 'equipment',
            'status' => 'LOAN',
            'condition' => 'Baik',
        ]);
        // Tipe aset dihitung ulang oleh AssetTypeAssigner saat create; override
        // manual (type_override_reason) menjaga agar unit ini tetap Aktiva Tetap.
        Asset::factory()->create([
            'department_id' => 'dept-preset',
            'asset_type' => 'fixed_asset',
            'type_override_reason' => 'Uji preset',
            'status' => 'ACT',
            'condition' => 'Baik',
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.assets.browse', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('presetCounts.all', 6)
                ->where('presetCounts.needs_repair', 2)
                ->where('presetCounts.loaned', 3)
                ->where('presetCounts.fixed_asset', 1)
            );
    }

    public function test_preset_filter_returns_matching_assets(): void
    {
        Asset::factory()->count(2)->create([
            'department_id' => 'dept-preset',
            'asset_type' => 'equipment',
            'condition' => 'Rusak Berat',
            'status' => 'ACT',
        ]);
        Asset::factory()->create([
            'department_id' => 'dept-preset',
            'asset_type' => 'equipment',
            'status' => 'ACT',
            'condition' => 'Baik',
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.assets.browse', [
                'tenant' => $this->tenant->code,
                'preset' => 'needs_repair',
            ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('assets.total', 2)
                ->where('preset', 'needs_repair')
            );
    }
}
