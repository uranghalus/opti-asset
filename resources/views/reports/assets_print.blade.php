<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Laporan Daftar Aset — {{ $tenantName }}</title>
    <link href="https://fonts.googleapis.com/css2?family=Public+Sans:wght@400;500;600;700&family=Noto+Sans+Mono:wght@400&display=swap" rel="stylesheet">
    <style>
        * { box-sizing: border-box; }
        body {
            margin: 0;
            padding: 32px;
            font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
            background-color: #f2efed;
            color: #25221e;
        }
        .sheet {
            max-width: 1200px;
            margin: 0 auto;
            background: #ffffff;
            border: 1px solid #d8d4d0;
            border-radius: 12px;
            padding: 32px;
        }
        .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; }
        .title { font-size: 20px; font-weight: 700; margin: 0; }
        .subtitle { font-size: 13px; color: #6b6762; margin: 4px 0 0; }
        .stamp { text-align: right; font-size: 12px; color: #6b6762; }
        .stamp strong { display: block; font-size: 13px; color: #25221e; }
        .filters { margin: 20px 0 0; display: flex; flex-wrap: wrap; gap: 6px; }
        .chip {
            font-size: 11px;
            border: 1px solid #d8d4d0;
            border-radius: 999px;
            padding: 3px 10px;
            background: #f9f7f6;
            color: #6b6762;
        }
        .chip b { color: #25221e; font-weight: 600; }
        .summary { display: flex; gap: 24px; margin: 20px 0 0; font-size: 12px; color: #6b6762; }
        .summary b { display: block; font-size: 14px; color: #25221e; font-family: 'Noto Sans Mono', monospace; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
        thead th {
            background: #4f46e5;
            color: #ffffff;
            text-align: left;
            font-weight: 600;
            padding: 8px 10px;
            border: 1px solid #4f46e5;
            white-space: nowrap;
        }
        tbody td { padding: 7px 10px; border: 1px solid #d8d4d0; vertical-align: top; }
        tbody tr:nth-child(even) td { background: #f9f7f6; }
        td.right { text-align: right; font-family: 'Noto Sans Mono', monospace; white-space: nowrap; }
        th.right { text-align: right; }
        td.center, th.center { text-align: center; }
        .row-no { color: #6b6762; font-family: 'Noto Sans Mono', monospace; }
        .actions { margin-top: 24px; display: flex; gap: 12px; }
        button, a.btn {
            font-family: inherit;
            font-size: 13px;
            font-weight: 600;
            padding: 9px 18px;
            border-radius: 8px;
            border: 1px solid #4f46e5;
            background: #4f46e5;
            color: #ffffff;
            cursor: pointer;
            text-decoration: none;
        }
        a.btn { background: #ffffff; color: #6b6762; border-color: #d8d4d0; }
        .footer { margin-top: 16px; font-size: 11px; color: #6b6762; }
        @media print {
            body { background: #ffffff; padding: 0; }
            .sheet { border: 0; border-radius: 0; padding: 0; max-width: none; }
            .actions { display: none; }
            thead th { background: #4f46e5 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            tbody tr:nth-child(even) td { background: #f9f7f6 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
    </style>
</head>
<body>
    <div class="sheet">
        <div class="head">
            <div>
                <h1 class="title">Laporan Daftar Aset</h1>
                <p class="subtitle">{{ $tenantName }}</p>
            </div>
            <div class="stamp">
                <strong>{{ $printedAt->translatedFormat('d F Y, H:i') }}</strong>
                {{ $total }} aset
            </div>
        </div>

        @if ($filterSummary !== [])
            <div class="filters">
                @foreach ($filterSummary as $label => $value)
                    <span class="chip">{{ $label }}: <b>{{ $value }}</b></span>
                @endforeach
            </div>
        @endif

        <div class="summary">
            <div>
                Total nilai pembelian
                <b>Rp {{ number_format((float) $totalPurchasePrice, 0, ',', '.') }}</b>
            </div>
            <div>
                Total nilai perolehan
                <b>Rp {{ number_format((float) $totalAcquisitionCost, 0, ',', '.') }}</b>
            </div>
        </div>

        <table>
            <thead>
                <tr>
                    <th class="center">No</th>
                    @foreach ($columnMeta as $meta)
                        <th class="{{ $meta['align'] === 'right' ? 'right' : ($meta['align'] === 'center' ? 'center' : '') }}">{{ $meta['label'] }}</th>
                    @endforeach
                </tr>
            </thead>
            <tbody>
                @forelse ($rows as $index => $row)
                    <tr>
                        <td class="center row-no">{{ $index + 1 }}</td>
                        @foreach ($row as $cellKey => $cell)
                            <td class="{{ $columnMeta[$cellKey]['align'] === 'right' ? 'right' : ($columnMeta[$cellKey]['align'] === 'center' ? 'center' : '') }}">{{ $cell }}</td>
                        @endforeach
                    </tr>
                @empty
                    <tr>
                        <td colspan="{{ count($columnMeta) + 1 }}" style="text-align:center; padding:32px; color:#6b6762;">
                            Tidak ada aset yang cocok dengan filter.
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>

        <div class="actions">
            <button type="button" onclick="window.print()">Cetak</button>
            <a class="btn" href="javascript:window.close()">Tutup</a>
        </div>

        <p class="footer">Dicetak dari OptiAsset pada {{ $printedAt->translatedFormat('d F Y, H:i') }}.</p>
    </div>
</body>
</html>