<?php

namespace App\Enums;

enum StockOpnameItemStatus: string
{
    case Pending = 'pending';
    case Verified = 'verified';
    case Missing = 'missing';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Menunggu',
            self::Verified => 'Terverifikasi',
            self::Missing => 'Tidak ditemukan',
        };
    }
}
