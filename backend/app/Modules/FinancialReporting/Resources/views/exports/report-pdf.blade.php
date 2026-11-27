<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>{{ strtoupper($reportType) }} Report</title>
    <style>
        * {
            box-sizing: border-box;
        }
        body {
            font-family: "DejaVu Sans", sans-serif;
            font-size: 10px;
            color: #0f172a;
            margin: 0;
            padding: 0;
            line-height: 1.4;
        }
        .header {
            border-bottom: 2px solid #0f172a;
            padding-bottom: 10px;
            margin-bottom: 14px;
        }
        .header-table {
            width: 100%;
            border-collapse: collapse;
        }
        .title {
            font-size: 18px;
            font-weight: 700;
            letter-spacing: 0.4px;
            margin: 0 0 2px 0;
        }
        .subtitle {
            font-size: 9.5px;
            color: #475569;
            margin: 0;
        }
        .meta-right {
            text-align: right;
            font-size: 9px;
            color: #475569;
            vertical-align: bottom;
        }
        .section-title {
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #334155;
            margin: 14px 0 6px 0;
        }
        table.data-table {
            width: 100%;
            border-collapse: separate;
            border-spacing: 0;
            margin-bottom: 12px;
        }
        table.data-table thead {
            display: table-header-group;
        }
        table.data-table tr {
            page-break-inside: avoid;
        }
        table.data-table th {
            background-color: #1e293b;
            color: #ffffff;
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.3px;
            text-align: left;
            padding: 6px 8px;
            border-top: 1px solid #1e293b;
            border-bottom: 1px solid #1e293b;
            border-right: 1px solid #334155;
        }
        table.data-table th:first-child {
            border-left: 1px solid #1e293b;
        }
        table.data-table th:last-child {
            border-right: 1px solid #1e293b;
        }
        table.data-table td {
            padding: 5px 8px;
            border-bottom: 1px solid #cbd5e1;
            border-right: 1px solid #cbd5e1;
            vertical-align: top;
            word-wrap: break-word;
        }
        table.data-table td:first-child {
            border-left: 1px solid #cbd5e1;
        }
        table.data-table tbody tr:nth-child(even) td {
            background-color: #f8fafc;
        }
        table.summary-table {
            width: 100%;
            table-layout: fixed;
            border-collapse: separate;
            border-spacing: 0;
            margin-bottom: 12px;
        }
        table.summary-table td {
            padding: 6px 8px;
            border-right: 1px solid #cbd5e1;
            border-bottom: 1px solid #cbd5e1;
            background-color: #f8fafc;
            vertical-align: top;
        }
        table.summary-table td:first-child {
            border-left: 1px solid #cbd5e1;
        }
        table.summary-table tr:first-child td {
            border-top: 1px solid #cbd5e1;
        }
        table.summary-table td.summary-empty {
            background-color: #ffffff;
        }
        .summary-label {
            font-size: 8.5px;
            text-transform: uppercase;
            color: #475569;
            display: block;
            margin-bottom: 2px;
        }
        .summary-value {
            font-size: 12px;
            font-weight: 700;
            color: #0f172a;
        }
        .text-right {
            text-align: right;
        }
        .empty-box {
            border: 1px dashed #94a3b8;
            padding: 16px;
            text-align: center;
            color: #475569;
            background-color: #f8fafc;
        }
        .footer-note {
            margin-top: 12px;
            font-size: 8.5px;
            color: #64748b;
            text-align: right;
        }
    </style>
