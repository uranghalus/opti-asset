<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tb_department', function (Blueprint $table) {
            $table->uuid('id_department')->primary();
            $table->string('kode_department', 50);
            $table->string('nama_department')->nullable();
            $table->timestamps();
            $table->string('hod_user_id')->nullable();
            $table->string('manager_user_id')->nullable();
            $table->string('tenant_id')->nullable();

            $table->unique(['tenant_id', 'kode_department']);
            $table->index('hod_user_id', 'tb_department_hod_user_id_foreign');
            $table->index('manager_user_id', 'tb_department_manager_user_id_foreign');
            $table->foreign('tenant_id')->references('id')->on('tenants')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tb_department');
    }
};
