<?php

namespace App\Http\Controllers;

use App\Enums\StockOpnameItemStatus;
use App\Enums\StockOpnameStatus;
use App\Http\Requests\StoreStockOpnameRequest;
use App\Models\Asset;
use App\Models\StockOpname;
use App\Models\Tenant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Stock Opname — sesi pencocokan fisik aset.
 *
 * Sesi dibuat dari seleksi aset di halaman Data Aset ("Tandai Opname"), lalu
 * setiap unit bisa ditandai terverifikasi atau tidak ditemukan. Status
 * terverifikasi dipakai badge "Opname Terverifikasi" di halaman Detail Aset.
 */
class StockOpnameController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('asset.view');

        $perPage = min((int) $request->integer('per_page', 15), 100);

        $sessions = StockOpname::query()
            ->with('user:id,name')
            ->withCount([
                'items',
                'items as verified_count' => fn ($query) => $query->where('status', StockOpnameItemStatus::Verified),
            ])
            ->orderByDesc('created_at')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('stock-opnames/Index', [
            'sessions' => $sessions,
            'filters' => [
                'search' => $request->string('search')->trim()->toString(),
                'status' => $request->string('status')->trim()->toString(),
            ],
        ]);
    }

    public function create(): Response
    {
        Gate::authorize('asset.view');

        return Inertia::render('stock-opnames/Create', [
            'assets' => Asset::query()
                ->where('status', '!=', 'DSP')
                ->orderBy('kode_asset')
                ->get(['id', 'kode_asset', 'serial_number', 'brand', 'model']),
        ]);
    }

    public function store(StoreStockOpnameRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $assetIds = array_values(array_unique($validated['asset_ids']));

        $session = StockOpname::create([
            'title' => $validated['title'],
            'notes' => $validated['notes'] ?? null,
            'status' => StockOpnameStatus::Open,
            'started_at' => now(),
            'user_id' => $request->user()->id,
        ]);

        $session->items()->createMany(
            collect($assetIds)->map(fn (string $assetId): array => [
                'asset_id' => $assetId,
                'status' => StockOpnameItemStatus::Pending,
            ])->all()
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Sesi opname dibuat untuk '.count($assetIds).' aset.',
        ]);

        return redirect()->route('tenant.stock-opnames.index', [
            'tenant' => Tenant::current()?->code,
        ]);
    }

    public function show(string $tenant, string $stockOpname): Response
    {
        Gate::authorize('asset.view');

        $session = StockOpname::query()
            ->with([
                'user:id,name',
                'items' => fn ($query) => $query->with(['asset:id,kode_asset,serial_number,brand,model,status,condition']),
            ])
            ->findOrFail($stockOpname);

        return Inertia::render('stock-opnames/Show', [
            'session' => $session,
        ]);
    }

    public function verify(Request $request, string $tenant, string $stockOpname): RedirectResponse
    {
        Gate::authorize('asset.view');

        $validated = $request->validate([
            'item_ids' => ['required', 'array', 'min:1', 'max:200'],
            'item_ids.*' => ['required', 'string'],
        ]);

        $session = StockOpname::query()->findOrFail($stockOpname);

        $updated = $session->items()
            ->whereIn('id', $validated['item_ids'])
            ->update([
                'status' => StockOpnameItemStatus::Verified,
                'verified_by' => $request->user()->id,
                'verified_at' => now(),
            ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $updated.' unit ditandai terverifikasi.',
        ]);

        return back();
    }

    public function markMissing(Request $request, string $tenant, string $stockOpname): RedirectResponse
    {
        Gate::authorize('asset.view');

        $validated = $request->validate([
            'item_ids' => ['required', 'array', 'min:1', 'max:200'],
            'item_ids.*' => ['required', 'string'],
        ]);

        $session = StockOpname::query()->findOrFail($stockOpname);

        $updated = $session->items()
            ->whereIn('id', $validated['item_ids'])
            ->update(['status' => StockOpnameItemStatus::Missing]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $updated.' unit ditandai tidak ditemukan.',
        ]);

        return back();
    }

    public function close(string $tenant, string $stockOpname): RedirectResponse
    {
        Gate::authorize('asset.view');

        $session = StockOpname::query()->findOrFail($stockOpname);
        $session->update([
            'status' => StockOpnameStatus::Closed,
            'closed_at' => now(),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Sesi opname ditutup.',
        ]);

        return back();
    }
}
