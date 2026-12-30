<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Services\AuditLogExporter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AuditLogController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('audit.view');

        $perPage = min(max((int) $request->integer('per_page', 20), 1), 100);
        $filters = $this->filters($request);

        $logs = $this->filteredQuery($filters)
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('audit-logs/Index', [
            'logs' => $logs,
            'filters' => $filters,
            'summary' => $this->summary(),
            'types' => ActivityLog::query()
                ->select('subject_type')
                ->distinct()
                ->orderBy('subject_type')
                ->pluck('subject_type'),
        ]);
    }

    public function export(Request $request, AuditLogExporter $exporter): BinaryFileResponse
    {
        Gate::authorize('audit.view');

        return $exporter->xlsx($this->filteredQuery($this->filters($request)));
    }

    /**
     * @return array{search: string, action: string, type: string}
     */
    private function filters(Request $request): array
    {
        return [
            'search' => $request->string('search')->trim()->toString(),
            'action' => $request->string('action')->trim()->toString(),
            'type' => $request->string('type')->trim()->toString(),
        ];
    }

    /**
     * @param  array{search: string, action: string, type: string}  $filters
     * @return Builder<ActivityLog>
     */
    private function filteredQuery(array $filters): Builder
    {
        return ActivityLog::query()
            ->when($filters['search'] !== '', fn (Builder $query) => $query->where(fn (Builder $query) => $query
                ->where('user_name', 'like', "%{$filters['search']}%")
                ->orWhere('user_role', 'like', "%{$filters['search']}%")
                ->orWhere('subject_label', 'like', "%{$filters['search']}%")
                ->orWhere('subject_type', 'like', "%{$filters['search']}%")))
            ->when($filters['action'] !== '', fn (Builder $query) => $query->where('action', $filters['action']))
            ->when($filters['type'] !== '', fn (Builder $query) => $query->where('subject_type', $filters['type']))
            ->latest();
    }

    /**
     * Ringkasan KPI "Aktivitas Hari Ini" — dihitung sekali dari tabel penuh
     * tenant (tidak terpengaruh filter tabel) agar kartu selalu stabil.
     *
     * @return array{total_today: int, created_today: int, updated_today: int, deleted_today: int}
     */
    private function summary(): array
    {
        $start = now()->startOfDay();
        $end = $start->copy()->addDay();

        $row = ActivityLog::query()
            ->where('created_at', '>=', $start)
            ->where('created_at', '<', $end)
            ->toBase()
            ->selectRaw(
                'COUNT(*) as total_today,
                COALESCE(SUM(CASE WHEN action = ? THEN 1 ELSE 0 END), 0) as created_today,
                COALESCE(SUM(CASE WHEN action = ? THEN 1 ELSE 0 END), 0) as updated_today,
                COALESCE(SUM(CASE WHEN action = ? THEN 1 ELSE 0 END), 0) as deleted_today',
                ['created', 'updated', 'deleted'],
            )
            ->first();

        return [
            'total_today' => (int) ($row->total_today ?? 0),
            'created_today' => (int) ($row->created_today ?? 0),
            'updated_today' => (int) ($row->updated_today ?? 0),
            'deleted_today' => (int) ($row->deleted_today ?? 0),
        ];
    }
}
