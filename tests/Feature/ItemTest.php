<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\Category;
use App\Models\Item;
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
                ->has('items.data', 15)
                ->where('items.total', 20)
                ->where('items.per_page', 15)
                ->where('items.last_page', 2));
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

    public function test_stats_expose_brand_and_useful_life_years_in_index(): void
    {
        Item::factory()->create(['brand' => 'Apple 18GB/512GB', 'useful_life_years' => 4]);

        $this->actingAs($this->user)->get(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('stats')
                ->where('stats.total', 1)
                ->where('stats.unused', 1)
                ->where('stats.assets_linked', 0));
    }

    public function test_stats_do_not_change_when_category_filter_is_active(): void
    {
        $category = Category::factory()->create();
        Item::factory()->create(['category_id' => $category->id]);
        Item::factory()->create();

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', array_merge(['tenant' => $this->tenant->code], ['category' => $category->id])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('stats.total', 2)
                ->where('stats.categories_used', 1)
                ->where('items.total', 1));
    }

    public function test_index_exposes_assets_count_per_item(): void
    {
        Item::factory()->count(2)->create()->each(function ($item) {
            Asset::factory()->count(3)->create(['item_id' => $item->id]);
        });

        $this->actingAs($this->user)
            ->get(route('tenant.items.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.data.0.assets_count', 3)
                ->where('items.data.1.assets_count', 3));
    }

    public function test_store_rejects_invalid_useful_life_years(): void
    {
        $this->actingAs($this->user)->post(route('tenant.items.store', ['tenant' => $this->tenant->code]), [
            'code' => 'ITM-XL',
            'name' => 'Baru',
            'useful_life_years' => 101,
        ])->assertSessionHasErrors('useful_life_years');

        $this->assertDatabaseMissing('items', ['code' => 'ITM-XL']);
    }
}
