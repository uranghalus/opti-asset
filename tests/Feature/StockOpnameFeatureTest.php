<?php

namespace Tests\Feature;

use App\Enums\StockOpnameItemStatus;
use App\Enums\StockOpnameStatus;
use App\Models\Asset;
use App\Models\Department;
use App\Models\Employee;
use App\Models\StockOpname;
use App\Models\Tenant;
use App\Models\User;
use App\Services\EmployeeSessionResolver;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class StockOpnameFeatureTest extends TestCase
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
            'id_department' => 'dept-opname',
            'tenant_id' => $this->tenant->id,
            'kode_department' => 'OP',
            'nama_department' => 'Opname Dept',
        ]);

        $employee = Employee::create([
            'id_employee' => 'emp-opname',
            'tenant_id' => $this->tenant->id,
            'nik_employee' => 'NIK-OPNAME',
            'nama_employee' => 'Opname Employee',
            'email' => 'opname@example.com',
            'id_department' => $department->id_department,
        ]);

        $this->user->update(['employee_id' => $employee->id_employee]);
        (new EmployeeSessionResolver)->resolve($this->user);
    }

    public function test_store_creates_session_with_selected_assets(): void
    {
        $assets = Asset::factory()->count(3)->create();

        $this->actingAs($this->user)
            ->post(route('tenant.stock-opnames.store', ['tenant' => $this->tenant->code]), [
                'title' => 'Opname Gedung A',
                'asset_ids' => $assets->pluck('id')->all(),
            ])
            ->assertRedirect();

        $session = StockOpname::query()->latest()->first();

        $this->assertNotNull($session);
        $this->assertSame(StockOpnameStatus::Open, $session->status);
        $this->assertSame('Opname Gedung A', $session->title);
        $this->assertCount(3, $session->items);
        $this->assertSame(
            StockOpnameItemStatus::Pending,
            $session->items->first()->status,
        );
    }

    public function test_verify_marks_items_and_detail_page_reports_status(): void
    {
        $asset = Asset::factory()->create(['department_id' => 'dept-opname']);

        $this->actingAs($this->user)
            ->post(route('tenant.stock-opnames.store', ['tenant' => $this->tenant->code]), [
                'title' => 'Opname Verifikasi',
                'asset_ids' => [$asset->id],
            ])
            ->assertRedirect();

        $session = StockOpname::query()->latest()->first();
        $item = $session->items->first();

        $this->actingAs($this->user)
            ->post(route('tenant.stock-opnames.verify', [
                'tenant' => $this->tenant->code,
                'stockOpname' => $session->id,
            ]), ['item_ids' => [$item->id]])
            ->assertRedirect();

        $item->refresh();
        $this->assertSame(StockOpnameItemStatus::Verified, $item->status);
        $this->assertNotNull($item->verified_at);
        $this->assertEquals($this->user->id, $item->verified_by);

        // Badge "Opname Terverifikasi" pada halaman detail aset.
        $this->actingAs($this->user)
            ->get(route('tenant.assets.show', [
                'tenant' => $this->tenant->code,
                'asset' => $asset->id,
            ]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('opname.status', 'verified')
                ->where('opname.session_title', 'Opname Verifikasi')
            );
    }

    public function test_store_requires_assets(): void
    {
        $this->actingAs($this->user)
            ->post(route('tenant.stock-opnames.store', ['tenant' => $this->tenant->code]), [
                'title' => 'Sesi kosong',
                'asset_ids' => [],
            ])
            ->assertSessionHasErrors('asset_ids');
    }
}
