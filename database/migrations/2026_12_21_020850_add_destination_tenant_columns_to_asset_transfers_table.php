<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('asset_transfers', function (Blueprint $table) {
            $table->string('to_tenant_id')->nullable()->after('tenant_id');
            $table->uuid('to_asset_id')->nullable()->after('asset_id');
            $table->index('to_tenant_id');
            $table->foreign('to_tenant_id')->references('id')->on('tenants')->nullOnDelete();
            $table->foreign('to_asset_id')->references('id')->on('assets')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('asset_transfers', function (Blueprint $table) {
            $table->dropForeign(['to_tenant_id']);
            $table->dropForeign(['to_asset_id']);
            $table->dropIndex(['to_tenant_id']);
            $table->dropColumn(['to_tenant_id', 'to_asset_id']);
        });
    }
};
