<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\AssetCategory;
use App\Models\AssetCluster;
use App\Models\AssetGroup;
use App\Models\AssetSubCluster;
use App\Models\Item;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Inertia\Testing\AssertableInertia as Assert;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\XLSX\Writer;
use Spatie\Multitenancy\Events\MadeTenantCurrentEvent;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class AssetClassificationTest extends TestCase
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
        Cache::flush();

        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $this->tenant = Tenant::create(['id' => 'acme', 'code' => 'acme', 'name' => 'Acme Corp']);
        $this->tenant->makeCurrent();

        foreach (['asset.classification.view', 'asset.classification.create', 'asset.classification.edit', 'asset.classification.delete'] as $name) {
            Permission::create(['name' => $name, 'guard_name' => 'web']);
        }

        $role = Role::create(['name' => 'super-admin', 'guard_name' => 'web']);
        $role->givePermissionTo(['asset.classification.view', 'asset.classification.create', 'asset.classification.edit', 'asset.classification.delete']);

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);
        $this->user->assignRole('super-admin');
    }

    public function test_index_renders_classification_tree(): void
    {
        $group = AssetGroup::factory()->create(['code' => '01', 'name' => 'Elektronik']);
        $category = AssetCategory::factory()->create([
            'asset_group_id' => $group->id,
            'code' => '01.01',
            'name' => 'Komputer',
        ]);
        AssetCluster::factory()->create(['asset_category_id' => $category->id]);

        $this->actingAs($this->user)
            ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('asset-classification')
                ->has('groups', 1)
                ->where('groups.0.code', '01')
                ->where('groups.0.child_count', 1)
                ->where('groups.0.children.0.code', '01.01')
                ->where('groups.0.children.0.child_count', 1));
    }

    public function test_index_only_lists_current_tenants_groups(): void
    {
        AssetGroup::factory()->create(['name' => 'Milik Saya']);
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreign = AssetGroup::factory()->create(['name' => 'Asing']);
        $foreign->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page->has('groups', 1));
    }

    public function test_group_can_be_created(): void
    {
        $this->actingAs($this->user)->post(route('tenant.asset-classification.groups.store', ['tenant' => $this->tenant->code]), [
            'classification_type' => 'peralatan',
            'code' => '02',
            'name' => 'Mesin',
            'description' => 'Peralatan produksi',
        ])->assertRedirect();

        $group = AssetGroup::first();

        $this->assertNotNull($group);
        $this->assertSame($this->tenant->id, $group->tenant_id);
        $this->assertSame('Mesin', $group->name);
        $this->assertSame('peralatan', $group->classification_type?->value);
    }

    public function test_group_name_is_required(): void
    {
        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.groups.store', ['tenant' => $this->tenant->code]), ['code' => '01'])
            ->assertSessionHasErrors('name');
    }

    public function test_group_code_must_be_unique_within_tenant(): void
    {
        AssetGroup::factory()->create(['code' => '01']);

        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.groups.store', ['tenant' => $this->tenant->code]), [
                'classification_type' => 'aktiva_tetap',
                'code' => '01',
                'name' => 'Duplikat',
            ])
            ->assertSessionHasErrors('code');
    }

    public function test_group_classification_type_is_required(): void
    {
        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.groups.store', ['tenant' => $this->tenant->code]), ['code' => '03', 'name' => 'Tanpa Tipe'])
            ->assertSessionHasErrors('classification_type');
    }

    public function test_same_group_code_allowed_in_another_tenant(): void
    {
        AssetGroup::factory()->create(['code' => '01']);

        $otherTenant = Tenant::create(['id' => 'beta', 'code' => 'beta', 'name' => 'Beta Corp']);
        $this->user->update(['tenant_id' => $otherTenant->id]);

        $this->actingAs($this->user)
            ->post(route('tenant.asset-classification.groups.store', ['tenant' => $otherTenant->code]), [
                'classification_type' => 'aktiva_tetap',
                'code' => '01',
                'name' => 'Golongan',
            ])
            ->assertRedirect();

        $this->assertSame(2, AssetGroup::withoutGlobalScopes()->count());
    }

    public function test_group_can_keep_its_own_code_on_update(): void
    {
        $group = AssetGroup::factory()->create(['code' => '01']);

        $this->actingAs($this->user)
            ->patch(route('tenant.asset-classification.groups.update', ['tenant' => $this->tenant->code, 'group' => $group->id]), [
                'code' => '01',
                'name' => 'Tetap',
            ])
            ->assertRedirect();
    }

    public function test_group_can_be_updated(): void
    {
        $group = AssetGroup::factory()->create(['name' => 'Lama']);

        $this->actingAs($this->user)
            ->patch(route('tenant.asset-classification.groups.update', ['tenant' => $this->tenant->code, 'group' => $group->id]), [
                'name' => 'Baru',
            ])
            ->assertRedirect();

        $this->assertSame('Baru', $group->fresh()->name);
    }

    public function test_group_from_another_tenant_cannot_be_updated(): void
    {
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreignGroup = AssetGroup::factory()->create();
        $foreignGroup->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->patch(route('tenant.asset-classification.groups.update', ['tenant' => $this->tenant->code, 'group' => $foreignGroup->id]), [
                'name' => 'X',
            ])
            ->assertNotFound();
    }

    public function test_category_can_be_created_under_group(): void
    {
        $group = AssetGroup::factory()->create();

        $this->actingAs($this->user)->post(route('tenant.asset-classification.categories.store', ['tenant' => $this->tenant->code]), [
            'asset_group_id' => $group->id,
            'classification_type' => 'aktiva_tetap',
            'code' => '01.01',
            'name' => 'Komputer',
        ])->assertRedirect();

        $category = AssetCategory::first();

        $this->assertNotNull($category);
        $this->assertSame($group->id, $category->asset_group_id);
        $this->assertSame($this->tenant->id, $category->tenant_id);
    }

    public function test_category_type_must_match_its_group(): void
    {
        $group = AssetGroup::factory()->peralatan()->create();

        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.categories.store', ['tenant' => $this->tenant->code]), [
                'asset_group_id' => $group->id,
                'classification_type' => 'aktiva_tetap',
                'name' => 'Kategori Salah Tipe',
            ])
            ->assertSessionHasErrors('classification_type');
    }

    public function test_category_cannot_be_created_under_another_tenants_group(): void
    {
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreignGroup = AssetGroup::factory()->create();
        $foreignGroup->forceFill(['tenant_id' => 'other'])->save();

        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.categories.store', ['tenant' => $this->tenant->code]), [
                'asset_group_id' => $foreignGroup->id,
                'classification_type' => 'aktiva_tetap',
                'name' => 'Kategori Asing',
            ])
            ->assertNotFound();
    }

    public function test_full_hierarchy_is_returned_nested(): void
    {
        $group = AssetGroup::factory()->create();
        $category = AssetCategory::factory()->create(['asset_group_id' => $group->id]);
        $cluster = AssetCluster::factory()->create(['asset_category_id' => $category->id]);
        AssetSubCluster::factory()->create([
            'asset_cluster_id' => $cluster->id,
            'name' => 'Server Rack',
            'notes' => 'Rak server 42U',
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('groups.0.children.0.children.0.children.0.name', 'Server Rack')
                ->where('groups.0.children.0.children.0.children.0.notes', 'Rak server 42U'));
    }

    public function test_deleting_group_cascades_to_descendants(): void
    {
        $group = AssetGroup::factory()->create();
        $category = AssetCategory::factory()->create(['asset_group_id' => $group->id]);
        $cluster = AssetCluster::factory()->create(['asset_category_id' => $category->id]);
        AssetSubCluster::factory()->create(['asset_cluster_id' => $cluster->id]);

        $this->actingAs($this->user)
            ->delete(route('tenant.asset-classification.groups.destroy', ['tenant' => $this->tenant->code, 'group' => $group->id]))
            ->assertRedirect();

        $this->assertSame(0, AssetGroup::withoutGlobalScopes()->count());
        $this->assertSame(0, AssetCategory::withoutGlobalScopes()->count());
        $this->assertSame(0, AssetCluster::withoutGlobalScopes()->count());
        $this->assertSame(0, AssetSubCluster::withoutGlobalScopes()->count());
    }

    public function test_index_orders_groups_by_sort_order(): void
    {
        AssetGroup::factory()->create(['code' => '03', 'name' => 'C', 'sort_order' => 3]);
        AssetGroup::factory()->create(['code' => '01', 'name' => 'A', 'sort_order' => 1]);
        AssetGroup::factory()->create(['code' => '02', 'name' => 'B', 'sort_order' => 2]);

        $this->actingAs($this->user)
            ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('groups.0.name', 'A')
                ->where('groups.1.name', 'B')
                ->where('groups.2.name', 'C'));
    }

    public function test_tree_cache_is_flushed_after_write(): void
    {
        AssetGroup::factory()->create(['code' => '01', 'name' => 'Lama']);

        $this->actingAs($this->user)
            ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page->where('groups.0.name', 'Lama'));

        $this->assertTrue(Cache::has("classification.tree.{$this->tenant->id}"));

        $group = AssetGroup::firstOrFail();
        $group->update(['name' => 'Baru']);

        $this->assertFalse(Cache::has("classification.tree.{$this->tenant->id}"));

        $this->actingAs($this->user)
            ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->assertInertia(fn (Assert $page) => $page->where('groups.0.name', 'Baru'));
    }

    public function test_index_recovers_from_legacy_cache_shape(): void
    {
        $group = AssetGroup::factory()->create(['code' => '01', 'name' => 'Grup Asli']);

        // Simulasikan entri cache lama (bentuk groups-list polos, TTL 1 hari)
        // yang ditulis kode sebelum payload dibungkus groups+stats. Prime
        // dilakukan dari listener MadeTenantCurrentEvent — tepat saat
        // middleware membuat tenant current (prefix cache sudah dipasang,
        // sebelum controller membaca cache); prime sebelum request akan
        // hilang karena PrefixCacheTask me-reset resolved cache instances
        // dan array store test tidak membawa data antar-instance.
        Event::listen(MadeTenantCurrentEvent::class, function (): void {
            Cache::put("classification.tree.{$this->tenant->id}", ['stale-group'], now()->addDay());
        });

        $this->actingAs($this->user)
            ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('groups.0.name', 'Grup Asli')
                ->where('classification_stats.total_classifications', 1));

        $cached = Cache::get("classification.tree.{$this->tenant->id}");
        $this->assertIsArray($cached);
        $this->assertArrayHasKey('groups', $cached);
        $this->assertArrayHasKey('stats', $cached);
    }

    public function test_reorder_updates_sibling_order(): void
    {
        $first = AssetGroup::factory()->create(['code' => null, 'name' => 'Pertama']);
        $second = AssetGroup::factory()->create(['code' => null, 'name' => 'Kedua']);
        $third = AssetGroup::factory()->create(['code' => null, 'name' => 'Ketiga']);

        $this->actingAs($this->user)
            ->post(route('tenant.asset-classification.reorder', ['tenant' => $this->tenant->code]), [
                'level' => 'group',
                'parent_id' => null,
                'ids' => [$third->id, $first->id, $second->id],
            ])
            ->assertRedirect();

        $this->assertSame(0, $third->fresh()->sort_order);
        $this->assertSame(1, $first->fresh()->sort_order);
        $this->assertSame(2, $second->fresh()->sort_order);
    }

    public function test_reorder_moves_category_between_groups(): void
    {
        $sourceGroup = AssetGroup::factory()->create(['code' => null]);
        $targetGroup = AssetGroup::factory()->create(['code' => null]);
        $category = AssetCategory::factory()->create(['asset_group_id' => $sourceGroup->id]);

        $this->actingAs($this->user)
            ->post(route('tenant.asset-classification.reorder', ['tenant' => $this->tenant->code]), [
                'level' => 'category',
                'parent_id' => $targetGroup->id,
                'ids' => [$category->id],
            ])
            ->assertRedirect();

        $this->assertSame($targetGroup->id, $category->fresh()->asset_group_id);
        $this->assertSame(0, $category->fresh()->sort_order);
    }

    public function test_reorder_rejects_ids_from_another_tenant(): void
    {
        Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $foreignGroup = AssetGroup::factory()->create();
        $foreignGroup->forceFill(['tenant_id' => 'other'])->save();
        $own = AssetGroup::factory()->create(['code' => null]);

        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.reorder', ['tenant' => $this->tenant->code]), [
                'level' => 'group',
                'parent_id' => null,
                'ids' => [$foreignGroup->id, $own->id],
            ])
            ->assertSessionHasErrors('ids');

        $this->assertSame(0, $own->fresh()->sort_order);
    }

    public function test_import_creates_full_hierarchy(): void
    {
        $this->actingAs($this->user)
            ->post(route('tenant.asset-classification.import', ['tenant' => $this->tenant->code]), [
                'rows' => [
                    ['level' => 'group', 'tipe' => 'peralatan', 'code' => '01', 'name' => 'Elektronik'],
                    ['level' => 'category', 'tipe' => 'peralatan', 'code' => '01.01', 'name' => 'Komputer', 'parent_code' => '01'],
                    ['level' => 'cluster', 'tipe' => 'peralatan', 'code' => '01.01.01', 'name' => 'Desktop', 'parent_code' => '01.01'],
                    ['level' => 'sub-cluster', 'tipe' => 'peralatan', 'name' => 'Workstation', 'parent_code' => '01.01.01'],
                ],
            ])
            ->assertRedirect();

        $this->assertSame(1, AssetGroup::withoutGlobalScopes()->count());
        $this->assertSame(1, AssetCategory::withoutGlobalScopes()->count());
        $this->assertSame(1, AssetCluster::withoutGlobalScopes()->count());
        $this->assertSame(1, AssetSubCluster::withoutGlobalScopes()->count());

        $this->assertSame(
            AssetGroup::first()?->id,
            AssetCategory::withoutGlobalScopes()->first()?->asset_group_id,
        );
        $this->assertSame(
            AssetCategory::withoutGlobalScopes()->first()?->id,
            AssetCluster::withoutGlobalScopes()->first()?->asset_category_id,
        );
    }

    public function test_import_skips_rows_with_unknown_parent(): void
    {
        $this->actingAs($this->user)
            ->post(route('tenant.asset-classification.import', ['tenant' => $this->tenant->code]), [
                'rows' => [
                    ['level' => 'category', 'tipe' => 'peralatan', 'code' => '99', 'name' => 'Yatim', 'parent_code' => 'tidak-ada'],
                ],
            ])
            ->assertRedirect();

        $this->assertSame(0, AssetCategory::withoutGlobalScopes()->count());
    }

    public function test_import_is_idempotent_for_duplicate_codes_within_parent(): void
    {
        $this->actingAs($this->user)
            ->post(route('tenant.asset-classification.import', ['tenant' => $this->tenant->code]), [
                'rows' => [
                    ['level' => 'group', 'tipe' => 'aktiva_tetap', 'code' => '01', 'name' => 'Tanah'],
                    ['level' => 'category', 'tipe' => 'aktiva_tetap', 'code' => '01.01', 'name' => 'Kavling', 'parent_code' => '01'],
                    ['level' => 'cluster', 'tipe' => 'aktiva_tetap', 'code' => '01.01.01', 'name' => 'Standar', 'parent_code' => '01.01'],
                    ['level' => 'sub-cluster', 'tipe' => 'aktiva_tetap', 'code' => '01', 'name' => 'Fire Cabinet', 'parent_code' => '01.01.01'],
                    ['level' => 'sub-cluster', 'tipe' => 'aktiva_tetap', 'code' => '01', 'name' => 'Fire Cabinet (Baru)', 'parent_code' => '01.01.01'],
                ],
            ])
            ->assertRedirect();

        $this->assertSame(1, AssetSubCluster::withoutGlobalScopes()->count());
        $this->assertSame('Fire Cabinet (Baru)', AssetSubCluster::withoutGlobalScopes()->first()?->name);
    }

    public function test_import_can_be_repeated_without_duplicating(): void
    {
        $rows = [
            ['level' => 'group', 'tipe' => 'aktiva_tetap', 'code' => '01', 'name' => 'Tanah'],
            ['level' => 'category', 'tipe' => 'aktiva_tetap', 'code' => '01.01', 'name' => 'Kavling', 'parent_code' => '01'],
            ['level' => 'cluster', 'tipe' => 'aktiva_tetap', 'code' => '01.01.01', 'name' => 'Standar', 'parent_code' => '01.01'],
            ['level' => 'sub-cluster', 'tipe' => 'aktiva_tetap', 'code' => '01', 'name' => 'Kavling 60m2', 'parent_code' => '01.01.01'],
        ];

        $this->actingAs($this->user)
            ->post(route('tenant.asset-classification.import', ['tenant' => $this->tenant->code]), ['rows' => $rows])
            ->assertRedirect();

        $this->actingAs($this->user)
            ->post(route('tenant.asset-classification.import', ['tenant' => $this->tenant->code]), ['rows' => $rows])
            ->assertRedirect();

        $this->assertSame(1, AssetGroup::withoutGlobalScopes()->count());
        $this->assertSame(1, AssetCategory::withoutGlobalScopes()->count());
        $this->assertSame(1, AssetCluster::withoutGlobalScopes()->count());
        $this->assertSame(1, AssetSubCluster::withoutGlobalScopes()->count());
    }

    public function test_import_attaches_children_to_correct_parent_when_codes_collide(): void
    {
        $this->actingAs($this->user)
            ->post(route('tenant.asset-classification.import', ['tenant' => $this->tenant->code]), [
                'rows' => [
                    ['level' => 'group', 'tipe' => 'aktiva_tetap', 'code' => '01', 'name' => 'Golongan Tanah'],
                    ['level' => 'group', 'tipe' => 'aktiva_tetap', 'code' => '02', 'name' => 'Golongan Bangunan'],
                    ['level' => 'category', 'tipe' => 'aktiva_tetap', 'code' => '01.01', 'name' => 'Tanah', 'parent_code' => '01'],
                    ['level' => 'category', 'tipe' => 'aktiva_tetap', 'code' => '02.01', 'name' => 'Tanah', 'parent_code' => '02'],
                    ['level' => 'cluster', 'tipe' => 'aktiva_tetap', 'code' => '01.01.01', 'name' => 'Standar', 'parent_code' => '01.01'],
                    ['level' => 'cluster', 'tipe' => 'aktiva_tetap', 'code' => '02.01.01', 'name' => 'Standar', 'parent_code' => '02.01'],
                    ['level' => 'sub-cluster', 'tipe' => 'aktiva_tetap', 'code' => '01', 'name' => 'Kavling 60m2', 'parent_code' => '01.01.01'],
                    ['level' => 'sub-cluster', 'tipe' => 'aktiva_tetap', 'code' => '01', 'name' => 'Kavling 100m2', 'parent_code' => '02.01.01'],
                ],
            ])
            ->assertRedirect();

        $groups = AssetGroup::withoutGlobalScopes()->orderBy('code')->get();
        $this->assertCount(2, $groups);

        $tanah01 = AssetCategory::withoutGlobalScopes()->where('asset_group_id', $groups[0]->id)->first();
        $tanah02 = AssetCategory::withoutGlobalScopes()->where('asset_group_id', $groups[1]->id)->first();

        $this->assertSame('01', $tanah01?->code);
        $this->assertSame('01', $tanah02?->code);

        $cluster01 = AssetCluster::withoutGlobalScopes()->where('asset_category_id', $tanah01->id)->first();
        $sub01 = AssetSubCluster::withoutGlobalScopes()->where('asset_cluster_id', $cluster01->id)->first();
        $this->assertSame('Kavling 60m2', $sub01?->name);

        $cluster02 = AssetCluster::withoutGlobalScopes()->where('asset_category_id', $tanah02->id)->first();
        $sub02 = AssetSubCluster::withoutGlobalScopes()->where('asset_cluster_id', $cluster02->id)->first();
        $this->assertSame('Kavling 100m2', $sub02?->name);
    }

    public function test_import_hierarchy_format_with_short_codes_and_dotted_parent_path(): void
    {
        // Simulates the exact payload produced by the fixed rowsFromSheet() when
        // parsing the 'gol asset dmb.xlsx' hierarchy format:
        //   Col1=Golongan, Col2=Kategori, Col3=Kelompok (integer), Col4=Sub.Kelompok, Col5=Uraian
        // Frontend builds parent_code as a full dotted path of all ancestors,
        // e.g. sub-cluster '01' under group='03', category='03', cluster='11'
        // gets parent_code='03.03.11'.
        $this->actingAs($this->user)
            ->post(route('tenant.asset-classification.import', ['tenant' => $this->tenant->code]), [
                'rows' => [
                    ['level' => 'group',       'tipe' => 'peralatan', 'code' => '03', 'name' => 'Layanan Peralatan & Mesin', 'parent_code' => ''],
                    ['level' => 'category',    'tipe' => 'peralatan', 'code' => '03', 'name' => 'Alat MEP',                  'parent_code' => '03'],
                    ['level' => 'cluster',     'tipe' => 'peralatan', 'code' => '11', 'name' => 'Mechanical',                'parent_code' => '03.03'],
                    ['level' => 'sub-cluster', 'tipe' => 'peralatan', 'code' => '01', 'name' => 'Travelator',                'parent_code' => '03.03.11'],
                    ['level' => 'sub-cluster', 'tipe' => 'peralatan', 'code' => '02', 'name' => 'Escalator',                 'parent_code' => '03.03.11'],
                    ['level' => 'cluster',     'tipe' => 'peralatan', 'code' => '12', 'name' => 'Pendingin',                 'parent_code' => '03.03'],
                    ['level' => 'sub-cluster', 'tipe' => 'peralatan', 'code' => '01', 'name' => 'Chiller',                   'parent_code' => '03.03.12'],
                ],
            ])
            ->assertRedirect();

        $this->assertSame(1, AssetGroup::withoutGlobalScopes()->count());
        $this->assertSame(1, AssetCategory::withoutGlobalScopes()->count());
        $this->assertSame(2, AssetCluster::withoutGlobalScopes()->count());
        $this->assertSame(3, AssetSubCluster::withoutGlobalScopes()->count());

        $group = AssetGroup::withoutGlobalScopes()->where('code', '03')->firstOrFail();
        $category = AssetCategory::withoutGlobalScopes()->where('asset_group_id', $group->id)->firstOrFail();
        $mechanical = AssetCluster::withoutGlobalScopes()
            ->where('asset_category_id', $category->id)
            ->where('code', '11')
            ->firstOrFail();
        $pendingin = AssetCluster::withoutGlobalScopes()
            ->where('asset_category_id', $category->id)
            ->where('code', '12')
            ->firstOrFail();

        $this->assertSame('Mechanical', $mechanical->name);
        $this->assertSame('Pendingin', $pendingin->name);

        $subClustersUnderMechanical = AssetSubCluster::withoutGlobalScopes()
            ->where('asset_cluster_id', $mechanical->id)
            ->orderBy('code')
            ->pluck('name')
            ->all();

        $this->assertSame(['Travelator', 'Escalator'], $subClustersUnderMechanical);

        $chiller = AssetSubCluster::withoutGlobalScopes()
            ->where('asset_cluster_id', $pendingin->id)
            ->where('code', '01')
            ->first();

        $this->assertSame('Chiller', $chiller?->name);
    }

    public function test_guests_cannot_view_classification(): void
    {
        $this->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))->assertRedirect();
    }

    public function test_user_without_permission_is_forbidden(): void
    {
        $outsider = User::factory()->create(['tenant_id' => $this->tenant->id]);

        $this->actingAs($outsider)
            ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->assertForbidden();

        $this->actingAs($outsider)
            ->post(route('tenant.asset-classification.groups.store', ['tenant' => $this->tenant->code]), ['name' => 'X'])
            ->assertForbidden();
    }

    public function test_reorder_rejects_unknown_parent(): void
    {
        $group = AssetGroup::factory()->create(['code' => null]);
        $category = AssetCategory::factory()->create(['asset_group_id' => $group->id]);

        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.reorder', ['tenant' => $this->tenant->code]), [
                'level' => 'category',
                'parent_id' => '00000000-0000-0000-0000-000000000000',
                'ids' => [$category->id],
            ])
            ->assertSessionHasErrors('parent_id');
    }

    public function test_reorder_rejects_parent_for_group_level(): void
    {
        $group = AssetGroup::factory()->create(['code' => null]);

        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.reorder', ['tenant' => $this->tenant->code]), [
                'level' => 'group',
                'parent_id' => $group->id,
                'ids' => [$group->id],
            ])
            ->assertSessionHasErrors('parent_id');
    }

    public function test_bulk_destroy_deletes_single_level_atomically(): void
    {
        $group = AssetGroup::factory()->create(['code' => null]);
        $first = AssetCategory::factory()->create(['asset_group_id' => $group->id]);
        $second = AssetCategory::factory()->create(['asset_group_id' => $group->id]);

        $this->actingAs($this->user)
            ->post(route('tenant.asset-classification.bulk-destroy', ['tenant' => $this->tenant->code]), [
                'level' => 'category',
                'ids' => [$first->id, $second->id],
            ])
            ->assertRedirect();

        $this->assertSame(0, AssetCategory::count());
        $this->assertSame(1, AssetGroup::count());
    }

    public function test_bulk_destroy_rejects_unknown_ids(): void
    {
        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.bulk-destroy', ['tenant' => $this->tenant->code]), [
                'level' => 'group',
                'ids' => ['00000000-0000-0000-0000-000000000000'],
            ])
            ->assertSessionHasErrors('ids');
    }

    public function test_bulk_destroy_requires_delete_permission(): void
    {
        $viewer = User::factory()->create(['tenant_id' => $this->tenant->id]);
        $viewer->assignRole(Role::create(['name' => 'viewer', 'guard_name' => 'web']));
        $viewer->givePermissionTo('asset.classification.view');

        $group = AssetGroup::factory()->create(['code' => null]);

        $this->actingAs($viewer)
            ->post(route('tenant.asset-classification.bulk-destroy', ['tenant' => $this->tenant->code]), [
                'level' => 'group',
                'ids' => [$group->id],
            ])
            ->assertForbidden();

        $this->assertSame(1, AssetGroup::count());
    }

    public function test_import_hierarchy_spreadsheet_derives_tipe_from_keterangan_and_carries_parent_codes(): void
    {
        $path = tempnam(sys_get_temp_dir(), 'rekap').'.xlsx';
        $writer = new Writer;
        $writer->openToFile($path);
        // Header mengikuti file "Rekap aset": tanpa kolom Tipe, tipe hanya
        // ditulis di kolom Keterangan pada baris daun.
        $writer->addRow(Row::fromValues(['Golongan Aset ', 'Bidang/ Kategori Aset', 'Kelompok Aset', 'Sub. Kelompok Aset', 'Uraian', 'Keterangan']));
        $writer->addRow(Row::fromValues(['01', '', '', '', 'Golongan Tanah', '']));
        $writer->addRow(Row::fromValues(['', '01', '', '', 'Kategori Tanah', '']));
        $writer->addRow(Row::fromValues(['', '', '01', '', 'Cluster Tanah', '']));
        $writer->addRow(Row::fromValues(['01', '01', '01', '01', 'Tanah', 'Aktiva Tetap']));
        $writer->close();

        $file = new UploadedFile($path, 'rekap.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', null, true);

        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.import', ['tenant' => $this->tenant->code]), ['file' => $file])
            ->assertRedirect()
            ->assertInertiaFlash('import_summary.created', 4)
            ->assertInertiaFlash('import_summary.skipped', []);

        $this->assertSame(1, AssetGroup::where('code', '01')->count());
        $this->assertSame(1, AssetCategory::where('code', '01')->count());
        $this->assertSame(1, AssetCluster::where('code', '01')->count());
        $this->assertSame(1, AssetSubCluster::where('code', '01')->count());

        $group = AssetGroup::where('code', '01')->firstOrFail();
        $this->assertSame('aktiva_tetap', $group->classification_type?->value);
        $this->assertSame('Tanah', AssetSubCluster::firstOrFail()->name);
    }

    public function test_import_reports_rows_with_undeterminable_tipe_as_skipped(): void
    {
        $path = tempnam(sys_get_temp_dir(), 'rekap').'.xlsx';
        $writer = new Writer;
        $writer->openToFile($path);
        $writer->addRow(Row::fromValues(['Golongan Aset ', 'Bidang/ Kategori Aset', 'Kelompok Aset', 'Sub. Kelompok Aset', 'Uraian', 'Keterangan']));
        $writer->addRow(Row::fromValues(['02', '', '', '', 'Golongan Tanpa Tipe', '']));
        $writer->close();

        $file = new UploadedFile($path, 'rekap.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', null, true);

        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.import', ['tenant' => $this->tenant->code]), ['file' => $file])
            ->assertRedirect()
            ->assertInertiaFlash('import_summary.created', 0)
            ->assertInertiaFlash('import_summary.skipped_count', 1);

        $flash = session('inertia.flash_data');
        $message = (string) ($flash['success'] ?? '');

        $this->assertStringContainsString('0 dibuat', $message);
        $this->assertStringContainsString('Dilewati', $message);
        $this->assertStringContainsString('tipe tidak bisa ditentukan', $message);

        $this->assertSame(0, AssetGroup::withoutGlobalScopes()->count());
    }

    public function test_import_rejects_invalid_file(): void
    {
        $file = UploadedFile::fake()->create('data.txt', 10, 'text/plain');

        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.import', ['tenant' => $this->tenant->code]), ['file' => $file])
            ->assertSessionHasErrors('file');
    }

    public function test_import_hierarchy_spreadsheet_reports_summary(): void
    {
        $path = tempnam(sys_get_temp_dir(), 'klas').'.xlsx';
        $writer = new Writer;
        $writer->openToFile($path);
        $writer->addRow(Row::fromValues(['Golongan Aset', 'Bidang/Kategori Aset', 'Kelompok Aset', 'Sub Kelompok Aset', 'Uraian', 'Keterangan', 'Tipe']));
        $writer->addRow(Row::fromValues(['05', '', '', '', 'Golongan Percobaan', '', 'aktiva_tetap']));
        $writer->addRow(Row::fromValues(['05', '01', '', '', 'Kategori Percobaan', '', 'aktiva_tetap']));
        $writer->addRow(Row::fromValues(['05', '01', '02', '', 'Cluster Percobaan', '', 'aktiva_tetap']));
        $writer->close();

        $file = new UploadedFile($path, 'hierarki.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', null, true);

        $this->actingAs($this->user)
            ->from(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->post(route('tenant.asset-classification.import', ['tenant' => $this->tenant->code]), ['file' => $file])
            ->assertRedirect()
            ->assertInertiaFlash('success');

        $flash = session('inertia.flash_data.success');
        $this->assertStringContainsString('3 dibuat', (string) $flash);

        $this->assertSame(1, AssetGroup::where('code', '05')->count());
        $this->assertSame(1, AssetCategory::where('code', '01')->count());
        $this->assertSame(1, AssetCluster::where('code', '02')->count());
    }

    public function test_tree_carries_asset_counts_and_levels(): void
    {
        $group = AssetGroup::factory()->create(['code' => '01']);
        $category = AssetCategory::factory()->create(['asset_group_id' => $group->id, 'code' => '01.01']);
        $cluster = AssetCluster::factory()->create(['asset_category_id' => $category->id, 'code' => '01.01.01']);
        $subCluster = AssetSubCluster::factory()->create(['asset_cluster_id' => $cluster->id, 'code' => '01.01.01.01']);
        Asset::factory()->create([
            'item_id' => Item::factory()->create()->id,
            'asset_group_id' => $group->id,
            'asset_category_id' => $category->id,
            'asset_cluster_id' => $cluster->id,
            'asset_sub_cluster_id' => $subCluster->id,
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('groups.0.level', 'group')
                ->where('groups.0.children.0.level', 'category')
                ->where('groups.0.children.0.children.0.level', 'cluster')
                ->where('groups.0.children.0.children.0.children.0.level', 'sub-cluster')
                ->where('groups.0.children.0.children.0.children.0.item_count', 1));
    }

    public function test_store_group_saves_status_and_prefix(): void
    {
        $this->actingAs($this->user)
            ->post(route('tenant.asset-classification.groups.store', ['tenant' => $this->tenant->code]), [
                'classification_type' => 'peralatan',
                'code' => 'GRPX',
                'name' => 'Grup Uji',
                'is_active' => false,
                'asset_code_prefix' => 'UJI-',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('asset_groups', [
            'code' => 'GRPX',
            'is_active' => false,
            'asset_code_prefix' => 'UJI-',
        ]);
    }

    public function test_update_cluster_can_change_status_and_prefix(): void
    {
        $cluster = AssetCluster::factory()->create(['code' => 'CLX']);

        $this->actingAs($this->user)
            ->patch(route('tenant.asset-classification.clusters.update', [
                'tenant' => $this->tenant->code,
                'cluster' => $cluster->id,
            ]), [
                'code' => 'CLX',
                'name' => 'Cluster Baru',
                'is_active' => false,
                'asset_code_prefix' => 'CB-',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('asset_clusters', [
            'id' => $cluster->id,
            'is_active' => false,
            'asset_code_prefix' => 'CB-',
        ]);
    }

    public function test_index_payload_carries_status_prefix_counts_and_stats(): void
    {
        $group = AssetGroup::factory()->create(['code' => '01', 'is_active' => true]);
        $category = AssetCategory::factory()->create(['asset_group_id' => $group->id, 'code' => '01.01']);
        $cluster = AssetCluster::factory()->create(['asset_category_id' => $category->id, 'code' => '01.01.01']);
        $subCluster = AssetSubCluster::factory()->create(['asset_cluster_id' => $cluster->id, 'code' => '01.01.01.01']);

        // Aset yang rantainya berhenti di Group saja (tanpa category/cluster/sub).
        Asset::factory()->create([
            'item_id' => Item::factory()->create()->id,
            'asset_group_id' => $group->id,
        ]);
        // Aset penuh sampai sub-cluster.
        Asset::factory()->create([
            'item_id' => Item::factory()->create()->id,
            'asset_group_id' => $group->id,
            'asset_category_id' => $category->id,
            'asset_cluster_id' => $cluster->id,
            'asset_sub_cluster_id' => $subCluster->id,
        ]);
        // Aset belum terklasifikasi.
        Asset::factory()->create(['item_id' => Item::factory()->create()->id]);

        $this->actingAs($this->user)
            ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('groups.0.is_active', true)
                ->where('groups.0.asset_code_prefix', null)
                ->where('groups.0.asset_count', 2)
                ->where('groups.0.children.0.asset_count', 1)
                ->where('groups.0.children.0.children.0.asset_count', 1)
                ->where('groups.0.children.0.children.0.children.0.asset_count', 1)
                ->where('groups.0.children.0.children.0.children.0.item_count', 1)
                ->where('classification_stats.total_classifications', 4)
                ->where('classification_stats.total_assets', 3)
                ->where('classification_stats.classified_assets', 2)
                ->where('classification_stats.unclassified_assets', 1));
    }

    public function test_classification_permission_seeder_grants_super_admin_access(): void
    {
        Permission::query()->delete();
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // Pengguna tanpa peran super-admin ditolak sebelum seeder dijalankan.
        $plainUser = User::factory()->create(['tenant_id' => $this->tenant->id]);
        $this->actingAs($plainUser)
            ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->assertForbidden();

        $this->seed(RolePermissionSeeder::class);

        // Seeder membangun ulang tabel roles/permissions; peran super-admin
        // dibuat ulang dan user tetap memegangnya lewat sinkronisasi ulang.
        $this->user->assignRole(Role::findByName('super-admin', 'web'));

        $this->actingAs($this->user)
            ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
            ->assertOk();
    }
}
