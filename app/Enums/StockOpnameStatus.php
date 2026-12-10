<?php

namespace App\Enums;

enum StockOpnameStatus: string
{
    case Open = 'open';
    case Closed = 'closed';

    public function label(): string
    {
        return match ($this) {
            self::Open => 'Berlangsung',
            self::Closed => 'Ditutup',
        };
    }
}
