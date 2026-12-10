<?php

namespace App\Http\Controllers;

use App\Actions\RecordAssetHistoryAction;
use App\Enums\AssetStatus;
use App\Enums\AssetTransferStatus;
use App\Http\Requests\StoreAssetTransferRequest;
use App\Http\Requests\StoreBulkAssetTransferRequest;
use App\Models\Asset;
use App\Models\AssetTransfer;
use App\Models\Department;
use App\Models\Employee;
use App\Models\Location;
use App\Models\Tenant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AssetTransferController extends Controller
{
    public function __construct(
        private RecordAssetHistoryAction $recordHistory,
    ) {}

    public function index(Request $request): Response
    {
        Gate::authorize('asset.transfer.view');

        $perPage = min((int) $request->integer('per_page', 15), 100);

        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->trim()->toString();

        $transfers = AssetTransfer::query()
            ->with([
                'asset:id,kode_asset,serial_number',
                'fromLocation:id,name',
                'toLocation:id,name',
                'requester:id,name',
                'approver:id,name',
            ])
            ->when($search !== '', fn ($query) => $query
                ->where(fn ($q) => $q
                    ->whereHas('asset', fn ($q) => $q
                        ->where('kode_asset', 'like', "%{$search}%")
                        ->orWhere('serial_number', 'like', "%{$search}%")))
                ->orWhere('notes', 'like', "%{$search}%"))
            ->when($status !== '', fn ($query) => $query->where('status', $status))
            ->orderBy('created_at', 'desc')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('asset-transfers/Index', [
            'transfers' => $transfers,
            'departments' => Department::query()->orderBy('nama_department')->get(['id_department', 'nama_department']),
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function create(Request $request): Response
    {
        $preselectedAssetId = $request->string('asset_id')->trim()->toString() ?: null;

        Gate::authorize('asset.transfer.create');

        return Inertia::render('asset-transfers/Create', [
            'preselectedAssetId' => $preselectedAssetId,
            'assets' => Asset::query()
                ->where('status', '!=', 'DSP')
                ->orderBy('kode_asset')
                ->get(['id', 'kode_asset', 'serial_number', 'brand', 'model']),
            'locations' => Location::query()->orderBy('name')->get(['id', 'name']),
            'departments' => Department::query()->orderBy('nama_department')->get(['id_department', 'nama_department']),
            'employees' => Employee::query()->orderBy('nama_employee')->get(['id_employee', 'nama_employee']),
        ]);
    }

    public function store(StoreAssetTransferRequest $request): RedirectResponse
    {
        Gate::authorize('asset.transfer.create');

        $validated = $request->validated();

        $asset = Asset::query()->findOrFail((string) $validated['asset_id']);

        // FR-07.6 — aset yang telah dihapus tidak boleh masuk transaksi aktif.
        if ($asset->status === AssetStatus::DISPOSED) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Aset yang telah dihapus tidak dapat dimutasi.',
            ]);

            return back();
        }

        $transfer = AssetTransfer::create([
            ...$validated,
            'from_location_id' => $asset->location_id,
            'from_department_id' => $asset->department_id,
            'from_user_id' => $asset->assigned_user_id,
            'status' => AssetTransferStatus::Pending,
            'requested_by' => $request->user()->id,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Permohonan mutasi aset berhasil diajukan.',
        ]);

        return redirect()->route('tenant.asset-transfers.index', [
            'tenant' => Tenant::current()?->code,
        ]);
    }

    /**
     * Ajukan Mutasi massal dari seleksi halaman Data Aset (frame FigCraft:
     * tombol "Ajukan Mutasi" pada bulk action bar). Satu permohonan per aset
     * memakai alur persetujuan yang sudah ada.
     */
    public function bulkStore(StoreBulkAssetTransferRequest $request): RedirectResponse
    {
        Gate::authorize('asset.transfer.create');

        $validated = $request->validated();
        $assetIds = array_values(array_unique($validated['asset_ids']));

        $assets = Asset::query()->whereIn('id', $assetIds)->get();
        $created = 0;
        $skipped = 0;

        foreach ($assets as $asset) {
            if ($asset->status === AssetStatus::DISPOSED) {
                $skipped++;

                continue;
            }

            AssetTransfer::create([
                'asset_id' => $asset->id,
                'from_location_id' => $asset->location_id,
                'from_department_id' => $asset->department_id,
                'from_user_id' => $asset->assigned_user_id,
                'to_location_id' => $validated['to_location_id'] ?? null,
                'to_department_id' => $validated['to_department_id'] ?? null,
                'quantity' => 1,
                'notes' => $validated['notes'] ?? null,
                'status' => AssetTransferStatus::Pending,
                'requested_by' => $request->user()->id,
            ]);

            $created++;
        }

        if ($created === 0) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Tidak ada aset yang bisa diajukan mutasi.',
            ]);

            return back();
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $created.' permohonan mutasi berhasil diajukan'.($skipped > 0 ? ", {$skipped} dilewati (aset dihapus)." : '.'),
        ]);

        return redirect()->route('tenant.asset-transfers.index', [
            'tenant' => Tenant::current()?->code,
        ]);
    }

    public function show(string $tenant, string $assetTransfer): Response
    {
        Gate::authorize('asset.transfer.view');

        $assetTransfer = AssetTransfer::find($assetTransfer);
        if (! $assetTransfer) {
            abort(404);
        }

        $assetTransfer->load([
            'asset:id,kode_asset,serial_number,brand,model,status,purchase_date,notes',
            'fromLocation:id,name',
            'toLocation:id,name',
            'requester:id,name,email',
            'approver:id,name,email',
        ]);

        return Inertia::render('asset-transfers/Show', [
            'transfer' => $assetTransfer,
        ]);
    }

    public function approve(string $tenant, Request $request, string $assetTransfer): RedirectResponse
    {
        Gate::authorize('asset.transfer.edit');

        $assetTransfer = AssetTransfer::find($assetTransfer);
        if (! $assetTransfer) {
            abort(404);
        }

        $request->validate([
            'notes' => ['nullable', 'string'],
        ]);

        $assetTransfer->update([
            'status' => AssetTransferStatus::Approved,
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
            'notes' => $request->input('notes', $assetTransfer->notes),
        ]);

        $asset = $assetTransfer->asset;

        $this->recordHistory->fromUpdate(
            $asset,
            [
                'status' => AssetStatus::MUTATED->value,
                'location_id' => $assetTransfer->to_location_id,
                'department_id' => $assetTransfer->to_department_id,
            ],
            null,
            $request->user(),
        );

        $asset->update([
            'location_id' => $assetTransfer->to_location_id,
            'department_id' => $assetTransfer->to_department_id,
            'assigned_user_id' => $assetTransfer->to_user_id,
            'status' => AssetStatus::MUTATED,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Mutasi aset berhasil disetujui.',
        ]);

        return redirect()->route('tenant.asset-transfers.index', [
            'tenant' => Tenant::current()?->code,
        ]);
    }

    public function reject(string $tenant, Request $request, string $assetTransfer): RedirectResponse
    {
        Gate::authorize('asset.transfer.edit');

        $assetTransfer = AssetTransfer::find($assetTransfer);
        if (! $assetTransfer) {
            abort(404);
        }

        $request->validate([
            'notes' => ['nullable', 'string'],
        ]);

        $assetTransfer->update([
            'status' => AssetTransferStatus::Rejected,
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
            'notes' => $request->input('notes', $assetTransfer->notes),
        ]);

        Inertia::flash('toast', [
            'type' => 'info',
            'message' => 'Permohonan mutasi aset ditolak.',
        ]);

        return redirect()->route('tenant.asset-transfers.index', [
            'tenant' => Tenant::current()?->code,
        ]);
    }
}
