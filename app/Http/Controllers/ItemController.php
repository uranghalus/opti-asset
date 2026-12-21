<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreItemRequest;
use App\Http\Requests\UpdateItemRequest;
use App\Models\Asset;
use App\Models\Category;
use App\Models\Department;
use App\Models\Item;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ItemController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('asset.item.view');

        $perPage = min((int) $request->integer('per_page', 15), 100);

        $search = $request->string('search')->trim()->toString();
        $sort = $request->string('sort')->toString();
        $category = $request->string('category')->trim()->toString();
        $department = $request->string('department')->trim()->toString();

        [$sortColumn, $sortDirection] = match ($sort) {
            'name' => ['name', 'asc'],
            '-name' => ['name', 'desc'],
            'code' => ['code', 'asc'],
            '-code' => ['code', 'desc'],
            default => ['created_at', 'desc'],
        };

        $items = Item::query()
            ->with('category:id,name', 'department:id_department,nama_department')
            ->withCount('assets')
            ->when($search !== '', fn ($query) => $query->where(fn ($query) => $query
                ->where('name', 'like', "%{$search}%")
                ->orWhere('code', 'like', "%{$search}%")))
            ->when($category !== '', fn ($query) => $query->where('category_id', $category))
            ->when($department !== '', fn ($query) => $query->where('department_id', $department))
            ->orderBy($sortColumn, $sortDirection)
            ->paginate($perPage)
            ->withQueryString();

        $stats = [
            'total' => Item::query()->count(),
            'categories_used' => Item::query()->whereNotNull('category_id')->distinct()->count('category_id'),
            'assets_linked' => Asset::query()->whereNotNull('item_id')->count(),
            'unused' => Item::query()->whereDoesntHave('assets')->count(),
        ];

        return Inertia::render('items/Index', [
            'items' => $items,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'departments' => Department::query()->orderBy('nama_department')->get(['id_department', 'nama_department']),
            'filters' => [
                'search' => $search,
                'sort' => $sort,
                'category' => $category,
                'department' => $department,
            ],
            'stats' => $stats,
        ]);
    }

    public function store(StoreItemRequest $request): RedirectResponse
    {
        Gate::authorize('asset.item.create');

        Item::create($request->validated());

        return back();
    }

    /**
     * Assign a category to many items at once.
     */
    public function assignCategoryBatch(Request $request): RedirectResponse
    {
        Gate::authorize('asset.item.edit');

        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['required', 'string'],
            'category_id' => ['nullable', 'string', Rule::exists('categories', 'id')],
        ]);

        Item::query()
            ->whereKey($validated['ids'])
            ->update(['category_id' => $validated['category_id']]);

        return back();
    }

    public function update(string $tenant, UpdateItemRequest $request, string $item): RedirectResponse
    {
        Gate::authorize('asset.item.edit');

        $item = Item::find($item);
        if (! $item) {
            abort(404);
        }

        $item->update($request->validated());

        return back();
    }

    public function destroy(string $tenant, string $item): RedirectResponse
    {
        Gate::authorize('asset.item.delete');

        $item = Item::find($item);
        if (! $item) {
            abort(404);
        }

        $item->delete();

        return back();
    }
}