</head>
<body>
    @php
        $period = is_array($report['period'] ?? null) ? $report['period'] : null;
        $summary = is_array($report['summary'] ?? null) ? $report['summary'] : [];
        $paymentBreakdown = is_array($report['payment_breakdown'] ?? null) ? $report['payment_breakdown'] : [];
        $expenseBreakdown = is_array($report['expense_breakdown'] ?? null) ? $report['expense_breakdown'] : [];
        $headers = $rows !== [] ? array_keys($rows[0]) : [];
        $numericColumns = [
            'subtotal',
            'discount_total',
            'tax_total',
            'grand_total',
            'qty_on_hand',
            'unit_cost',
            'valuation',
            'amount',
        ];
    @endphp

    <div class="header">
        <table class="header-table">
            <tr>
                <td>
                    <p class="title">{{ strtoupper($reportType) }} REPORT</p>
                    <p class="subtitle">
                        @if($period !== null && isset($period['from'], $period['to']))
                            Period: {{ $period['from'] }} to {{ $period['to'] }}
                        @else
                            Point-in-time snapshot
                        @endif
                    </p>
                </td>
                <td class="meta-right">
                    Generated: {{ $generatedAt }}
                </td>
            </tr>
        </table>
    </div>

    @if($summary !== [])
        @php
            $summaryCols = min(4, max(1, count($summary)));
        @endphp
        <div class="section-title">Summary</div>
        <table class="summary-table">
            @foreach(array_chunk($summary, $summaryCols, true) as $chunk)
                <tr>
                    @foreach($chunk as $key => $val)
                        <td style="width: {{ round(100 / $summaryCols, 4) }}%;">
                            <span class="summary-label">{{ ucwords(str_replace('_', ' ', (string) $key)) }}</span>
                            <span class="summary-value">
                                {{ is_bool($val) ? ($val ? 'Yes' : 'No') : (is_scalar($val) ? (string) $val : '') }}
                            </span>
                        </td>
                    @endforeach
                    @for($emptyIdx = count($chunk); $emptyIdx < $summaryCols; $emptyIdx++)
                        <td class="summary-empty" style="width: {{ round(100 / $summaryCols, 4) }}%;">&nbsp;</td>
                    @endfor
                </tr>
            @endforeach
        </table>
    @endif

    @if($paymentBreakdown !== [])
        <div class="section-title">Payment Breakdown</div>
        <table class="data-table">
            <thead>
                <tr>
                    <th>Payment Method</th>
                    <th class="text-right">Total</th>
                </tr>
            </thead>
            <tbody>
                @foreach($paymentBreakdown as $method => $total)
                    <tr>
                        <td>{{ (string) $method }}</td>
                        <td class="text-right">{{ is_scalar($total) ? (string) $total : '0.00' }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    @if($expenseBreakdown !== [])
        <div class="section-title">Expense Breakdown</div>
        <table class="data-table">
            <thead>
                <tr>
                    <th>Category</th>
                    <th class="text-right">Total</th>
                </tr>
            </thead>
            <tbody>
                @foreach($expenseBreakdown as $category => $total)
                    <tr>
                        <td>{{ (string) $category }}</td>
                        <td class="text-right">{{ is_scalar($total) ? (string) $total : '0.00' }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    <div class="section-title">Details</div>
    @if($rows === [])
        <div class="empty-box">No records found for the selected filters.</div>
    @else
        <table class="data-table">
            <thead>
                <tr>
                    @foreach($headers as $header)
                        <th class="{{ in_array((string) $header, $numericColumns, true) ? 'text-right' : '' }}">
                            {{ ucwords(str_replace('_', ' ', (string) $header)) }}
                        </th>
                    @endforeach
                </tr>
            </thead>
            <tbody>
                @foreach($rows as $row)
                    <tr>
                        @foreach($headers as $header)
                            @php
                                $cell = $row[$header] ?? '';
                                $formatted = is_bool($cell)
                                    ? ($cell ? 'Yes' : 'No')
                                    : (is_scalar($cell) ? (string) $cell : '');
                            @endphp
                            <td class="{{ in_array((string) $header, $numericColumns, true) ? 'text-right' : '' }}">
                                {{ $formatted }}
                            </td>
                        @endforeach
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    <div class="footer-note">Enterprise POS — Automated Financial &amp; Operational Report</div>
</body>
</html>
