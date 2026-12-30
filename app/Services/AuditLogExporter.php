<?php

namespace App\Services;

use App\Models\ActivityLog;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;
use Spatie\SimpleExcel\SimpleExcelWriter;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Export Audit Trail (FR-12) ke XLSX sesuai filter aktif.
 *
 * Query dibangun oleh AuditLogController dengan filter yang sama seperti
 * tabel, sehingga isi file selalu cocok dengan daftar di layar.
 */
class AuditLogExporter
{
    /** @var array<int, string> */
    public const HEADERS = [
        'Waktu',
        'Pengguna',
        'Peran',
        'Aksi',
        'Modul',
        'Target',
        'Detail Perubahan',
    ];

    /** @var array<string, string> */
    private const ACTION_LABELS = [
        'created' => 'Tambah Data',
        'updated' => 'Ubah Data',
        'deleted' => 'Hapus / Disposal',
    ];

    /** @var array<string, string> */
    private const MODULE_LABELS = [
        'Asset' => 'Aset',
        'Item' => 'Item',
        'Location' => 'Lokasi',
        'Category' => 'Kategori',
        'AssetGroup' => 'Golongan',
        'AssetCategory' => 'Kategori Aset',
        'AssetCluster' => 'Cluster',
        'AssetSubCluster' => 'Sub Cluster',
        'CapitalizationThreshold' => 'Batas Kapitalisasi',
        'AssetTransfer' => 'Mutasi',
        'AssetDisposal' => 'Disposal',
        'StockOpname' => 'Opname',
    ];

    /** @var array<string, string> */
    private const ROLE_LABELS = [
        'super-admin' => 'Super Admin',
        'administrator' => 'Admin Aset',
        'manager' => 'Manajer Aset',
        'staff-asset' => 'Staf Aset',
        'akunting' => 'Akunting',
        'guest' => 'Tamu',
    ];

    /** @var array<string, string> */
    private const FIELD_LABELS = [
        'kode_asset' => 'Kode Aset',
        'name' => 'Nama',
        'brand' => 'Merek',
        'model' => 'Model',
        'serial_number' => 'Nomor Seri',
        'status' => 'Status',
        'condition' => 'Kondisi',
        'location_id' => 'Lokasi',
        'department_id' => 'Departemen',
        'assigned_user_id' => 'Pengguna',
        'asset_group_id' => 'Golongan',
        'asset_category_id' => 'Kategori Aset',
        'asset_cluster_id' => 'Cluster',
        'asset_sub_cluster_id' => 'Sub Cluster',
        'purchase_date' => 'Tanggal Pembelian',
        'purchase_price' => 'Harga Pembelian',
        'acquisition_cost' => 'Nilai Perolehan',
        'notes' => 'Catatan',
        'is_active' => 'Status Aktif',
    ];

    /**
     * @param  Builder<ActivityLog>  $query
     */
    public function xlsx(Builder $query): BinaryFileResponse
    {
        $filename = 'audit_log_'.now()->format('Y-m-d').'.xlsx';
        $tempPath = storage_path('app/'.Str::uuid().'.xlsx');

        $writer = SimpleExcelWriter::create($tempPath);
        $writer->addHeader(self::HEADERS);

        $query->lazy(500)->each(function (ActivityLog $log) use ($writer): void {
            $writer->addRow([
                $log->created_at?->format('d/m/Y H:i:s') ?? '',
                $log->user_name ?? 'Sistem',
                $this->roleLabel($log->user_role),
                $this->actionLabel($log->action),
                $this->moduleLabel($log->subject_type),
                $log->subject_label ?? '',
                $this->detail($log),
            ]);
        });

        $writer->close();

        return response()->download($tempPath, $filename)->deleteFileAfterSend(true);
    }

    private function actionLabel(string $action): string
    {
        return self::ACTION_LABELS[$action] ?? $action;
    }

    private function moduleLabel(?string $type): string
    {
        if (! $type) {
            return '';
        }

        return self::MODULE_LABELS[$type]
            ?? trim((string) preg_replace('/(?<!^)[A-Z]/', ' $0', $type));
    }

    private function roleLabel(?string $role): string
    {
        if (! $role) {
            return '';
        }

        return self::ROLE_LABELS[$role] ?? $role;
    }

    private function detail(ActivityLog $log): string
    {
        $properties = $log->properties ?? [];

        if ($properties === []) {
            return match ($log->action) {
                'created' => 'Data baru ditambahkan',
                'deleted' => 'Data dihapus',
                default => 'Tidak ada detail perubahan',
            };
        }

        $parts = [];

        foreach ($properties as $field => $change) {
            if (! is_array($change)) {
                continue;
            }

            $parts[] = $this->fieldLabel((string) $field).': '
                .$this->formatValue($change['old'] ?? null)
                .' → '
                .$this->formatValue($change['new'] ?? null);
        }

        return $parts === []
            ? 'Tidak ada detail perubahan'
            : implode('; ', $parts);
    }

    private function fieldLabel(string $field): string
    {
        return self::FIELD_LABELS[$field]
            ?? Str::headline(str_replace('_', ' ', $field));
    }

    private function formatValue(mixed $value): string
    {
        if ($value === null || $value === '') {
            return '—';
        }

        if (is_bool($value)) {
            return $value ? 'Ya' : 'Tidak';
        }

        if (is_array($value)) {
            return (string) json_encode($value, JSON_UNESCAPED_UNICODE);
        }

        if (is_object($value)) {
            return (string) json_encode($value, JSON_UNESCAPED_UNICODE);
        }

        return (string) $value;
    }
}
