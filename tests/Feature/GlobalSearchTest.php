<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\Item;
use App\Models\Location;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class GlobalSearchTest extends TestCase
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

        foreach (['asset.view', 'asset.location.view', 'department.view', 'employee.view', 'asset.item.view'] as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);
        $this->user->givePermissionTo(['asset.view', 'asset.location.view', 'department.view', 'employee.view', 'asset.item.view']);

        // Staff asset adalah role bypass department scoping (R6/A5).
        Role::findOrCreate('staff-asset', 'web');
        $this->user->assignRole('staff-asset');
    }

    public function test_global_search_returns_assets_and_master_data(): void
    {
        $item = Item::factory()->create(['name' => 'Laptop Pencarian', 'code' => 'IT-LAPTOP']);
        $location = Location::factory()->create(['name' => 'Gudang Pencarian']);
        $asset = Asset::factory()->create([
            'kode_asset' => 'AST-SEARCH-001',
            'serial_number' => 'SN-SEARCH-1',
            'item_id' => $item->id,
            'location_id' => $location->id,
        ]);

        $this->actingAs($this->user)
            ->getJson(route('tenant.assets.global-search', ['tenant' => $this->tenant->code, 'q' => 'Pencarian']))
            ->assertOk()
            ->assertJsonPath('assets.0.id', $asset->id)
            ->assertJsonPath('assets.0.kode_asset', 'AST-SEARCH-001')
            ->assertJsonPath('assets.0.title', 'Laptop Pencarian')
            ->assertJsonPath('locations.0.name', 'Gudang Pencarian')
            ->assertJsonPath('items.0.name', 'Laptop Pencarian');
    }

    public function test_global_search_forbids_user_without_asset_view_permission(): void
    {
        $this->user->revokePermissionTo('asset.view');

        $this->actingAs($this->user)
            ->getJson(route('tenant.assets.global-search', ['tenant' => $this->tenant->code, 'q' => 'Pencarian']))
            ->assertForbidden();
    }

    public function test_global_search_returns_empty_for_short_query(): void
    {
        $this->actingAs($this->user)
            ->getJson(route('tenant.assets.global-search', ['tenant' => $this->tenant->code, 'q' => 'A']))
            ->assertOk()
            ->assertJsonPath('assets', [])
            ->assertJsonPath('locations', []);
    }
}
