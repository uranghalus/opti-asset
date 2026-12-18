<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\Tenant;
use App\Models\User;

echo "TENANTS:\n";
foreach (Tenant::withoutGlobalScopes()->get() as $t) {
    echo "  id={$t->id} code={$t->code} name={$t->name} active=" . ($t->is_active ? '1' : '0') . "\n";
}
echo "USERS (first 8):\n";
foreach (User::withoutGlobalScopes()->limit(8)->get() as $u) {
    echo "  {$u->email} tenant_id={$u->tenant_id} super=" . ($u->is_super_admin ? '1' : '0') . "\n";
}
echo "ASSETS per tenant:\n";
foreach (\App\Models\Asset::withoutGlobalScopes()->select('tenant_id', \DB::raw('count(*) as c'))->groupBy('tenant_id')->get() as $r) {
    echo "  tenant_id={$r->tenant_id} assets={$r->c}\n";
}
