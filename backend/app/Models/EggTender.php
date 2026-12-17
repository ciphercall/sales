<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class EggTender extends Model
{
    use HasFactory, SoftDeletes;

    protected $guarded = ['id'];

    protected $casts = [
        'tenderDate' => 'date',
        'bidStartAt' => 'datetime',
        'bidEndAt' => 'datetime',
        'closedAt' => 'datetime',
        'finished' => 'boolean',
        'showUpcoming' => 'boolean',
    ];

    public function items()
    {
        return $this->hasMany(EggTenderItem::class, 'tenderId');
    }

    public function dealers()
    {
        return $this->hasMany(EggTenderDealer::class, 'tenderId');
    }

    public function bids()
    {
        return $this->hasMany(EggBid::class, 'tenderId');
    }

    public function smsHistories()
    {
        return $this->hasMany(EggTenderSmsHistory::class, 'tenderId');
    }

    public function sector()
    {
        return $this->belongsTo(Sector::class, 'sectorId');
    }

    public function category()
    {
        return $this->belongsTo(Category::class, 'categoryId');
    }

    public function addedByUser()
    {
        return $this->belongsTo(User::class, 'addedBy');
    }

    public static function generateCode(): string
    {
        $prefix = config('egg_module.tender_prefix', 'T');
        $nextId = (int) static::withTrashed()->max('id') + 1;

        return $prefix . str_pad((string) $nextId, 4, '0', STR_PAD_LEFT);
    }
}
