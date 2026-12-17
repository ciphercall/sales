<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EggTenderDealer extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $casts = [
        'notifiedAt' => 'datetime',
    ];

    public function tender()
    {
        return $this->belongsTo(EggTender::class, 'tenderId');
    }

    public function dealer()
    {
        return $this->belongsTo(Dealer::class, 'dealerId');
    }
}
