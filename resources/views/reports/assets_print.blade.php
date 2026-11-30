@php
    /** @var array<int, array<int, string>> $rows */
    /** @var array<int, array{label: string, align: string}> $columnMeta */
    /** @var array<string, string> $filterSummary */
    $rp = fn ($value): string => 'Rp'.number_format((float) $value, 0, ',', '.');
@endphp
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Laporan Daftar Aset — {{ $tenantName }}</title>
    <style>
        :root {
            --ink: #0a2540;
            --ink-muted: #425466;
            --ink-subtle: #6b7b8f;
            --border: #d9e2ec;
            --paper: #f6f9fc;
            --primary: #635bff;
        }

        * {
            box-sizing: border-box;
        }

        body {
            font-family: "Public Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
            color: var(--ink);
            background: var(--paper);
            margin: 0;
            padding: 24px;
            font-size: 12px;
        }

        .toolbar {
            display: flex;
            justify-content: flex-end;
            margin-bottom: 16px;
        }

        .toolbar button {
            font: inherit;
            font-weight: 600;
            color: #fff;
            background: var(--primary);
            border: 0;
            border-radius: 6px;
            padding: 8px 16px;
            cursor: pointer;
        }

        .sheet {
            max-width: 1400px;
            margin: 0 auto;
            background: #fff;
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 24px 28px;
        }

        h1 {
            font-size: 20px;
            margin: 0;
            letter-spacing: -0.01em;
        }

        .meta {
            color: var(--ink-muted);
            margin-top: 4px;
        }

        .summary {
            display: flex;
            flex-wrap: wrap;
            gap: 8px 32px;
            margin: 16px 0;
            padding: 12px 16px;
            background: var(--paper);
            border: 1px solid var(--border);
            border-radius: 6px;
        }

        .summary .item span {
            display: block;
            color: var(--ink-subtle);
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.04em;
        }

        .summary .item strong {
            font-size: 14px;
            font-variant-numeric: tabular-nums;
        }

        .filters {
            margin-bottom: 16px;
            line-height: 1.7;
        }

        .filters .chip {
            display: inline-block;
            border: 1px solid var(--border);
            border-radius: 4px;
            background: var(--paper);
            padding: 2px 8px;
            margin: 0 6px 4px 0;
            font-size: 11px;
        }

        .filters .chip b {
            color: var(--ink-muted);
            font-weight: 600;
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        thead th {
            background: var(--paper);
            border: 1px solid var(--border);
            border-bottom: 2px solid var(--ink);
            padding: 8px 10px;
            text-align: left;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            color: var(--ink-muted);
            white-space: nowrap;
        }

        tbody td {
            border: 1px solid var(--border);
            padding: 6px 10px;
            vertical-align: top;
        }

        tbody tr:nth-child(even) td {
            background: #fafbfd;
        }

        .text-right { text-align: right; }
        .text-center { text-align: center; }

        .empty {
            text-align: center;
            color: var(--ink-subtle);
            padding: 24px;
        }

        @media print {
            body {
                background: #fff;
                padding: 0;
                font-size: 10px;
            }

            .toolbar {
                display: none;
            }

            .sheet {
                border: 0;
                border-radius: 0;
                padding: 0;
                max-width: none;
            }

            thead {
                display: table-header-group;
            }

            tr {
                break-inside: avoid;
            }
        }
    </style>
</head>
<body>
    <div class="toolbar">
        <button type="button" onclick="window.print()">Cetak</button>
    </div>

    <div class="sheet">
        <h1>Laporan Daftar Aset</h1>
        <div class="meta">
            {{ $tenantName }} &middot; Dicetak {{ $printedAt->format('d/m/Y H:i') }}
        </div>

        <div class="summary">
            <div class="item">
                <span>Total Aset</span>
                <strong>{{ number_format($total, 0, ',', '.') }}</strong>
            </div>
            <div class="item">
                <span>Total Harga Pembelian</span>
                <strong>{{ $rp($totalPurchasePrice) }}</strong>
            </div>
            <div class="item">
                <span>Total Nilai Perolehan</span>
                <strong>{{ $rp($totalAcquisitionCost) }}</strong>
            </div>
        </div>

        @if (! empty($filterSummary))
            <div class="filters">
                @foreach ($filterSummary as $label => $value)
                    <span class="chip"><b>{{ $label }}:</b> {{ $value }}</span>
                @endforeach
            </div>
        @endif

        <table>
            <thead>
                <tr>
                    @foreach ($columnMeta as $meta)
                        <th class="text-{{ $meta['align'] }}">{{ $meta['label'] }}</th>
                    @endforeach
                </tr>
            </thead>
            <tbody>
                @forelse ($rows as $row)
                    <tr>
                        @foreach ($row as $index => $value)
                            <td class="text-{{ $columnMeta[$index]['align'] }}">{{ $value }}</td>
                        @endforeach
                    </tr>
                @empty
                    <tr>
                        <td class="empty" colspan="{{ count($columnMeta) }}">Tidak ada data</td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>

    <script>
        window.addEventListener('load', function () {
            window.print();
        });
    </script>
</body>
</html>
