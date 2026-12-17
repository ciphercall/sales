<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EggTenderSmsHistory extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    public function tender()
    {
        return $this->belongsTo(EggTender::class, 'tenderId');
    }

    public function dealer()
    {
        return $this->belongsTo(Dealer::class, 'dealerId');
    }

    public function sentByUser()
    {
        return $this->belongsTo(User::class, 'sentBy');
    }
}
