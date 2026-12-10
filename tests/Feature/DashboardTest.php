<?php

namespace Tests\Feature;

use App\Enums\AssetStatus;
use App\Models\Asset;
use App\Models\AssetGroup;
use App\Models\AssetTransfer;
use App\Models\CapitalizationThreshold;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DashboardTest extends TestCase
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

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);
    }

    public function test_dashboard_renders_with_asset_stats(): void
    {
        Asset::factory()->count(3)->create(['status' => AssetStatus::ACTIVE]);
        Asset::factory()->count(2)->create(['status' => AssetStatus::LOANED]);
        Asset::factory()->count(1)->create(['status' => AssetStatus::REPAIR]);

        $this->actingAs($this->user)
            ->get(route('tenant.dashboard', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('dashboard')
                ->where('stats.total_assets', 6)
                ->where('stats.asset_by_status.ACT', 3)
                ->where('stats.asset_by_status.LOAN', 2)
                ->where('stats.asset_by_status.RPR', 1)
                ->where('stats.asset_by_status.MUT', 0)
                ->where('stats.asset_by_status.DSP', 0)
                ->where('stats.pending_transfers', 0)
                ->where('stats.pending_disposals', 0)
                ->has('warranty_alerts')
                ->has('asset_by_classification')
                ->has('asset_by_type')
                ->has('condition_breakdown')
                ->has('needs_action')
                ->has('loaned_assets')
                ->has('priority_items')
                ->where('stock_opname', null));
    }

    // ---------- FR-13.8: breakdown jumlah & nilai per Tipe Aset ----------

    public function test_dashboard_shows_asset_type_breakdown_with_values(): void
    {
        // Threshold aktif agar assigner membiarkan tipe eksplisit tetap terpasang
        // (tanpa threshold, observer menimpa fixed_asset → equipment).
        CapitalizationThreshold::create([
            'amount' => 5_000_000,
            'currency' => 'IDR',
            'created_by' => $this->user->id,
            'is_active' => true,
            'activated_at' => now(),
        ]);

        // Aktiva Tetap: 10jt perolehan, 2jt akumulasi → nilai buku 8jt.
        Asset::factory()->create([
            'asset_type' => 'fixed_asset',
            'acquisition_cost' => 10_000_000,
            'accumulated_depreciation' => 2_000_000,
        ]);

        // Peralatan: 4jt perolehan (di bawah threshold).
        Asset::factory()->create([
            'acquisition_cost' => 4_000_000,
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.dashboard', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('dashboard')
                ->has('asset_by_type', 2)
                ->where('asset_by_type.0.type', 'equipment')
                ->where('asset_by_type.0.count', 1)
                ->where('asset_by_type.0.value', '4000000.00')
                ->where('asset_by_type.0.book_value', '4000000.00')
                ->where('asset_by_type.1.type', 'fixed_asset')
                ->where('asset_by_type.1.count', 1)
                ->where('asset_by_type.1.value', '10000000.00')
                ->where('asset_by_type.1.book_value', '8000000.00'));
    }

    public function test_dashboard_counts_pending_transfers(): void
    {
        Asset::factory()->count(2)->create();
        AssetTransfer::factory()->count(3)->create(['status' => 'pending']);
        AssetTransfer::factory()->count(1)->create(['status' => 'approved']);

        $this->actingAs($this->user)
            ->get(route('tenant.dashboard', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('stats.pending_transfers', 3)
                ->has('pending_transfer_rows', 3));
    }

    public function test_dashboard_exposes_condition_breakdown(): void
    {
        Asset::factory()->create(['condition' => 'Baik']);
        Asset::factory()->create(['condition' => 'Rusak Ringan']);
        Asset::factory()->create(['condition' => null]);

        $this->actingAs($this->user)
            ->get(route('tenant.dashboard', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('condition_breakdown', 4)
                ->where('condition_breakdown.0.condition', 'Baik')
                ->where('condition_breakdown.0.count', 1)
                ->where('condition_breakdown.1.condition', 'Rusak Ringan')
                ->where('condition_breakdown.1.count', 1)
                ->where('condition_breakdown.2.condition', 'Rusak Berat')
                ->where('condition_breakdown.2.count', 0)
                ->where('condition_breakdown.3.condition', 'Tidak dicatat')
                ->where('condition_breakdown.3.count', 1));
    }

    public function test_dashboard_classification_slices_carry_tipe_label(): void
    {
        $mesin = AssetGroup::factory()->peralatan()->create(['name' => 'Mesin']);
        $tanah = AssetGroup::factory()->create(['name' => 'Tanah']);

        Asset::factory()->count(2)->create(['asset_group_id' => $tanah->id]);
        Asset::factory()->create(['asset_group_id' => $mesin->id]);

        $this->actingAs($this->user)
            ->get(route('tenant.dashboard', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('asset_by_classification.0.name', 'Tanah')
                ->where('asset_by_classification.0.tipe', 'Aktiva Tetap')
                ->where('asset_by_classification.1.name', 'Mesin')
                ->where('asset_by_classification.1.tipe', 'Peralatan'));
    }

    public function test_dashboard_includes_warranty_alerts(): void
    {
        $expired = Asset::factory()->create([
            'warranty_expire' => Carbon::now()->subDays(10),
        ]);
        $expiringSoon = Asset::factory()->create([
            'warranty_expire' => Carbon::now()->addDays(5),
        ]);
        Asset::factory()->create([
            'warranty_expire' => Carbon::now()->addDays(60),
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.dashboard', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('warranty_alerts.expired', 1)
                ->where('warranty_alerts.expiring_soon', 1)
                ->where('warranty_alerts.expiring_30', 2)
                ->has('warranty_alerts.assets', 2));
    }

    public function test_dashboard_returns_empty_stats_when_no_assets(): void
    {
        $this->actingAs($this->user)
            ->get(route('tenant.dashboard', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('stats.total_assets', 0)
                ->where('stats.pending_transfers', 0)
                ->where('needs_action.total', 0)
                ->where('warranty_alerts.expired', 0)
                ->where('warranty_alerts.expiring_soon', 0)
                ->where('stock_opname', null));
    }

    public function test_dashboard_composes_needs_action_from_damaged_assets_and_warranty(): void
    {
        Asset::factory()->count(2)->create([
            'condition' => 'Rusak Berat',
            'warranty_expire' => null,
        ]);
        Asset::factory()->create([
            'condition' => 'Baik',
            'warranty_expire' => Carbon::now()->subDays(3),
        ]);
        Asset::factory()->create([
            'condition' => 'Baik',
            'warranty_expire' => Carbon::now()->addDays(10),
        ]);
        Asset::factory()->create([
            'condition' => 'Baik',
            'warranty_expire' => Carbon::now()->addDays(90),
        ]);

        $this->actingAs($this->user)
            ->get(route('tenant.dashboard', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('needs_action.rusak_berat', 2)
                ->where('needs_action.warranty_due', 2)
                ->where('needs_action.total', 4)
                ->has('priority_items', 3)
                ->where('priority_items.0.tone', 'danger'));
    }

    public function test_dashboard_lists_loaned_assets_with_pic(): void
    {
        Asset::factory()->create([
            'status' => AssetStatus::LOANED,
            'kode_asset' => 'AST-LOAN-1',
            'pic' => ['Budi S.'],
        ]);
        Asset::factory()->create(['status' => AssetStatus::ACTIVE]);

        $this->actingAs($this->user)
            ->get(route('tenant.dashboard', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('loaned_assets', 1)
                ->where('loaned_assets.0.kode_asset', 'AST-LOAN-1')
                ->where('loaned_assets.0.pic', 'Budi S.'));
    }

    public function test_sidebar_stats_share_current_tenant_counts(): void
    {
        Asset::factory()->count(4)->create();
        AssetTransfer::factory()->count(2)->create(['status' => 'pending']);
        AssetTransfer::factory()->create(['status' => 'approved']);

        $assetCount = Asset::query()->count();

        $this->actingAs($this->user)
            ->get(route('tenant.dashboard', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('sidebarStats.assetCount', $assetCount)
                ->where('sidebarStats.pendingTransfers', 2));
    }

    public function test_dashboard_orders_warranty_alerts_by_expiry_date(): void
    {
        Asset::factory()->create(['warranty_expire' => Carbon::now()->addDays(20)]);
        Asset::factory()->create(['warranty_expire' => Carbon::now()->addDays(2)]);
        Asset::factory()->create(['warranty_expire' => Carbon::now()->addDays(10)]);

        $this->actingAs($this->user)
            ->get(route('tenant.dashboard', ['tenant' => $this->tenant->code]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('warranty_alerts.assets.0.days_until', 2)
                ->where('warranty_alerts.assets.1.days_until', 10));
    }
}
