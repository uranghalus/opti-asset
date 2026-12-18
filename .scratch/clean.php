<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\DB;

$tables = ['asset_histories', 'asset_transfers', 'asset_disposals', 'stock_opname_items', 'assets', 'items'];
foreach ($tables as $t) {
    try {
        $n = DB::table($t)->delete();
        echo "$t cleared ($n)\n";
    } catch (\Throwable $e) {
        echo "$t ERR " . $e->getMessage() . "\n";
    }
}
echo "assets now: " . DB::table('assets')->count() . "\n";
