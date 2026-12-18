<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Laporan Daftar Aset — {{ $tenantName }}</title>
    <style>
        @page { margin: 28px 24px; }
        body { font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; font-size: 8px; color: #25221e; margin: 0; }
        h1 { font-size: 14px; margin: 0; }
        .subtitle { font-size: 9px; color: #6b6762; margin: 2px 0 0; }
        .stamp { font-size: 8px; color: #6b6762; text-align: right; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        thead th {
            background: #4f46e5;
            color: #ffffff;
            text-align: left;
            font-size: 8px;
            padding: 5px 6px;
            border: 0.5pt solid #4f46e5;
        }
        tbody td { padding: 4px 6px; border: 0.5pt solid #d8d4d0; vertical-align: top; }
        tbody tr:nth-child(even) td { background: #f8fafc; }
        td.right, th.right { text-align: right; }
        td.center, th.center { text-align: center; }
        td.money { font-family: monospace; white-space: nowrap; }
        .chips { margin-top: 8px; }
        .chip { font-size: 7px; border: 0.5pt solid #d8d4d0; padding: 1px 5px; margin-right: 3px; }
        .totals { margin-top: 6px; font-size: 8px; color: #6b6762; }
        tr { page-break-inside: avoid; }
        .footer { margin-top: 8px; font-size: 7px; color: #6b6762; }
    </style>
</head>
<body>
    <table style="margin-top:0; border:0;">
        <tr>
            <td style="border:0; padding:0;">
                <h1 style="font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; font-weight: 700; margin: 0;">Laporan Daftar Aset</h1>
                <p class="subtitle">{{ $tenantName }}</p>
            </td>
            <td style="border:0; padding:0;" class="stamp">
                {{ $printedAt->translatedFormat('d F Y, H:i') }}<br>
                {{ $total }} aset
            </td>
        </tr>
    </table>

    @if ($filterSummary !== [])
        <div class="chips">
            @foreach ($filterSummary as $label => $value)
                <span class="chip">{{ $label }}: {{ $value }}</span>
            @endforeach
        </div>
    @endif

    <table>
        <thead>
            <tr>
                @foreach ($columnMeta as $meta)
                    <th class="{{ $meta['align'] === 'right' ? 'right' : ($meta['align'] === 'center' ? 'center' : '') }}">{{ $meta['label'] }}</th>
                @endforeach
            </tr>
        </thead>
        <tbody>
            @forelse ($rows as $row)
                <tr>
                    @foreach ($row as $cellKey => $cell)
                        <td class="{{ $columnMeta[$cellKey]['align'] === 'right' ? 'money right' : ($columnMeta[$cellKey]['align'] === 'center' ? 'center' : '') }}">{{ $cell }}</td>
                    @endforeach
                </tr>
            @empty
                <tr>
                    <td colspan="{{ count($columnMeta) }}" class="center" style="padding:16px; color:#6b6762;">
                        Tidak ada aset yang cocok dengan filter.
                    </td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <p class="footer">OptiAsset — Laporan Daftar Aset, {{ $total }} baris.</p>
</body>
</html>