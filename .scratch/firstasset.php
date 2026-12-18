<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
$a = \App\Models\Asset::withoutGlobalScopes()->first();
echo $a ? ($a->id . '|' . $a->kode_asset) : 'none';
echo "\n";
