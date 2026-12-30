<?php

namespace App\Http\Controllers\Org;

use App\Actions\SyncUserRolesFromEmployeeAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\AssignEmployeeRolesRequest;
use App\Models\Department;
use App\Models\Division;
use App\Models\Employee;
use App\Models\Tenant;
use App\Services\RoleMatrixData;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class EmployeeController extends Controller
{
    /** @var array<int, int> */
    private const ALLOWED_PER_PAGE = [8, 16, 32];

    /** @var array<int, string> */
    private const ACCOUNT_FILTERS = ['linked', 'unlinked', 'admin_auditor'];

    /**
     * Display a listing of the employees.
     */
    public function index(Request $request, RoleMatrixData $roleMatrixData): Response
    {
        $search = $request->string('search')->trim()->toString();
        $department = $request->string('department')->trim()->toString();
        $division = $request->string('division')->trim()->toString();
        $role = $request->string('role')->trim()->toString();
        $account = $request->string('account')->trim()->toString();
        $account = in_array($account, self::ACCOUNT_FILTERS, true) ? $account : '';
        $perPage = (int) $request->integer('per_page', 8);
        $perPage = in_array($perPage, self::ALLOWED_PER_PAGE, true) ? $perPage : 8;

        $roles = Role::query()
            ->where('guard_name', 'web')
            ->orderBy('name')
            ->get(['id', 'name']);

        $role = $roles->contains('name', $role) ? $role : '';
        $tab = $request->string('tab')->toString() === 'matrix' && Gate::allows('role.view')
            ? 'matrix'
            : 'data';

        $matrixRole = '';
        if ($tab === 'matrix') {
            $requestedMatrixRole = $request->string('matrix_role')->trim()->toString();
            $matrixRole = $roles->contains('name', $requestedMatrixRole)
                ? $requestedMatrixRole
                : (string) ($roles->first()?->name ?? '');
        }

        $query = Employee::query();

        if ($search !== '') {
            $like = "%{$search}%";

            $query->where(function (Builder $query) use ($like): void {
                $query->where('nik_employee', 'like', $like)
                    ->orWhere('nama_employee', 'like', $like)
                    ->orWhere('email', 'like', $like)
                    ->orWhereHas('position', fn (Builder $position) => $position->where('nama_position', 'like', $like))
                    ->orWhereHas('user', fn (Builder $user) => $user->where('email', 'like', $like));
            });
        }

        if ($department !== '') {
            $query->where('id_department', $department);
        }

        if ($division !== '') {
            $query->where('division_id', $division);
        }

        if ($role !== '') {
            $query->whereHas('roles', fn (Builder $roles) => $roles->where('name', $role));
        }

        match ($account) {
            'linked' => $query->whereHas('user'),
            'unlinked' => $query->whereDoesntHave('user'),
            'admin_auditor' => $query->whereHas('roles', fn (Builder $roles) => $roles
                ->where('name', 'like', '%admin%')
                ->orWhere('name', 'like', '%auditor%')),
            default => null,
        };

        $employees = $query
            ->with([
                'department',
                'division',
                'position',
                'roles',
                'user:id,employee_id,name,email',
            ])
            ->orderBy('nama_employee', 'asc')
            ->paginate($perPage)
            ->withQueryString();

        $props = [
            'employees' => $employees,
            'stats' => [
                'total_employees' => Employee::query()->count(),
                'linked_accounts' => Employee::query()->whereHas('user')->count(),
                'unlinked_accounts' => Employee::query()->whereDoesntHave('user')->count(),
                'total_roles' => $roles->count(),
            ],
            'departments' => Department::orderBy('nama_department')
                ->get(['id_department', 'kode_department', 'nama_department']),
            'divisions' => Division::orderBy('nama_division')
                ->get(['id_division', 'kode_division', 'nama_division']),
            'roles' => $roles,
            'filters' => [
                'search' => $search,
                'department' => $department,
                'division' => $division,
                'role' => $role,
                'account' => $account,
                'per_page' => $perPage,
                'tab' => $tab,
                'matrix_role' => $matrixRole,
            ],
        ];

        if ($tab === 'matrix') {
            $permissionGroups = $roleMatrixData->permissionGroups();

            $props['roleMatrix'] = $roleMatrixData->roles();
            $props['permissionGroups'] = $permissionGroups;
            $props['roleStats'] = $roleMatrixData->stats($permissionGroups);
        }

        return Inertia::render('Employees/Index', $props);
    }

    /**
     * Display the specified employee.
     */
    public function show(string $tenant, string $employee): Response
    {
        $employee = Employee::find($employee);
        if (! $employee) {
            abort(404);
        }

        return Inertia::render('Employees/Show', [
            'employee' => $employee->load('department', 'roles'),
            'roles' => Role::query()
                ->where('guard_name', 'web')
                ->orderBy('name')
                ->get(['id', 'name']),
        ]);
    }

    /**
     * Sync the roles assigned to the specified employee.
     */
    public function assignRoles(string $tenant, AssignEmployeeRolesRequest $request, string $employee): RedirectResponse
    {
        Gate::authorize('employee.edit');

        $employee = Employee::find($employee);
        if (! $employee) {
            abort(404);
        }

        $employee->syncRoles($request->validated('roles'));

        // Push the new roles onto the linked User immediately so the change
        // takes effect without waiting for their next login.
        $linkedUser = $employee->user;

        if ($linkedUser !== null) {
            app(SyncUserRolesFromEmployeeAction::class)->execute($linkedUser);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Role karyawan berhasil diperbarui.']);

        return back();
    }

    /**
     * Trigger sync with Optigate Portal.
     */
    public function sync(string $tenant): RedirectResponse
    {
        try {
            Artisan::call('app:sync-employees', [
                '--tenant' => Tenant::current()?->id,
            ]);

            Inertia::flash('toast', ['type' => 'success', 'message' => 'Sinkronisasi employee berhasil dilakukan.']);
        } catch (\Throwable $th) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Gagal sinkronisasi: '.$th->getMessage()]);
        }

        return redirect()->route('tenant.employees.index', ['tenant' => $tenant]);
    }
}
