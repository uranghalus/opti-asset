import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    Download,
    FileSpreadsheet,
    Loader2,
    Upload,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { importMethod } from '@/actions/App/Http/Controllers/AssetClassificationController';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { rowsFromSheet } from '@/lib/classification-import';
import type { ImportRow } from '@/lib/classification-import';
import { cn } from '@/lib/utils';
import type { ClassificationLevel } from '@/types/classification';
import { TIPE_LABELS } from '@/types/classification';
import { PAGE_LEVEL_LABELS } from './classification-utils';

type ImportFlashPayload = {
    success?: string;
    import_summary?: {
        created: number;
        updated: number;
        skipped: string[];
        skipped_count: number;
    };
};

const TEMPLATE_CSV = [
    'Golongan Aset,Bidang/Kategori Aset,Kelompok Aset,Sub Kelompok Aset,Uraian,Keterangan,Tipe',
    '01,,,,Peralatan & Elektronik Kantor,Contoh golongan,peralatan',
    '01,01,,,Perangkat Komputasi,,peralatan',
    '01,01,01,,Laptop & Workstation,,peralatan',
    '01,01,01,01,Laptop Operasional,Unit laptop kerja,peralatan',
].join('\n');

function downloadSampleCsv() {
    const blob = new Blob([`\uFEFF${TEMPLATE_CSV}`], {
        type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'template-klasifikasi-aset.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
}

/**
 * Dialog Impor Klasifikasi (CSV/XLSX/ODS) dengan pratinjau langsung
 * memakai `rowsFromSheet` agar baris tanpa tipe terlihat sebelum unggah.
 */
export function ClassificationImportDialog({
    open,
    onOpenChange,
    tenantCode,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tenantCode: string | number;
}) {
    const [file, setFile] = useState<File | null>(null);
    const [previewRows, setPreviewRows] = useState<ImportRow[]>([]);
    const [parseError, setParseError] = useState<string | null>(null);
    const [importing, setImporting] = useState(false);

    const resetState = () => {
        setFile(null);
        setPreviewRows([]);
        setParseError(null);
        setImporting(false);
    };

    const handleClose = (nextOpen: boolean) => {
        if (!nextOpen && !importing) {
            resetState();
        }

        onOpenChange(nextOpen);
    };

    const handleFileChange = async (selectedFile: File | null) => {
        setFile(selectedFile);
        setPreviewRows([]);
        setParseError(null);

        if (!selectedFile) {
            return;
        }

        try {
            const XLSX = await import('xlsx');
            const buffer = await selectedFile.arrayBuffer();
            const workbook = XLSX.read(buffer, { type: 'array' });
            const firstSheet = workbook.SheetNames[0];

            if (!firstSheet) {
                setParseError('Berkas tidak memiliki sheet yang dapat dibaca.');

                return;
            }

            const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(
                workbook.Sheets[firstSheet],
                { header: 1, raw: false, defval: '' },
            );
            const matrix = rawMatrix.map((row) =>
                Array.isArray(row)
                    ? row.map((cell) => String(cell ?? ''))
                    : [],
            );
            const parsed = rowsFromSheet(matrix);

            if (parsed.length === 0) {
                setParseError(
                    'Header kolom klasifikasi tidak ditemukan. Pastikan format mengikuti template.',
                );

                return;
            }

            setPreviewRows(parsed);
        } catch {
            setParseError(
                'Gagal mempratinjau berkas di browser. Anda tetap dapat mengunggah berkas untuk divalidasi server.',
            );
        }
    };

    const handleSubmit = () => {
        if (!file || importing || !tenantCode) {
            return;
        }

        setImporting(true);

        router.post(
            importMethod.url({ tenant: tenantCode }),
            { file },
            {
                forceFormData: true,
                only: ['groups', 'classification_stats'],
                preserveState: true,
                preserveScroll: true,
                onSuccess: (page) => {
                    const flash = (
                        page as unknown as { flash?: ImportFlashPayload }
                    ).flash;
                    const summary = flash?.import_summary;

                    if (summary) {
                        const base = `${summary.created} klasifikasi dibuat, ${summary.updated} diperbarui.`;

                        if (summary.skipped_count > 0) {
                            toast.warning(
                                `${base} ${summary.skipped_count} baris dilewati: ${summary.skipped.join('; ')}`,
                            );
                        } else {
                            toast.success(base);
                        }
                    } else if (flash?.success) {
                        toast.success(flash.success);
                    } else {
                        toast.success('Impor klasifikasi selesai diproses.');
                    }

                    resetState();
                    onOpenChange(false);
                },
                onError: (errors) => {
                    setImporting(false);
                    toast.error(
                        errors.file ??
                            'Gagal mengimpor klasifikasi. Periksa format berkas.',
                    );
                },
                onFinish: () => {
                    setImporting(false);
                },
            },
        );
    };

    const missingTipeCount = previewRows.filter((row) => row.tipe === '').length;
    const readyCount = previewRows.length - missingTipeCount;

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-2xl gap-0 overflow-hidden border-fc-border bg-fc-canvas p-0">
                <DialogHeader className="border-b border-fc-border-soft bg-fc-panel px-6 py-4">
                    <div className="flex items-start gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-fc-primary-tint text-fc-primary">
                            <FileSpreadsheet
                                className="size-5"
                                aria-hidden="true"
                            />
                        </span>
                        <div className="min-w-0">
                            <DialogTitle className="font-jakarta text-[16px] font-bold text-fc-ink">
                                Impor Struktur Klasifikasi
                            </DialogTitle>
                            <DialogDescription className="mt-0.5 text-[13px] text-fc-ink-muted">
                                Unggah berkas CSV atau Excel (.xlsx, .xls, .ods)
                                untuk menambah atau memperbarui hierarki 4
                                tingkat secara massal.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="space-y-4 px-6 py-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-fc-border-soft bg-fc-panel px-4 py-3 text-[12px] text-fc-ink-muted">
                        <p className="min-w-0 flex-1">
                            Mendukung format hierarki{' '}
                            <span className="font-medium text-fc-ink">
                                Golongan / Kategori / Kelompok / Sub Kelompok +
                                Uraian + Tipe
                            </span>{' '}
                            atau format datar{' '}
                            <span className="font-mono text-fc-ink">
                                level, name, code, parent_code, tipe
                            </span>
                            .
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={downloadSampleCsv}
                            className="h-8 shrink-0 gap-1.5 rounded-lg border-fc-border bg-fc-canvas text-[12px] font-semibold text-fc-ink hover:bg-fc-track"
                        >
                            <Download className="size-3.5" aria-hidden="true" />
                            Unduh Contoh CSV
                        </Button>
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="classification-import-file"
                            className="block text-[13px] font-semibold text-fc-ink"
                        >
                            Pilih Berkas Spreadsheet
                        </label>
                        <Input
                            id="classification-import-file"
                            type="file"
                            accept=".xlsx,.xls,.csv,.ods"
                            disabled={importing}
                            onChange={(event) =>
                                void handleFileChange(
                                    event.target.files?.[0] ?? null,
                                )
                            }
                            className="h-11 rounded-[10px] border-fc-border bg-fc-canvas text-[13px] text-fc-ink file:mr-3 file:rounded-md file:border-0 file:bg-fc-track file:px-3 file:py-1 file:text-[12px] file:font-semibold file:text-fc-ink"
                        />
                        <p className="text-[12px] text-fc-ink-muted">
                            Maksimum 5 MB. Tipe klasifikasi wajib terisi (
                            <span className="font-mono">peralatan</span> atau{' '}
                            <span className="font-mono">aktiva_tetap</span>)
                            pada baris atau cabangnya.
                        </p>
                    </div>

                    {parseError && (
                        <div className="flex items-start gap-2 rounded-[10px] border border-fc-amber/25 bg-fc-amber-tint px-3.5 py-2.5 text-[12px] text-fc-amber-deep">
                            <AlertTriangle
                                className="mt-0.5 size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{parseError}</span>
                        </div>
                    )}

                    {previewRows.length > 0 && (
                        <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center gap-2 text-[12px]">
                                <span className="inline-flex items-center gap-1 rounded-md bg-fc-teal-tint px-2.5 py-1 font-semibold text-fc-teal-ink tabular-nums">
                                    <CheckCircle2
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                    {readyCount.toLocaleString('id-ID')} siap
                                    impor
                                </span>
                                {missingTipeCount > 0 && (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-fc-amber-tint px-2.5 py-1 font-semibold text-fc-amber-deep tabular-nums">
                                        <AlertTriangle
                                            className="size-3.5"
                                            aria-hidden="true"
                                        />
                                        {missingTipeCount.toLocaleString(
                                            'id-ID',
                                        )}{' '}
                                        baris tanpa tipe (akan dilewati)
                                    </span>
                                )}
                                <span className="text-fc-ink-muted tabular-nums">
                                    Menampilkan {Math.min(8, previewRows.length)}{' '}
                                    dari {previewRows.length} baris
                                </span>
                            </div>

                            <div className="max-h-56 overflow-auto rounded-[10px] border border-fc-border">
                                <table className="w-full text-left text-[12px]">
                                    <thead className="sticky top-0 border-b border-fc-border-soft bg-fc-panel text-[11px] font-semibold tracking-wider text-fc-ink-muted uppercase">
                                        <tr>
                                            <th className="px-3 py-2">
                                                Tingkat
                                            </th>
                                            <th className="px-3 py-2">Kode</th>
                                            <th className="px-3 py-2">Nama</th>
                                            <th className="px-3 py-2">Induk</th>
                                            <th className="px-3 py-2">Tipe</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-fc-border-soft bg-fc-canvas">
                                        {previewRows
                                            .slice(0, 8)
                                            .map((row, idx) => (
                                                <tr
                                                    key={`${row.level}-${row.code}-${idx}`}
                                                >
                                                    <td className="px-3 py-2 font-medium text-fc-ink">
                                                        {PAGE_LEVEL_LABELS[
                                                            row.level as ClassificationLevel
                                                        ] ?? row.level}
                                                    </td>
                                                    <td className="px-3 py-2 font-mono text-[11px] text-fc-ink-muted">
                                                        {row.code || '—'}
                                                    </td>
                                                    <td className="max-w-[200px] truncate px-3 py-2 font-medium text-fc-ink">
                                                        {row.name}
                                                    </td>
                                                    <td className="px-3 py-2 font-mono text-[11px] text-fc-ink-muted">
                                                        {row.parent_code || '—'}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        <span
                                                            className={cn(
                                                                'inline-flex rounded px-1.5 py-0.5 text-[11px] font-semibold',
                                                                row.tipe
                                                                    ? 'bg-fc-primary-tint text-fc-indigo-ink'
                                                                    : 'bg-fc-amber-tint text-fc-amber-deep',
                                                            )}
                                                        >
                                                            {row.tipe
                                                                ? (TIPE_LABELS[
                                                                      row.tipe
                                                                  ] ?? row.tipe)
                                                                : 'Kosong'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="border-t border-fc-border-soft bg-fc-panel px-6 py-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleClose(false)}
                        disabled={importing}
                        className="h-9 rounded-lg border-fc-border bg-fc-canvas text-[13px] font-semibold text-fc-ink hover:bg-fc-track"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!file || importing}
                        className="h-9 gap-1.5 rounded-lg bg-fc-primary px-4 text-[13px] font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                    >
                        {importing ? (
                            <>
                                <Loader2 className="size-4 animate-spin" />
                                Mengimpor...
                            </>
                        ) : (
                            <>
                                <Upload className="size-4" aria-hidden="true" />
                                Mulai Impor
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
