<?php

namespace Tests\Feature;

use App\Enums\AssetStatus;
use App\Enums\AssetTransferStatus;
use App\Models\Asset;
use App\Models\AssetTransfer;
use App\Models\Department;
use App\Models\Employee;
use App\Models\Location;
use App\Models\Tenant;
use App\Models\User;
use App\Services\EmployeeSessionResolver;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class AssetBulkTransferTest extends TestCase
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
        Permission::findOrCreate('asset.transfer.create', 'web');

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);
        $this->user->givePermissionTo(['asset.view', 'asset.transfer.create']);

        $department = Department::create([
            'id_department' => 'dept-bulk',
            'tenant_id' => $this->tenant->id,
            'kode_department' => 'BK',
            'nama_department' => 'Bulk Dept',
        ]);

        $employee = Employee::create([
            'id_employee' => 'emp-bulk',
            'tenant_id' => $this->tenant->id,
            'nik_employee' => 'NIK-BULK',
            'nama_employee' => 'Bulk Employee',
            'email' => 'bulk@example.com',
            'id_department' => $department->id_department,
        ]);

        $this->user->update(['employee_id' => $employee->id_employee]);
        (new EmployeeSessionResolver)->resolve($this->user);
    }

    public function test_bulk_store_creates_one_transfer_per_asset(): void
    {
        $location = Location::factory()->create();
        $assets = Asset::factory()->count(2)->create();

        $this->actingAs($this->user)
            ->post(route('tenant.assets.bulk-transfer', ['tenant' => $this->tenant->code]), [
                'asset_ids' => $assets->pluck('id')->all(),
                'to_location_id' => $location->id,
                'notes' => 'Perpindahan gedung',
            ])
            ->assertRedirect();

        $transfers = AssetTransfer::query()->get();

        $this->assertCount(2, $transfers);
        $this->assertSame(AssetTransferStatus::Pending, $transfers->first()->status);
        $this->assertSame($location->id, $transfers->first()->to_location_id);
        $this->assertSame('Perpindahan gedung', $transfers->first()->notes);
        $this->assertEquals($this->user->id, $transfers->first()->requested_by);
        $this->assertEquals(1, (int) $transfers->first()->quantity);
    }

    public function test_bulk_store_skips_disposed_assets(): void
    {
        $location = Location::factory()->create();
        $active = Asset::factory()->create();
        $disposed = Asset::factory()->create(['status' => AssetStatus::DISPOSED->value]);

        $this->actingAs($this->user)
            ->post(route('tenant.assets.bulk-transfer', ['tenant' => $this->tenant->code]), [
                'asset_ids' => [$active->id, $disposed->id],
                'to_location_id' => $location->id,
            ])
            ->assertRedirect();

        $this->assertSame(1, AssetTransfer::query()->count());
    }
}
