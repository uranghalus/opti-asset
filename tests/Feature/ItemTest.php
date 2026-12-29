<?php

namespace Tests\Feature;

use App\Enums\AssetStatus;
use App\Enums\ClassificationLevel;
use App\Models\Asset;
use App\Models\AssetCategory;
use App\Models\AssetGroup;
use App\Models\Category;
use App\Models\Department;
use App\Models\Item;
use App\Models\Location;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class ItemTest extends TestCase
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

        foreach (['asset.item.view', 'asset.item.create', 'asset.item.edit', 'asset.item.delete'] as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);
        $this->user->givePermissionTo(['asset.item.view', 'asset.item.create', 'asset.item.edit', 'asset.item.delete']);
    }

    public function test_store_forbids_user_without_item_create_permission(): void
    {
        $this->user->revokePermissionTo('asset.item.create');

        $this->actingAs($this->user)
            ->post(route('tenant.items.store', ['tenant' => $this->tenant->code]), ['name' => 'Baru', 'code' => 'ITM-BARU'])
            ->assertForbidden();

        $this->assertDatabaseMissing('items', ['code' => 'ITM-BARU']);
    }

    public function test_index_renders_items_with_pagination(): void
    {
        Item::factory()->count(20)->create();

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('items/Index')
                ->has('items.data', 8)
                ->where('items.total', 20)
                ->where('items.per_page', 8)
                ->where('items.last_page', 3));
    }

    public function test_index_returns_global_catalog_stats_for_current_tenant(): void
    {
        $locationOne = Location::factory()->create();
        $locationTwo = Location::factory()->create();

        $groupOne = AssetGroup::factory()->create(['name' => 'Elektronik & IT']);
        $assetCategoryOne = AssetCategory::factory()->create([
            'asset_group_id' => $groupOne->id,
            'name' => 'Server',
        ]);
        $categoryOne = Category::factory()->create([
            'name' => 'Server Rack',
            'classification_type' => ClassificationLevel::CATEGORY,
            'classification_id' => $assetCategoryOne->id,
        ]);

        $groupTwo = AssetGroup::factory()->create(['name' => 'Kendaraan']);
        $categoryTwo = Category::factory()->create([
            'name' => 'Kendaraan Niaga',
            'classification_type' => ClassificationLevel::GROUP,
            'classification_id' => $groupTwo->id,
        ]);

        $unclassifiedCategory = Category::factory()->create([
            'name' => 'Kategori Manual',
            'classification_type' => null,
            'classification_id' => null,
        ]);

        $usedItem = Item::factory()->create(['category_id' => $categoryOne->id]);
        $activeAsset = Asset::factory()->create([
            'item_id' => $usedItem->id,
            'status' => AssetStatus::ACTIVE->value,
            'location_id' => $locationOne->id,
        ]);
        Asset::factory()->create([
            'item_id' => $usedItem->id,
            'status' => AssetStatus::DISPOSED->value,
            'location_id' => $locationTwo->id,
        ]);
        Asset::factory()->create([
            'item_id' => $usedItem->id,
            'status' => AssetStatus::ACTIVE->value,
            'location_id' => $locationOne->id,
        ]);
        Asset::factory()->create([
            'item_id' => null,
            'status' => AssetStatus::ACTIVE->value,
            'location_id' => $locationTwo->id,
        ]);

        Item::factory()->create(['category_id' => $categoryTwo->id]);
        Item::factory()->create(['category_id' => $unclassifiedCategory->id]);
        Item::factory()->create(['category_id' => null]);

        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreignItem = Item::factory()->create(['category_id' => null]);
        $foreignItem->forceFill(['tenant_id' => 'other'])->save();
        $foreignAsset = Asset::factory()->create([
            'item_id' => $foreignItem->id,
            'status' => AssetStatus::ACTIVE->value,
            'location_id' => $locationTwo->id,
        ]);
        $foreignAsset->forceFill(['tenant_id' => 'other'])->save();

        $this->assertNotNull($activeAsset->id);

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], ['search' => 'tidak-ada-hasil'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.total', 0)
                ->where('stats.total_items', 4)
                ->where('stats.group_count', 2)
                ->where('stats.classification_nodes', 3)
                ->where('stats.active_units', 2)
                ->where('stats.active_locations', 1)
                ->where('stats.unused_items', 3));
    }

    public function test_index_serializes_item_catalog_fields_and_population(): void
    {
        $group = AssetGroup::factory()->create(['name' => 'Elektronik & IT']);
        $assetCategory = AssetCategory::factory()->create([
            'asset_group_id' => $group->id,
            'name' => 'Ultrabook',
        ]);
        $category = Category::factory()->create([
            'name' => 'Ultrabook',
            'classification_type' => ClassificationLevel::CATEGORY,
            'classification_id' => $assetCategory->id,
        ]);

        $item = Item::factory()->create([
            'code' => 'ITM-IT-01',
            'name' => 'MacBook Pro 14"',
            'brand' => 'Apple',
            'model' => '18GB/512GB',
            'useful_life_years' => 4,
            'category_id' => $category->id,
        ]);

        Asset::factory()->count(2)->create([
            'item_id' => $item->id,
            'status' => AssetStatus::ACTIVE->value,
        ]);
        Asset::factory()->create([
            'item_id' => $item->id,
            'status' => AssetStatus::DISPOSED->value,
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.data.0.code', 'ITM-IT-01')
                ->where('items.data.0.brand', 'Apple')
                ->where('items.data.0.model', '18GB/512GB')
                ->where('items.data.0.useful_life_years', 4)
                ->where('items.data.0.classification.group_id', $group->id)
                ->where('items.data.0.classification.group_name', 'Elektronik & IT')
                ->where('items.data.0.classification.path', 'Elektronik & IT › Ultrabook')
                ->where('items.data.0.population_count', 3)
                ->where('items.data.0.active_units_count', 2)
                ->where('items.data.0.is_used', true));
    }

    public function test_index_filters_by_group_and_unclassified_items(): void
    {
        $group = AssetGroup::factory()->create(['name' => 'Elektronik & IT']);
        $assetCategory = AssetCategory::factory()->create(['asset_group_id' => $group->id]);
        $classifiedCategory = Category::factory()->create([
            'name' => 'Ultrabook',
            'classification_type' => ClassificationLevel::CATEGORY,
            'classification_id' => $assetCategory->id,
        ]);
        $manualCategory = Category::factory()->create([
            'name' => 'Kategori Manual',
            'classification_type' => null,
            'classification_id' => null,
        ]);

        $classified = Item::factory()->create(['name' => 'Classified', 'category_id' => $classifiedCategory->id]);
        $unclassifiedWithCategory = Item::factory()->create(['name' => 'Unclassified Category', 'category_id' => $manualCategory->id]);
        $unclassifiedWithoutCategory = Item::factory()->create(['name' => 'Unclassified Null', 'category_id' => null]);

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], ['group' => $group->id])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.total', 1)
                ->where('items.data.0.id', $classified->id)
                ->where('filters.group', $group->id)
                ->where('stats.total_items', 3)
                ->where('groups_total', 3));

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], ['group' => 'none'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.total', 2)
                ->where('filters.group', 'none')
                ->where('groups', function ($groups): bool {
                    $items = collect($groups);

                    return $items->contains(fn ($group): bool => $group['id'] === 'none' && $group['name'] === 'Tanpa klasifikasi' && $group['item_count'] === 2);
                }));

        $this->assertNotNull($unclassifiedWithCategory->id);
        $this->assertNotNull($unclassifiedWithoutCategory->id);
    }

    public function test_index_filters_by_useful_life_brackets(): void
    {
        Item::factory()->create(['name' => 'Satu', 'useful_life_years' => 4]);
        Item::factory()->create(['name' => 'Dua', 'useful_life_years' => 5]);
        Item::factory()->create(['name' => 'Tiga', 'useful_life_years' => 8]);
        Item::factory()->create(['name' => 'Empat', 'useful_life_years' => 9]);
        Item::factory()->create(['name' => 'Lima', 'useful_life_years' => 10]);
        Item::factory()->create(['name' => 'Enam', 'useful_life_years' => null]);

        $expectations = ['<=4' => 1, '5-8' => 2, '>8' => 2, 'none' => 1];

        foreach ($expectations as $age => $expectedTotal) {
            $this->actingAs($this->user)
                ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], ['umur' => $age])))
                ->assertInertia(fn (Assert $page) => $page
                    ->where('items.total', $expectedTotal)
                    ->where('filters.umur', $age));
        }
    }

    public function test_index_filters_by_usage_status(): void
    {
        $used = Item::factory()->create(['name' => 'Dipakai']);
        Asset::factory()->create(['item_id' => $used->id]);
        $unused = Item::factory()->create(['name' => 'Belum Dipakai']);

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], ['status' => 'used'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.total', 1)
                ->where('items.data.0.id', $used->id)
                ->where('filters.status', 'used'));

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], ['status' => 'unused'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.total', 1)
                ->where('items.data.0.id', $unused->id)
                ->where('filters.status', 'unused'));
    }

    public function test_index_searches_brand_model_and_classification_names(): void
    {
        $group = AssetGroup::factory()->create(['name' => 'Elektronik & IT']);
        $assetCategory = AssetCategory::factory()->create([
            'asset_group_id' => $group->id,
            'name' => 'Ultrabook',
        ]);
        $category = Category::factory()->create([
            'name' => 'Ultrabook',
            'classification_type' => ClassificationLevel::CATEGORY,
            'classification_id' => $assetCategory->id,
        ]);

        $brandItem = Item::factory()->create(['name' => 'Laptop Satu', 'brand' => 'Apple', 'model' => 'M3 Pro']);
        $classifiedItem = Item::factory()->create(['name' => 'Perangkat Dua', 'category_id' => $category->id]);

        foreach (['Apple' => $brandItem->id, 'M3 Pro' => $brandItem->id, 'Elektronik' => $classifiedItem->id, 'Ultrabook' => $classifiedItem->id] as $search => $expectedId) {
            $this->actingAs($this->user)
                ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], ['search' => $search])))
                ->assertInertia(fn (Assert $page) => $page
                    ->where('items.total', 1)
                    ->where('items.data.0.id', $expectedId));
        }
    }

    public function test_index_sanitizes_per_page_and_filter_values(): void
    {
        Item::factory()->count(20)->create();

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], ['per_page' => 16])))
            ->assertInertia(fn (Assert $page) => $page
                ->has('items.data', 16)
                ->where('items.per_page', 16)
                ->where('filters.per_page', 16));

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], [
                'per_page' => 999,
                'umur' => 'invalid',
                'status' => 'invalid',
                'group' => 'invalid-group',
                'sort' => 'invalid',
            ])))
            ->assertInertia(fn (Assert $page) => $page
                ->has('items.data', 8)
                ->where('items.per_page', 8)
                ->where('items.total', 20)
                ->where('filters.per_page', 8)
                ->where('filters.umur', '')
                ->where('filters.status', '')
                ->where('filters.group', '')
                ->where('filters.sort', ''));
    }

    public function test_index_searches_items_by_name_or_code(): void
    {
        Item::factory()->create(['name' => 'Notebook', 'code' => 'ITM-001']);
        Item::factory()->create(['name' => 'Printer', 'code' => 'ITM-002']);

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], ['search' => 'ITM-001'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.total', 1)
                ->where('items.data.0.name', 'Notebook')
                ->where('filters.search', 'ITM-001'));
    }

    public function test_index_filters_by_category_and_department(): void
    {
        $category = Category::factory()->create();
        $other = Category::factory()->create();

        Item::factory()->create(['name' => 'Kategori Satu', 'category_id' => $category->id]);
        Item::factory()->create(['name' => 'Kategori Dua', 'category_id' => $other->id]);

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], ['category' => $category->id])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.total', 1)
                ->where('items.data.0.name', 'Kategori Satu'));
    }

    public function test_index_sorts_by_name(): void
    {
        Item::factory()->create(['name' => 'Zulu']);
        Item::factory()->create(['name' => 'Alpha']);

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], ['sort' => 'name'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.data.0.name', 'Alpha')
                ->where('items.data.1.name', 'Zulu'));
    }

    public function test_index_only_lists_current_tenants_items(): void
    {
        Item::factory()->create();
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreign = Item::factory()->create();
        $foreign->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page->where('items.total', 1));
    }

    public function test_item_can_be_created(): void
    {
        $this->actingAs($this->user)->post(route('tenant.items.store', ['tenant' => $this->tenant->code]), [
            'code' => 'ITM-100',
            'name' => 'Notebook Dell',
        ])->assertRedirect();

        $item = Item::first();

        $this->assertNotNull($item);
        $this->assertSame($this->tenant->id, $item->tenant_id);
        $this->assertSame('Notebook Dell', $item->name);
    }

    public function test_item_can_be_created_with_brand_model_life_and_relations(): void
    {
        $category = Category::factory()->create();
        $department = Department::factory()->create();

        $this->actingAs($this->user)->post(route('tenant.items.store', ['tenant' => $this->tenant->code]), [
            'code' => 'ITM-200',
            'name' => 'MacBook Pro 14',
            'brand' => 'Apple',
            'model' => 'M3 Pro 18GB/512GB',
            'useful_life_years' => 4,
            'category_id' => $category->id,
            'department_id' => $department->id_department,
            'description' => 'Unit standar desain',
        ])->assertRedirect();

        $item = Item::where('code', 'ITM-200')->firstOrFail();

        $this->assertSame('Apple', $item->brand);
        $this->assertSame('M3 Pro 18GB/512GB', $item->model);
        $this->assertSame(4, $item->useful_life_years);
        $this->assertSame($category->id, $item->category_id);
        $this->assertSame($department->id_department, $item->department_id);
    }

    public function test_item_validates_brand_model_useful_life_and_tenant_relations(): void
    {
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreignCategory = Category::factory()->create();
        $foreignCategory->forceFill(['tenant_id' => 'other'])->save();
        $foreignDepartment = Department::factory()->create();
        $foreignDepartment->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->from(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.items.store', ['tenant' => $this->tenant->code]), [
                'code' => 'ITM-201',
                'name' => 'Tidak Valid',
                'brand' => str_repeat('a', 256),
                'model' => str_repeat('b', 256),
                'useful_life_years' => 0,
                'category_id' => $foreignCategory->id,
                'department_id' => $foreignDepartment->id_department,
            ])
            ->assertSessionHasErrors(['brand', 'model', 'useful_life_years', 'category_id', 'department_id']);

        $this->actingAs($this->user)
            ->from(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.items.store', ['tenant' => $this->tenant->code]), [
                'code' => 'ITM-202',
                'name' => 'Tidak Valid Dua',
                'useful_life_years' => 101,
            ])
            ->assertSessionHasErrors(['useful_life_years']);
    }

    public function test_item_update_updates_brand_model_and_useful_life(): void
    {
        $item = Item::factory()->create([
            'name' => 'Lama',
            'brand' => null,
            'model' => null,
            'useful_life_years' => null,
        ]);

        $this->actingAs($this->user)
            ->patch(route('tenant.items.update', ['tenant' => $this->tenant->code, 'item' => $item->id]), [
                'code' => $item->code,
                'name' => 'Baru',
                'brand' => 'Lenovo',
                'model' => 'ThinkPad X1',
                'useful_life_years' => 5,
            ])
            ->assertRedirect();

        $item->refresh();

        $this->assertSame('Lenovo', $item->brand);
        $this->assertSame('ThinkPad X1', $item->model);
        $this->assertSame(5, $item->useful_life_years);
    }

    public function test_item_code_is_unique_per_tenant(): void
    {
        Item::factory()->create(['code' => 'ITM-001']);

        $this->actingAs($this->user)
            ->from(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.items.store', ['tenant' => $this->tenant->code]), [
                'code' => 'ITM-001',
                'name' => 'Duplikat',
            ])
            ->assertSessionHasErrors('code');
    }

    public function test_item_requires_name(): void
    {
        $this->actingAs($this->user)
            ->from(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.items.store', ['tenant' => $this->tenant->code]), ['code' => 'ITM-101'])
            ->assertSessionHasErrors('name');
    }

    public function test_item_can_be_updated(): void
    {
        $item = Item::factory()->create(['name' => 'Lama']);

        $this->actingAs($this->user)
            ->patch(route('tenant.items.update', ['tenant' => $this->tenant->code, 'item' => $item->id]), [
                'code' => $item->code,
                'name' => 'Baru',
            ])
            ->assertRedirect();

        $this->assertSame('Baru', $item->fresh()->name);
    }

    public function test_item_from_another_tenant_cannot_be_updated(): void
    {
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreign = Item::factory()->create();
        $foreign->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->patch(route('tenant.items.update', ['tenant' => $this->tenant->code, 'item' => $foreign->id]), [
                'code' => 'X',
                'name' => 'X',
            ])
            ->assertNotFound();
    }

    public function test_item_can_be_deleted(): void
    {
        $item = Item::factory()->create();

        $this->actingAs($this->user)
            ->delete(route('tenant.items.destroy', ['tenant' => $this->tenant->code, 'item' => $item->id]))
            ->assertRedirect();

        $this->assertSame(0, Item::withoutGlobalScopes()->count());
    }

    public function test_batch_assign_category_updates_selected_items(): void
    {
        $category = Category::factory()->create();
        $items = Item::factory()->count(3)->create(['category_id' => null]);

        $this->actingAs($this->user)
            ->from(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.items.batch-category', ['tenant' => $this->tenant->code]), [
                'ids' => $items->pluck('id')->all(),
                'category_id' => $category->id,
            ])
            ->assertRedirect();

        $this->assertSame(3, Item::where('category_id', $category->id)->count());
    }

    public function test_batch_assign_category_does_not_touch_other_items(): void
    {
        $category = Category::factory()->create();
        $other = Category::factory()->create();
        $target = Item::factory()->create(['category_id' => $other->id]);
        $untouched = Item::factory()->create(['category_id' => $other->id]);

        $this->actingAs($this->user)
            ->from(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.items.batch-category', ['tenant' => $this->tenant->code]), [
                'ids' => [$target->id],
                'category_id' => $category->id,
            ])
            ->assertRedirect();

        $this->assertSame($category->id, $target->fresh()->category_id);
        $this->assertSame($other->id, $untouched->fresh()->category_id);
    }

    public function test_batch_assign_category_rejects_category_from_another_tenant(): void
    {
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $category = Category::factory()->create();
        $category->forceFill(['tenant_id' => 'other'])->save();
        $item = Item::factory()->create(['category_id' => null]);

        $this->actingAs($this->user)
            ->from(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.items.batch-category', ['tenant' => $this->tenant->code]), [
                'ids' => [$item->id],
                'category_id' => $category->id,
            ])
            ->assertSessionHasErrors('category_id');

        $this->assertNull($item->fresh()->category_id);
    }

    public function test_batch_assign_category_requires_ids(): void
    {
        $this->actingAs($this->user)
            ->from(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.items.batch-category', ['tenant' => $this->tenant->code]), [])
            ->assertSessionHasErrors(['ids']);
    }

    public function test_batch_assign_category_can_clear_category(): void
    {
        $category = Category::factory()->create();
        $items = Item::factory()->count(2)->create(['category_id' => $category->id]);

        $this->actingAs($this->user)
            ->from(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.items.batch-category', ['tenant' => $this->tenant->code]), [
                'ids' => $items->pluck('id')->all(),
                'category_id' => '',
            ])
            ->assertRedirect();

        $this->assertSame(0, Item::where('category_id', $category->id)->count());
    }

    public function test_batch_assign_category_only_updates_current_tenants_items(): void
    {
        $category = Category::factory()->create();
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreign = Item::factory()->create(['category_id' => null]);
        $foreign->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->from(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.items.batch-category', ['tenant' => $this->tenant->code]), [
                'ids' => [$foreign->id],
                'category_id' => $category->id,
            ])
            ->assertRedirect();

        $this->assertNull($foreign->fresh()->category_id);
    }
}
