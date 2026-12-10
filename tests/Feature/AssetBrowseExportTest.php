<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\Department;
use App\Models\Employee;
use App\Models\Location;
use App\Models\Tenant;
use App\Models\User;
use App\Services\EmployeeSessionResolver;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;
use Tests\TestCase;

class AssetBrowseExportTest extends TestCase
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
        Permission::findOrCreate('asset.view', 'web');

        $this->user = User::factory()->create(['tenant_id' => $this->tenant->id]);
        $this->user->givePermissionTo('asset.view');

        $department = Department::create([
            'id_department' => 'dept-export',
            'tenant_id' => $this->tenant->id,
            'kode_department' => 'EX',
            'nama_department' => 'Export Dept',
        ]);

        $employee = Employee::create([
            'id_employee' => 'emp-export',
            'tenant_id' => $this->tenant->id,
            'nik_employee' => 'NIK-EXPORT',
            'nama_employee' => 'Export Employee',
            'email' => 'export@example.com',
            'id_department' => $department->id_department,
        ]);

        $this->user->update(['employee_id' => $employee->id_employee]);
        (new EmployeeSessionResolver)->resolve($this->user);
    }

    public function test_export_xlsx_contains_only_filtered_assets(): void
    {
        $locationA = Location::factory()->create(['name' => 'Gedung A']);
        $locationB = Location::factory()->create(['name' => 'Gedung B']);

        $codes = ['AST-EXP-A-1', 'AST-EXP-A-2', 'AST-EXP-B-1', 'AST-EXP-B-2'];

        foreach ([$locationA, $locationA, $locationB, $locationB] as $index => $location) {
            Asset::factory()->create([
                'location_id' => $location->id,
                'department_id' => 'dept-export',
                'kode_asset' => $codes[$index],
            ]);
        }

        $path = $this->exportedFilePath($locationA->id, 'xlsx');

        $this->assertNotNull($path, 'Ekspor harus menghasilkan berkas.');

        $zip = new \ZipArchive;
        $this->assertTrue($zip->open($path) === true, 'Berkas XLSX harus valid.');

        $sheet = $zip->getFromName('xl/worksheets/sheet1.xml');
        $strings = $zip->getFromName('xl/sharedStrings.xml');
        $zip->close();
        @unlink($path);

        $rows = substr_count((string) $sheet, '<row ');
        // 1 baris header + 2 aset hasil filter.
        $this->assertSame(3, $rows, 'Ekspor harus memuat tepat aset hasil filter.');

        // Berkas memuat kode aset yang lolos filter, bukan yang tersaring.
        $this->assertStringContainsString('AST-EXP-A-1', (string) $sheet);
        $this->assertStringContainsString('AST-EXP-A-2', (string) $sheet);
        $this->assertStringNotContainsString('AST-EXP-B-1', (string) $sheet);
        $this->assertStringNotContainsString('AST-EXP-B-2', (string) $sheet);
    }

    public function test_export_pdf_returns_pdf_document(): void
    {
        Asset::factory()->count(2)->create([
            'department_id' => 'dept-export',
        ]);

        $response = $this->actingAs($this->user)
            ->get(route('tenant.assets.export', [
                'tenant' => $this->tenant->code,
                'format' => 'pdf',
            ]));

        $response->assertOk();
        $this->assertStringStartsWith('%PDF-', (string) $response->getContent());
    }

    private function exportedFilePath(string $locationId, string $format): ?string
    {
        $response = $this->actingAs($this->user)
            ->get(route('tenant.assets.export', [
                'tenant' => $this->tenant->code,
                'location' => $locationId,
                'format' => $format,
            ]));

        $response->assertOk();

        return $response->getFile()?->getPathname();
    }
}
