<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('asset_clusters', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('tenant_id');
            $table->uuid('asset_category_id');
            $table->string('code', 20)->nullable();
            $table->string('name');
            $table->unsignedInteger('sort_order')->default(0);
            $table->text('description')->nullable();
            $table->timestamps();
            $table->enum('classification_type', ['peralatan', 'aktiva_tetap'])->nullable();
            $table->boolean('is_active')->default(true);
            $table->string('asset_code_prefix')->nullable();

            $table->unique(['tenant_id', 'classification_type', 'asset_category_id', 'code'], 'asset_clusters_code_per_type_unique');
            $table->index(['asset_category_id', 'sort_order', 'code'], 'asset_clusters_category_sort_code_index');
            $table->unique(['id', 'classification_type'], 'asset_clusters_id_classification_type_unique');
            $table->index('classification_type', 'asset_clusters_classification_type_index');
            $table->index(['asset_category_id', 'classification_type'], 'asset_clusters_classification_type_parent_index');
            $table->foreign(['asset_category_id', 'classification_type'], 'asset_clusters_classification_type_parent_fk')
                ->references(['id', 'classification_type'])
                ->on('asset_categories')
                ->cascadeOnDelete();
            $table->foreign('tenant_id')->references('id')->on('tenants')->cascadeOnDelete();
            $table->foreign('asset_category_id')->references('id')->on('asset_categories')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('asset_clusters');
    }
};
