<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * The classification tables receiving the active flag and asset code prefix.
     *
     * @var array<int, string>
     */
    private const TABLES = [
        'asset_groups',
        'asset_categories',
        'asset_clusters',
        'asset_sub_clusters',
    ];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        foreach (self::TABLES as $table) {
            Schema::table($table, function (Blueprint $blueprint) {
                $blueprint->boolean('is_active')->default(true);
                $blueprint->string('asset_code_prefix')->nullable();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        foreach (self::TABLES as $table) {
            Schema::table($table, function (Blueprint $blueprint) {
                $blueprint->dropColumn(['is_active', 'asset_code_prefix']);
            });
        }
    }
};
