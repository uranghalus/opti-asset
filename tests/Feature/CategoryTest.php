<?php

namespace Tests\Feature;

use App\Enums\ClassificationLevel;
use App\Models\AssetCategory;
use App\Models\AssetCluster;
use App\Models\AssetGroup;
use App\Models\AssetSubCluster;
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

class CategoryTest extends TestCase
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

        foreach (['asset.category.view', 'asset.category.create', 'asset.category.edit', 'asset.category.delete'] as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);
        $this->user->givePermissionTo(['asset.category.view', 'asset.category.create', 'asset.category.edit', 'asset.category.delete']);
    }

    public function test_index_renders_categories_with_pagination(): void
    {
        $group = AssetGroup::factory()->create();

        Category::factory()->count(20)->create([
            'classification_id' => $group->id,
            'classification_type' => ClassificationLevel::GROUP,
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('categories/Index')
                ->has('categories.data', 8)
                ->where('categories.total', 20)
                ->where('categories.per_page', 8)
                ->where('categories.last_page', 3)
                ->has('groups', 1)
                ->has('stats')
                ->has('level_counts')
                ->where('filters.per_page', 8));
    }

    public function test_index_searches_categories_by_name_or_code(): void
    {
        Category::factory()->create([
            'code' => '01.01',
            'name' => 'Komputer & Laptop',
        ]);
        Category::factory()->create([
            'code' => '01.02',
            'name' => 'Printer',
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', array_merge(['tenant' => $this->tenant->code], ['search' => 'Komputer'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.total', 1)
                ->where('categories.data.0.name', 'Komputer & Laptop')
                ->where('filters.search', 'Komputer'));

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', array_merge(['tenant' => $this->tenant->code], ['search' => '01.02'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.total', 1)
                ->where('categories.data.0.code', '01.02'));
    }

    public function test_index_sorts_categories_by_name_and_code(): void
    {
        Category::factory()->create(['name' => 'Zulu', 'code' => '02']);
        Category::factory()->create(['name' => 'Alpha', 'code' => '01']);

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', array_merge(['tenant' => $this->tenant->code], ['sort' => 'name'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.data.0.name', 'Alpha')
                ->where('categories.data.1.name', 'Zulu'));

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', array_merge(['tenant' => $this->tenant->code], ['sort' => '-code'])))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.data.0.code', '02')
                ->where('categories.data.1.code', '01'));
    }

    public function test_index_only_lists_current_tenants_categories(): void
    {
        Category::factory()->create(['name' => 'Milik Saya']);

        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreign = Category::factory()->create(['name' => 'Asing']);
        $foreign->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page->where('categories.total', 1));
    }

    public function test_index_loads_classification_options_for_the_form(): void
    {
        $group = AssetGroup::factory()->create(['name' => 'Bangunan']);
        $category = AssetCategory::factory()->create([
            'asset_group_id' => $group->id,
            'name' => 'Kategori A',
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(
                fn (Assert $page) => $page
                    ->has('optionCategories', 1)
                    ->where('optionCategories.0.asset_group_id', $group->id)
                    ->where('optionCategories.0.id', $category->id)
            );
    }

    public function test_index_serializes_the_classification_chain(): void
    {
        $group = AssetGroup::factory()->create(['code' => '01', 'name' => 'Elektronik']);
        $category = AssetCategory::factory()->create([
            'asset_group_id' => $group->id,
            'code' => '01',
            'name' => 'Komputer',
        ]);
        $cluster = AssetCluster::factory()->create([
            'asset_category_id' => $category->id,
            'code' => '01',
            'name' => 'Laptop',
        ]);
        $subCluster = AssetSubCluster::factory()->create([
            'asset_cluster_id' => $cluster->id,
            'code' => '01',
            'name' => 'Notebook',
        ]);

        Category::factory()->create([
            'code' => '01.01.01.01',
            'classification_id' => $subCluster->id,
            'classification_type' => ClassificationLevel::SUBCLUSTER,
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.data.0.classification_type', 'SUBCLUSTER')
                ->where('categories.data.0.chain.0.name', 'Elektronik')
                ->where('categories.data.0.chain.1.name', 'Komputer')
                ->where('categories.data.0.chain.2.name', 'Laptop')
                ->where('categories.data.0.chain.3.name', 'Notebook'));
    }

    public function test_category_can_be_created_at_group_level(): void
    {
        $group = AssetGroup::factory()->create(['code' => '01', 'name' => 'Elektronik']);

        $this->actingAs($this->user)->post(route('tenant.categories.store', ['tenant' => $this->tenant->code]), [
            'name' => 'Elektronik',
            'classification_type' => ClassificationLevel::GROUP->value,
            'classification_id' => $group->id,
        ])->assertRedirect();

        $category = Category::first();

        $this->assertNotNull($category);
        $this->assertSame($this->tenant->id, $category->tenant_id);
        $this->assertSame('Elektronik', $category->name);
        $this->assertSame('01', $category->code);
        $this->assertSame(ClassificationLevel::GROUP, $category->classification_type);
        $this->assertSame($group->id, $category->classification_id);
    }

    public function test_category_code_built_from_selected_level(): void
    {
        $group = AssetGroup::factory()->create(['code' => '01']);
        $category = AssetCategory::factory()->create([
            'asset_group_id' => $group->id,
            'code' => '01',
        ]);

        $this->actingAs($this->user)->post(route('tenant.categories.store', ['tenant' => $this->tenant->code]), [
            'name' => 'Komputer',
            'classification_type' => ClassificationLevel::CATEGORY->value,
            'classification_id' => $category->id,
        ])->assertRedirect();

        $this->assertSame('01.01', Category::first()->code);
    }

    public function test_category_name_is_required(): void
    {
        $group = AssetGroup::factory()->create();

        $this->actingAs($this->user)
            ->from(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.categories.store', ['tenant' => $this->tenant->code]), [
                'name' => '',
                'classification_type' => ClassificationLevel::GROUP->value,
                'classification_id' => $group->id,
            ])
            ->assertSessionHasErrors('name');
    }

    public function test_category_classification_type_must_be_valid(): void
    {
        $group = AssetGroup::factory()->create();

        $this->actingAs($this->user)
            ->from(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.categories.store', ['tenant' => $this->tenant->code]), [
                'name' => 'X',
                'classification_type' => 'BOGUS',
                'classification_id' => $group->id,
            ])
            ->assertSessionHasErrors('classification_type');
    }

    public function test_category_classification_id_is_required(): void
    {
        $this->actingAs($this->user)
            ->from(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.categories.store', ['tenant' => $this->tenant->code]), [
                'name' => 'X',
                'classification_type' => ClassificationLevel::GROUP->value,
                'classification_id' => '',
            ])
            ->assertSessionHasErrors('classification_id');
    }

    public function test_category_cannot_point_to_a_missing_classification_node(): void
    {
        $this->actingAs($this->user)
            ->from(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.categories.store', ['tenant' => $this->tenant->code]), [
                'name' => 'X',
                'classification_type' => ClassificationLevel::GROUP->value,
                'classification_id' => (string) fake()->uuid(),
            ])
            ->assertNotFound();
    }

    public function test_category_cannot_point_to_another_tenants_classification_node(): void
    {
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreignGroup = AssetGroup::factory()->create();
        $foreignGroup->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->from(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.categories.store', ['tenant' => $this->tenant->code]), [
                'name' => 'X',
                'classification_type' => ClassificationLevel::GROUP->value,
                'classification_id' => $foreignGroup->id,
            ])
            ->assertNotFound();
    }

    public function test_category_can_be_updated(): void
    {
        $initialGroup = AssetGroup::factory()->create(['code' => '01']);
        $category = Category::factory()->create([
            'name' => 'Lama',
            'classification_id' => $initialGroup->id,
            'classification_type' => ClassificationLevel::GROUP,
        ]);

        $group = AssetGroup::factory()->create(['code' => '02']);
        $categoryNode = AssetCategory::factory()->create([
            'asset_group_id' => $group->id,
            'code' => '01',
        ]);

        $this->actingAs($this->user)
            ->patch(route('tenant.categories.update', ['tenant' => $this->tenant->code, 'category' => $category->id]), [
                'name' => 'Baru',
                'classification_type' => ClassificationLevel::CATEGORY->value,
                'classification_id' => $categoryNode->id,
            ])
            ->assertRedirect();

        $category->refresh();

        $this->assertSame('Baru', $category->name);
        $this->assertSame('02.01', $category->code);
        $this->assertSame($categoryNode->id, $category->classification_id);
    }

    public function test_category_from_another_tenant_cannot_be_updated(): void
    {
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreign = Category::factory()->create();
        $foreign->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->patch(route('tenant.categories.update', ['tenant' => $this->tenant->code, 'category' => $foreign->id]), [
                'name' => 'X',
                'classification_type' => ClassificationLevel::GROUP->value,
                'classification_id' => $foreign->classification_id,
            ])
            ->assertNotFound();
    }

    public function test_category_can_be_deleted(): void
    {
        $category = Category::factory()->create();

        $this->actingAs($this->user)
            ->delete(route('tenant.categories.destroy', ['tenant' => $this->tenant->code, 'category' => $category->id]))
            ->assertRedirect();

        $this->assertSame(0, Category::withoutGlobalScopes()->count());
    }

    public function test_category_from_another_tenant_cannot_be_deleted(): void
    {
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreign = Category::factory()->create();
        $foreign->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->delete(route('tenant.categories.destroy', ['tenant' => $this->tenant->code, 'category' => $foreign->id]))
            ->assertNotFound();

        $this->assertSame(1, Category::withoutGlobalScopes()->count());
    }

    public function test_categories_can_be_bulk_deleted(): void
    {
        Category::factory()->count(3)->create();
        $ids = Category::query()->pluck('id')->all();

        $this->actingAs($this->user)
            ->from(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->delete(route('tenant.categories.destroy-bulk', ['tenant' => $this->tenant->code]), ['ids' => $ids])
            ->assertRedirect();

        $this->assertSame(0, Category::withoutGlobalScopes()->count());
    }

    public function test_generate_creates_one_category_for_each_leaf_node(): void
    {
        $groupA = AssetGroup::factory()->create(['code' => '01', 'name' => 'Elektronik']);
        $categoryA = AssetCategory::factory()->create([
            'asset_group_id' => $groupA->id,
            'code' => '01',
            'name' => 'Komputer',
        ]);
        $clusterA = AssetCluster::factory()->create([
            'asset_category_id' => $categoryA->id,
            'code' => '01',
            'name' => 'Laptop',
        ]);
        AssetSubCluster::factory()->create([
            'asset_cluster_id' => $clusterA->id,
            'code' => '01',
            'name' => 'Notebook',
        ]);
        AssetSubCluster::factory()->create([
            'asset_cluster_id' => $clusterA->id,
            'code' => '02',
            'name' => 'Ultrabook',
        ]);

        // Golongan tanpa kategori.
        AssetGroup::factory()->create(['code' => '02', 'name' => 'Furnitur']);

        // Kategori tanpa cluster.
        $groupC = AssetGroup::factory()->create(['code' => '03', 'name' => 'Kendaraan']);
        AssetCategory::factory()->create([
            'asset_group_id' => $groupC->id,
            'code' => '01',
            'name' => 'Motor',
        ]);

        // Cluster tanpa sub-cluster.
        $groupD = AssetGroup::factory()->create(['code' => '04', 'name' => 'Gedung']);
        $categoryD = AssetCategory::factory()->create([
            'asset_group_id' => $groupD->id,
            'code' => '01',
            'name' => 'Ruang',
        ]);
        AssetCluster::factory()->create([
            'asset_category_id' => $categoryD->id,
            'code' => '01',
            'name' => 'Lobby',
        ]);

        $this->actingAs($this->user)
            ->from(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.categories.generate', ['tenant' => $this->tenant->code]))
            ->assertRedirect()
            ->assertInertiaFlash('generate_summary.created', 5)
            ->assertInertiaFlash('generate_summary.skipped', 0)
            ->assertInertiaFlash('generate_summary.total', 5);

        $this->assertSame(5, Category::query()->count());
        $this->assertSame(
            ['01.01.01.01', '01.01.01.02', '02', '03.01', '04.01.01'],
            Category::query()->orderBy('code')->pluck('code')->all(),
        );

        $notebook = Category::query()->where('code', '01.01.01.01')->firstOrFail();
        $this->assertSame('Notebook', $notebook->name);
        $this->assertSame(ClassificationLevel::SUBCLUSTER, $notebook->classification_type);

        $furniture = Category::query()->where('code', '02')->firstOrFail();
        $this->assertSame(ClassificationLevel::GROUP, $furniture->classification_type);

        $lobby = Category::query()->where('code', '04.01.01')->firstOrFail();
        $this->assertSame(ClassificationLevel::CLUSTER, $lobby->classification_type);
    }

    public function test_generate_skips_categories_that_already_exist(): void
    {
        $existingGroup = AssetGroup::factory()->create(['code' => '01', 'name' => 'Elektronik']);
        Category::factory()->create([
            'name' => 'Elektronik',
            'code' => '01',
            'classification_id' => $existingGroup->id,
            'classification_type' => ClassificationLevel::GROUP,
        ]);

        $group = AssetGroup::factory()->create(['code' => '02', 'name' => 'Furnitur']);
        AssetCategory::factory()->create([
            'asset_group_id' => $group->id,
            'code' => '01',
            'name' => 'Meja',
        ]);

        $this->actingAs($this->user)
            ->from(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.categories.generate', ['tenant' => $this->tenant->code]))
            ->assertRedirect()
            ->assertInertiaFlash('generate_summary.created', 1)
            ->assertInertiaFlash('generate_summary.skipped', 1);

        $this->assertSame(2, Category::query()->count());

        $this->actingAs($this->user)
            ->from(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.categories.generate', ['tenant' => $this->tenant->code]))
            ->assertRedirect()
            ->assertInertiaFlash('generate_summary.created', 0)
            ->assertInertiaFlash('generate_summary.skipped', 2);

        $this->assertSame(2, Category::query()->count());
    }

    public function test_generate_only_uses_the_current_tenants_classification(): void
    {
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreignGroup = AssetGroup::factory()->create(['code' => '01', 'name' => 'Asing']);
        $foreignGroup->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->from(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.categories.generate', ['tenant' => $this->tenant->code]))
            ->assertRedirect()
            ->assertInertiaFlash('generate_summary.created', 0)
            ->assertInertiaFlash('generate_summary.total', 0);

        $this->assertSame(0, Category::query()->count());
    }

    public function test_bulk_delete_requires_ids(): void
    {
        $this->actingAs($this->user)
            ->from(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->delete(route('tenant.categories.destroy-bulk', ['tenant' => $this->tenant->code]), ['ids' => []])
            ->assertSessionHasErrors(['ids']);

        $this->assertSame(0, Category::withoutGlobalScopes()->count());
    }

    public function test_index_provides_catalog_stats(): void
    {
        $group = AssetGroup::factory()->create();
        $linked = Category::factory()->create([
            'classification_id' => $group->id,
            'classification_type' => ClassificationLevel::GROUP,
        ]);
        Category::factory()->create([
            'name' => 'Tanpa Klasifikasi',
            'classification_id' => null,
            'classification_type' => null,
        ]);
        Item::factory()->create(['category_id' => $linked->id]);

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('stats.total_categories', 2)
                ->where('stats.linked_classification', 1)
                ->where('stats.used_categories', 1)
                ->where('stats.unused_categories', 1)
                ->where('stats.linked_items', 1));
    }

    public function test_index_stats_ignore_filters_and_pagination(): void
    {
        $group = AssetGroup::factory()->create();
        Category::factory()->count(20)->create([
            'classification_id' => $group->id,
            'classification_type' => ClassificationLevel::GROUP,
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code, 'search' => 'no-match', 'per_page' => 8]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.total', 0)
                ->where('stats.total_categories', 20)
                ->where('level_counts.all', 0)
                ->where('level_counts.GROUP', 0));
    }

    public function test_index_provides_level_counts_and_filters_by_level(): void
    {
        $group = AssetGroup::factory()->create(['name' => 'Elektronik']);
        $assetCategory = AssetCategory::factory()->create(['asset_group_id' => $group->id]);
        $cluster = AssetCluster::factory()->create(['asset_category_id' => $assetCategory->id]);
        $subCluster = AssetSubCluster::factory()->create(['asset_cluster_id' => $cluster->id]);

        Category::factory()->create(['classification_id' => $group->id, 'classification_type' => ClassificationLevel::GROUP]);
        Category::factory()->create(['classification_id' => $assetCategory->id, 'classification_type' => ClassificationLevel::CATEGORY]);
        Category::factory()->create(['classification_id' => $cluster->id, 'classification_type' => ClassificationLevel::CLUSTER]);
        Category::factory()->create(['classification_id' => $subCluster->id, 'classification_type' => ClassificationLevel::SUBCLUSTER]);

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('level_counts.all', 4)
                ->where('level_counts.GROUP', 1)
                ->where('level_counts.CATEGORY', 1)
                ->where('level_counts.CLUSTER', 1)
                ->where('level_counts.SUBCLUSTER', 1)
                ->where('filters.level', ''));

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code, 'level' => 'CATEGORY']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.total', 1)
                ->where('categories.data.0.classification_type', 'CATEGORY')
                ->where('level_counts.GROUP', 1));

        // Nilai level asing diabaikan (semua hasil tetap tampil).
        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code, 'level' => 'BOGUS']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.total', 4)
                ->where('filters.level', ''));
    }

    public function test_index_filters_categories_by_group(): void
    {
        $groupA = AssetGroup::factory()->create(['name' => 'Elektronik']);
        $categoryA = AssetCategory::factory()->create(['asset_group_id' => $groupA->id]);
        $clusterA = AssetCluster::factory()->create(['asset_category_id' => $categoryA->id]);
        $subClusterA = AssetSubCluster::factory()->create(['asset_cluster_id' => $clusterA->id]);
        $groupB = AssetGroup::factory()->create(['name' => 'Furnitur']);

        $inA = [
            Category::factory()->create(['classification_id' => $groupA->id, 'classification_type' => ClassificationLevel::GROUP])->id,
            Category::factory()->create(['classification_id' => $categoryA->id, 'classification_type' => ClassificationLevel::CATEGORY])->id,
            Category::factory()->create(['classification_id' => $clusterA->id, 'classification_type' => ClassificationLevel::CLUSTER])->id,
            Category::factory()->create(['classification_id' => $subClusterA->id, 'classification_type' => ClassificationLevel::SUBCLUSTER])->id,
        ];
        $inB = Category::factory()->create(['classification_id' => $groupB->id, 'classification_type' => ClassificationLevel::GROUP]);
        $unlinked = Category::factory()->create(['classification_id' => null, 'classification_type' => null]);

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code, 'group' => $groupA->id]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.total', 4)
                ->where('filters.group', $groupA->id)
                ->has('categories.data', 4));

        $this->assertNotContains($inB->id, $inA);
        $this->assertNotContains($unlinked->id, $inA);

        // Group asing diabaikan.
        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code, 'group' => 'UNKNOWN']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.total', 6)
                ->where('filters.group', ''));
    }

    public function test_index_filters_categories_by_usage_status(): void
    {
        $used = Category::factory()->create(['name' => 'Dipakai']);
        $unused = Category::factory()->create(['name' => 'Menganggur']);
        Item::factory()->create(['category_id' => $used->id]);

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code, 'status' => 'used']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.total', 1)
                ->where('categories.data.0.id', $used->id)
                ->where('filters.status', 'used'));

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code, 'status' => 'unused']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.total', 1)
                ->where('categories.data.0.id', $unused->id));

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code, 'status' => 'bogus']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.total', 2)
                ->where('filters.status', ''));
    }

    public function test_index_limits_per_page_values(): void
    {
        $group = AssetGroup::factory()->create();
        Category::factory()->count(20)->create([
            'classification_id' => $group->id,
            'classification_type' => ClassificationLevel::GROUP,
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page
                ->has('categories.data', 8)
                ->where('categories.per_page', 8)
                ->where('filters.per_page', 8));

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code, 'per_page' => 16]))
            ->assertInertia(fn (Assert $page) => $page
                ->has('categories.data', 16)
                ->where('categories.per_page', 16));

        // Nilai per_page asing jatuh ke default 8.
        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code, 'per_page' => 7]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.per_page', 8)
                ->where('filters.per_page', 8));
    }

    public function test_index_serializes_item_count_per_category(): void
    {
        $category = Category::factory()->create(['name' => 'Banyak Item']);
        Item::factory()->count(2)->create(['category_id' => $category->id]);
        $empty = Category::factory()->create(['name' => 'Kosong']);

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code, 'sort' => 'name']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('categories.data.0.name', 'Banyak Item')
                ->where('categories.data.0.item_count', 2)
                ->where('categories.data.1.name', 'Kosong')
                ->where('categories.data.1.item_count', 0));
    }

    public function test_stats_and_level_counts_respect_tenant_isolation(): void
    {
        $group = AssetGroup::factory()->create();
        $mine = Category::factory()->create([
            'classification_id' => $group->id,
            'classification_type' => ClassificationLevel::GROUP,
        ]);
        Item::factory()->create(['category_id' => $mine->id]);

        $other = Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $other->makeCurrent();
        $otherGroup = AssetGroup::factory()->create();
        $foreignCategory = Category::factory()->create([
            'classification_id' => $otherGroup->id,
            'classification_type' => ClassificationLevel::GROUP,
        ]);
        Item::factory()->create(['category_id' => $foreignCategory->id]);
        $this->tenant->makeCurrent();

        $this->actingAs($this->user)
            ->get(route('tenant.categories.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('stats.total_categories', 1)
                ->where('stats.used_categories', 1)
                ->where('stats.linked_items', 1)
                ->where('level_counts.all', 1)
                ->where('level_counts.GROUP', 1));
    }
}
