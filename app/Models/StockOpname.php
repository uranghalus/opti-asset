<?php

namespace App\Models;

use App\Enums\StockOpnameStatus;
use App\Models\Concerns\BelongsToTenant;
use Database\Factories\StockOpnameFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $tenant_id
 * @property string|null $user_id
 * @property string $title
 * @property StockOpnameStatus $status
 * @property Carbon|null $started_at
 * @property Carbon|null $closed_at
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class StockOpname extends Model
{
    /** @use HasFactory<StockOpnameFactory> */
    use BelongsToTenant, HasFactory, HasUuids;

    protected $fillable = [
        'title',
        'status',
        'started_at',
        'closed_at',
        'notes',
        'user_id',
    ];

    protected function casts(): array
    {
        return [
            'status' => StockOpnameStatus::class,
            'started_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    /** @return HasMany<StockOpnameItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(StockOpnameItem::class);
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
