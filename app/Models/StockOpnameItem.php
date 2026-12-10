<?php

namespace App\Models;

use App\Enums\StockOpnameItemStatus;
use App\Models\Concerns\BelongsToTenant;
use Database\Factories\StockOpnameItemFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $tenant_id
 * @property string $stock_opname_id
 * @property string $asset_id
 * @property StockOpnameItemStatus $status
 * @property string|null $verified_by
 * @property Carbon|null $verified_at
 * @property string|null $note
 */
class StockOpnameItem extends Model
{
    /** @use HasFactory<StockOpnameItemFactory> */
    use BelongsToTenant, HasFactory, HasUuids;

    protected $fillable = [
        'stock_opname_id',
        'asset_id',
        'status',
        'verified_by',
        'verified_at',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'status' => StockOpnameItemStatus::class,
            'verified_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<StockOpname, $this> */
    public function stockOpname(): BelongsTo
    {
        return $this->belongsTo(StockOpname::class);
    }

    /** @return BelongsTo<Asset, $this> */
    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class);
    }
}
