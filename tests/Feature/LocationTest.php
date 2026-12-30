<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\Department;
use App\Models\Location;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class LocationTest extends TestCase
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

        foreach (['asset.location.view', 'asset.location.create', 'asset.location.edit', 'asset.location.delete'] as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);
        $this->user->givePermissionTo(['asset.location.view', 'asset.location.create', 'asset.location.edit', 'asset.location.delete']);
    }

    public function test_index_renders_locations_with_pagination(): void
    {
        Location::factory()->count(20)->create();

        $this->actingAs($this->user)
            ->get(route('tenant.locations.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('locations/Index')
                ->has('locations.data', 15)
                ->where('locations.total', 20)
                ->where('locations.per_page', 15)
                ->where('locations.last_page', 2)
                ->has('departments.data')
                ->has('departmentOptions')
                ->has('stats')
                ->has('filters'));
    }

    public function test_index_searches_locations_by_name(): void
    {
        Location::factory()->create(['name' => 'Gudang Pusat']);
        Location::factory()->create(['name' => 'Kantor Cabang']);

        $this->actingAs($this->user)
            ->get(route('tenant.locations.index', array_merge(['tenant' => $this->tenant->code], ['search' => 'Gudang'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('locations.total', 1)
                ->where('locations.data.0.name', 'Gudang Pusat')
                ->where('filters.search', 'Gudang'));
    }

    public function test_index_searches_across_code_building_floor_and_department(): void
    {
        $department = Department::factory()->create(['nama_department' => 'Teknologi Informasi']);
        Location::factory()->create([
            'code' => 'LOC-KP-301',
            'name' => 'Ruang Server',
            'building' => 'Kantor Pusat Jakarta',
            'floor_zone' => 'Lt. 3',
            'department_id' => $department->id_department,
        ]);
        Location::factory()->create([
            'code' => 'LOC-GD-01',
            'name' => 'Gudang Cikarang',
            'building' => 'Gudang Utama Cikarang',
            'floor_zone' => 'Zona B',
        ]);

        foreach (['LOC-KP-301', 'Jakarta', 'Lt. 3', 'Teknologi'] as $keyword) {
            $this->actingAs($this->user)
                ->get(route('tenant.locations.index', array_merge(['tenant' => $this->tenant->code], ['search' => $keyword])))
                ->assertInertia(fn (Assert $page) => $page
                    ->where('locations.total', 1)
                    ->where('locations.data.0.code', 'LOC-KP-301'));
        }
    }

    public function test_index_filters_by_sort_order(): void
    {
        Location::factory()->create(['name' => 'Zulu', 'code' => 'LOC-Z']);
        Location::factory()->create(['name' => 'Alpha', 'code' => 'LOC-A']);

        $this->actingAs($this->user)
            ->get(route('tenant.locations.index', array_merge(['tenant' => $this->tenant->code], ['sort' => 'name'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('locations.data.0.name', 'Alpha')
                ->where('locations.data.1.name', 'Zulu'));

        $this->actingAs($this->user)
            ->get(route('tenant.locations.index', array_merge(['tenant' => $this->tenant->code], ['sort' => '-name'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('locations.data.0.name', 'Zulu')
                ->where('locations.data.1.name', 'Alpha'));

        $this->actingAs($this->user)
            ->get(route('tenant.locations.index', array_merge(['tenant' => $this->tenant->code], ['sort' => 'code'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('locations.data.0.code', 'LOC-A')
                ->where('locations.data.1.code', 'LOC-Z'));
    }

    public function test_index_only_lists_current_tenants_locations(): void
    {
        Location::factory()->create(['name' => 'Milik Saya']);
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreign = Location::factory()->create(['name' => 'Asing']);
        $foreign->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->get(route('tenant.locations.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page->where('locations.total', 1));
    }

    public function test_index_exposes_record_relations_asset_count_and_stats(): void
    {
        $department = Department::factory()->create(['nama_department' => 'Operasional & Logistik']);
        Department::factory()->create(['nama_department' => 'Keuangan & Akunting']);

        $locationA = Location::factory()->create([
            'code' => 'LOC-A',
            'building' => 'Kantor Pusat Jakarta',
            'floor_zone' => 'Lt. 3',
            'department_id' => $department->id_department,
        ]);
        Location::factory()->create([
            'code' => 'LOC-B',
            'building' => 'Kantor Pusat Jakarta',
        ]);
        Location::factory()->create([
            'code' => 'LOC-C',
            'building' => 'Gudang Utama Cikarang',
        ]);
        Location::factory()->create(['code' => 'LOC-D', 'building' => null]);

        Asset::factory()->count(2)->create(['location_id' => $locationA->id]);
        Asset::factory()->create(['location_id' => null]);

        $this->actingAs($this->user)
            ->get(route('tenant.locations.index', ['tenant' => $this->tenant->code, 'sort' => 'code']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('stats.total_locations', 4)
                ->where('stats.total_buildings', 2)
                ->where('stats.total_departments', 2)
                ->where('stats.mapped_assets', 2)
                ->where('locations.total', 4)
                ->where('departments.total', 2)
                ->has('locations.data.0.department')
                ->where('locations.data.0.assets_count', 2)
                ->where('locations.data.0.code', 'LOC-A')
                ->where('locations.data.0.building', 'Kantor Pusat Jakarta')
                ->where('locations.data.0.floor_zone', 'Lt. 3')
                ->where('locations.data.0.is_active', true));
    }

    public function test_index_lists_departments_with_employee_count_and_search(): void
    {
        Department::factory()->create(['kode_department' => 'IT', 'nama_department' => 'Teknologi Informasi']);
        Department::factory()->create(['kode_department' => 'HR', 'nama_department' => 'Human Resources']);

        $this->actingAs($this->user)
            ->get(route('tenant.locations.index', ['tenant' => $this->tenant->code, 'tab' => 'units']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.tab', 'units')
                ->where('departments.total', 2)
                ->has('departments.data.0.employees_count'));

        $this->actingAs($this->user)
            ->get(route('tenant.locations.index', array_merge(['tenant' => $this->tenant->code], ['tab' => 'units', 'unit_search' => 'Teknologi'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.unit_search', 'Teknologi')
                ->where('departments.total', 1)
                ->where('departments.data.0.nama_department', 'Teknologi Informasi'));
    }

    public function test_index_filters_department_search_by_code(): void
    {
        Department::factory()->create(['kode_department' => 'IT', 'nama_department' => 'Teknologi Informasi']);
        Department::factory()->create(['kode_department' => 'HR', 'nama_department' => 'Human Resources']);

        $this->actingAs($this->user)
            ->get(route('tenant.locations.index', array_merge(['tenant' => $this->tenant->code], ['unit_search' => 'HR'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('departments.total', 1)
                ->where('departments.data.0.kode_department', 'HR'));
    }

    public function test_location_can_be_created_with_all_fields(): void
    {
        $department = Department::factory()->create();

        $this->actingAs($this->user)->post(route('tenant.locations.store', ['tenant' => $this->tenant->code]), [
            'code' => 'LOC-KP-301',
            'name' => 'Ruang IT & Server',
            'building' => 'Kantor Pusat Jakarta',
            'floor_zone' => 'Lt. 3',
            'department_id' => $department->id_department,
            'is_active' => true,
        ])->assertRedirect();

        $location = Location::first();

        $this->assertNotNull($location);
        $this->assertSame($this->tenant->id, $location->tenant_id);
        $this->assertSame('LOC-KP-301', $location->code);
        $this->assertSame('Ruang IT & Server', $location->name);
        $this->assertSame('Kantor Pusat Jakarta', $location->building);
        $this->assertSame('Lt. 3', $location->floor_zone);
        $this->assertSame($department->id_department, $location->department_id);
        $this->assertTrue($location->is_active);
    }

    public function test_location_code_and_name_are_required(): void
    {
        $this->actingAs($this->user)
            ->from(route('tenant.locations.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.locations.store', ['tenant' => $this->tenant->code]), ['code' => '', 'name' => ''])
            ->assertSessionHasErrors(['code', 'name']);
    }

    public function test_location_code_must_be_unique_per_tenant(): void
    {
        Location::factory()->create(['code' => 'LOC-DUP']);

        $this->actingAs($this->user)
            ->from(route('tenant.locations.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.locations.store', ['tenant' => $this->tenant->code]), [
                'code' => 'LOC-DUP',
                'name' => 'Duplikat',
            ])
            ->assertSessionHasErrors('code');

        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreign = Location::factory()->create(['code' => 'LOC-OTHER']);
        $foreign->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)->post(route('tenant.locations.store', ['tenant' => $this->tenant->code]), [
            'code' => 'LOC-OTHER',
            'name' => 'Boleh Sama Lintas Tenant',
        ])->assertRedirect();

        $this->assertSame(1, Location::query()->where('code', 'LOC-OTHER')->count());
    }

    public function test_location_department_must_belong_to_current_tenant(): void
    {
        $localDepartment = Department::factory()->create();
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreignDepartment = Department::factory()->create();
        $foreignDepartment->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->from(route('tenant.locations.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.locations.store', ['tenant' => $this->tenant->code]), [
                'code' => 'LOC-X-01',
                'name' => 'Lokasi Uji',
                'department_id' => $foreignDepartment->id_department,
            ])
            ->assertSessionHasErrors('department_id');

        $this->actingAs($this->user)->post(route('tenant.locations.store', ['tenant' => $this->tenant->code]), [
            'code' => 'LOC-X-01',
            'name' => 'Lokasi Uji',
            'department_id' => $localDepartment->id_department,
        ])->assertRedirect();
    }

    public function test_location_can_be_updated(): void
    {
        $department = Department::factory()->create();
        $location = Location::factory()->create([
            'code' => 'LOC-LAMA',
            'name' => 'Lama',
            'is_active' => true,
        ]);

        $this->actingAs($this->user)
            ->patch(route('tenant.locations.update', ['tenant' => $this->tenant->code, 'location' => $location->id]), [
                'code' => 'LOC-BARU',
                'name' => 'Baru',
                'building' => 'Gedung Baru',
                'floor_zone' => 'Lt. 2',
                'department_id' => $department->id_department,
                'is_active' => false,
            ])
            ->assertRedirect();

        $location->refresh();

        $this->assertSame('LOC-BARU', $location->code);
        $this->assertSame('Baru', $location->name);
        $this->assertSame('Gedung Baru', $location->building);
        $this->assertSame('Lt. 2', $location->floor_zone);
        $this->assertSame($department->id_department, $location->department_id);
        $this->assertFalse($location->is_active);
    }

    public function test_location_update_allows_keeping_own_code_but_rejects_duplicate(): void
    {
        $location = Location::factory()->create(['code' => 'LOC-A', 'name' => 'A']);
        Location::factory()->create(['code' => 'LOC-B', 'name' => 'B']);

        $this->actingAs($this->user)
            ->patch(route('tenant.locations.update', ['tenant' => $this->tenant->code, 'location' => $location->id]), [
                'code' => 'LOC-A',
                'name' => 'A Baru',
            ])
            ->assertRedirect();

        $this->assertSame('A Baru', $location->fresh()->name);

        $this->actingAs($this->user)
            ->from(route('tenant.locations.index', ['tenant' => $this->tenant->code]))
            ->patch(route('tenant.locations.update', ['tenant' => $this->tenant->code, 'location' => $location->id]), [
                'code' => 'LOC-B',
                'name' => 'A Baru',
            ])
            ->assertSessionHasErrors('code');
    }

    public function test_location_from_another_tenant_cannot_be_updated(): void
    {
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreign = Location::factory()->create(['code' => 'LOC-FOREIGN', 'name' => 'Asing']);
        $foreign->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->patch(route('tenant.locations.update', ['tenant' => $this->tenant->code, 'location' => $foreign->id]), [
                'code' => 'LOC-FOREIGN',
                'name' => 'X',
            ])
            ->assertNotFound();
    }

    public function test_location_can_be_deleted(): void
    {
        $location = Location::factory()->create();

        $this->actingAs($this->user)
            ->delete(route('tenant.locations.destroy', ['tenant' => $this->tenant->code, 'location' => $location->id]))
            ->assertRedirect();

        $this->assertSame(0, Location::withoutGlobalScopes()->count());
    }

    public function test_location_from_another_tenant_cannot_be_deleted(): void
    {
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreign = Location::factory()->create();
        $foreign->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->delete(route('tenant.locations.destroy', ['tenant' => $this->tenant->code, 'location' => $foreign->id]))
            ->assertNotFound();

        $this->assertSame(1, Location::withoutGlobalScopes()->count());
    }
}
