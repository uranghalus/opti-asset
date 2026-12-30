<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreLocationRequest;
use App\Http\Requests\UpdateLocationRequest;
use App\Models\Asset;
use App\Models\Department;
use App\Models\Location;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class LocationController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('asset.location.view');

        $perPage = max(1, min((int) $request->integer('per_page', 15), 100));

        $tab = $request->string('tab')->toString() === 'units' ? 'units' : 'locations';
        $search = $request->string('search')->trim()->toString();
        $sort = $request->string('sort')->toString();
        $unitSearch = $request->string('unit_search')->trim()->toString();

        [$sortColumn, $sortDirection] = match ($sort) {
            'name' => ['name', 'asc'],
            '-name' => ['name', 'desc'],
            'code' => ['code', 'asc'],
            '-code' => ['code', 'desc'],
            default => ['created_at', 'desc'],
        };

        $locations = Location::query()
            ->with(['department:id_department,kode_department,nama_department'])
            ->withCount('assets')
            ->when($search !== '', function ($query) use ($search) {
                $like = "%{$search}%";

                $query->where(function ($query) use ($like) {
                    $query->where('code', 'like', $like)
                        ->orWhere('name', 'like', $like)
                        ->orWhere('building', 'like', $like)
                        ->orWhere('floor_zone', 'like', $like)
                        ->orWhereHas('department', fn ($department) => $department->where('nama_department', 'like', $like));
                });
            })
            ->orderBy($sortColumn, $sortDirection)
            ->paginate($perPage)
            ->withQueryString();

        $departments = Department::query()
            ->withCount('employees')
            ->when($unitSearch !== '', function ($query) use ($unitSearch) {
                $like = "%{$unitSearch}%";

                $query->where(function ($query) use ($like) {
                    $query->where('kode_department', 'like', $like)
                        ->orWhere('nama_department', 'like', $like);
                });
            })
            ->orderBy('kode_department')
            ->paginate($perPage, ['*'], 'unit_page')
            ->withQueryString();

        $departmentOptions = Department::query()
            ->orderBy('nama_department')
            ->get(['id_department', 'kode_department', 'nama_department']);

        return Inertia::render('locations/Index', [
            'locations' => $locations,
            'departments' => $departments,
            'departmentOptions' => $departmentOptions,
            'stats' => [
                'total_locations' => Location::query()->count(),
                'total_buildings' => Location::query()
                    ->whereNotNull('building')
                    ->where('building', '!=', '')
                    ->distinct()
                    ->count('building'),
                'total_departments' => Department::query()->count(),
                'mapped_assets' => Asset::query()->whereNotNull('location_id')->count(),
            ],
            'filters' => [
                'tab' => $tab,
                'search' => $search,
                'sort' => $sort,
                'unit_search' => $unitSearch,
            ],
        ]);
    }

    public function store(StoreLocationRequest $request): RedirectResponse
    {
        Gate::authorize('asset.location.create');

        Location::create($request->validated());

        return back();
    }

    public function update(string $tenant, UpdateLocationRequest $request, string $location): RedirectResponse
    {
        Gate::authorize('asset.location.edit');

        $location = Location::find($location);
        if (! $location) {
            abort(404);
        }

        $location->update($request->validated());

        return back();
    }

    public function destroy(string $tenant, string $location): RedirectResponse
    {
        Gate::authorize('asset.location.delete');

        $location = Location::find($location);
        if (! $location) {
            abort(404);
        }

        $location->delete();

        return back();
    }
}
