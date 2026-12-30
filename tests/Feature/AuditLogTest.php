<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Asset;
use App\Models\Item;
use App\Models\Location;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\IOFactory;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class AuditLogTest extends TestCase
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

        Permission::findOrCreate('audit.view', 'web');

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);
        $this->user->givePermissionTo('audit.view');
    }

    public function test_index_forbids_user_without_audit_view_permission(): void
    {
        $this->user->revokePermissionTo('audit.view');

        $this->actingAs($this->user)
            ->get(route('tenant.audit-logs.index', ['tenant' => $this->tenant->code]))
            ->assertForbidden();
    }

    public function test_creating_asset_records_activity_log(): void
    {
        $asset = $this->actingAs($this->user)->createAsset();

        $log = ActivityLog::query()
            ->where('action', 'created')
            ->where('subject_type', 'Asset')
            ->where('subject_id', $asset->id)
            ->first();

        $this->assertNotNull($log);
        $this->assertSame($this->user->id, $log->user_id);
        $this->assertSame($this->user->name, $log->user_name);
        $this->assertSame('acme', $log->tenant_id);
    }

    public function test_creating_asset_snapshots_user_role(): void
    {
        Role::findOrCreate('administrator', 'web');
        $this->user->assignRole('administrator');

        $asset = $this->actingAs($this->user)->createAsset();

        $log = ActivityLog::query()
            ->where('action', 'created')
            ->where('subject_id', $asset->id)
            ->first();

        $this->assertNotNull($log);
        $this->assertSame('administrator', $log->user_role);
    }

    public function test_updating_asset_records_only_meaningful_changes(): void
    {
        $asset = $this->actingAs($this->user)->createAsset(['brand' => 'Brand Lama']);

        $asset->update(['brand' => 'Brand Baru']);

        $log = ActivityLog::query()
            ->where('action', 'updated')
            ->where('subject_id', $asset->id)
            ->latest()
            ->first();

        $this->assertNotNull($log);
        $this->assertArrayHasKey('brand', $log->properties ?? []);
        $this->assertSame('Brand Lama', $log->properties['brand']['old']);
        $this->assertSame('Brand Baru', $log->properties['brand']['new']);
        $this->assertArrayNotHasKey('updated_at', $log->properties ?? []);
    }

    public function test_touching_without_changes_records_nothing(): void
    {
        $asset = $this->actingAs($this->user)->createAsset();

        ActivityLog::query()->delete();

        $asset->update(['brand' => $asset->brand]);

        $this->assertSame(0, ActivityLog::query()->where('subject_id', $asset->id)->count());
    }

    public function test_deleting_asset_records_activity(): void
    {
        $asset = $this->actingAs($this->user)->createAsset();

        $asset->delete();

        $this->assertDatabaseHas('activity_logs', [
            'action' => 'deleted',
            'subject_type' => 'Asset',
            'subject_id' => $asset->id,
        ]);
    }

    public function test_logs_are_scoped_to_tenant(): void
    {
        $this->actingAs($this->user)->createAsset(['kode_asset' => 'ACME-1']);

        $other = Tenant::create(['id' => 'other', 'name' => 'Other Corp']);
        $other->makeCurrent();
        $this->actingAs(User::factory()->create(['tenant_id' => $other->id]))->createAsset(['kode_asset' => 'OTHER-1']);
        $this->tenant->makeCurrent();

        $this->actingAs($this->user)
            ->get(route('tenant.audit-logs.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('audit-logs/Index')
                ->has('logs.data', 2)
                ->where('logs.data.0.subject_type', 'Asset')
                ->where('logs.data.0.subject_label', 'ACME-1'));
    }

    public function test_index_filters_by_action_and_search(): void
    {
        $this->actingAs($this->user)->createAsset(['kode_asset' => 'FILTER-1']);
        $location = Location::query()->create(['name' => 'Gudang Filter']);
        Item::factory()->create(['name' => 'Item Unik XYZ']);

        $this->actingAs($this->user)
            ->get(route('tenant.audit-logs.index', array_merge(['tenant' => $this->tenant->code], ['action' => 'created'])))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('logs.data')
                ->where('filters.action', 'created'));

        $this->actingAs($this->user)
            ->get(route('tenant.audit-logs.index', array_merge(['tenant' => $this->tenant->code], ['search' => 'Gudang Filter'])))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('logs.data.0.subject_label', 'Gudang Filter'));
    }

    public function test_index_returns_today_summary_counts(): void
    {
        Carbon::setTestNow('2026-12-30 12:00:00');

        ActivityLog::factory()->count(2)->create([
            'action' => 'created',
            'created_at' => now(),
        ]);
        ActivityLog::factory()->create([
            'action' => 'updated',
            'created_at' => now(),
        ]);
        ActivityLog::factory()->create([
            'action' => 'deleted',
            'created_at' => now(),
        ]);
        ActivityLog::factory()->create([
            'action' => 'updated',
            'created_at' => now()->subDay(),
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.audit-logs.index', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('summary.total_today', 4)
                ->where('summary.created_today', 2)
                ->where('summary.updated_today', 1)
                ->where('summary.deleted_today', 1));

        Carbon::setTestNow();
    }

    public function test_export_forbids_user_without_audit_view_permission(): void
    {
        $this->user->revokePermissionTo('audit.view');

        $this->actingAs($this->user)
            ->get(route('tenant.audit-logs.export', ['tenant' => $this->tenant->code]))
            ->assertForbidden();
    }

    public function test_export_returns_xlsx_with_filtered_logs(): void
    {
        Carbon::setTestNow('2026-12-30 12:00:00');

        ActivityLog::factory()->create([
            'user_name' => 'Ratna Sari',
            'user_role' => 'administrator',
            'action' => 'updated',
            'subject_type' => 'Asset',
            'subject_label' => 'EXPORT-1',
            'properties' => [
                'brand' => ['old' => 'Brand Lama', 'new' => 'Brand Baru'],
            ],
        ]);
        ActivityLog::factory()->create([
            'user_name' => 'Fajar Nugroho',
            'action' => 'created',
            'subject_type' => 'Item',
            'subject_label' => 'TIDAK-COCOK',
        ]);

        $response = $this->actingAs($this->user)->get(route('tenant.audit-logs.export', [
            'tenant' => $this->tenant->code,
            'action' => 'updated',
            'search' => 'EXPORT-1',
        ]));

        $response->assertOk();
        $response->assertDownload('audit_log_2026-12-30.xlsx');

        $path = $response->baseResponse->getFile()->getPathname();
        $rows = IOFactory::load($path)->getActiveSheet()->toArray();

        $this->assertCount(2, $rows);
        $this->assertSame('Ratna Sari', $rows[1][1]);
        $this->assertSame('Admin Aset', $rows[1][2]);
        $this->assertSame('Ubah Data', $rows[1][3]);
        $this->assertSame('Aset', $rows[1][4]);
        $this->assertSame('EXPORT-1', $rows[1][5]);
        $this->assertSame('Merek: Brand Lama → Brand Baru', $rows[1][6]);

        Carbon::setTestNow();
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function createAsset(array $attributes = []): Asset
    {
        return Asset::factory()->create($attributes + [
            'item_id' => Item::factory()->create()->id,
        ]);
    }
}
