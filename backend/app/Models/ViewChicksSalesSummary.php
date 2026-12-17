<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ViewChicksSalesSummary extends Model
{

    protected $table = 'view_chicks_sales_summary';

    public $incrementing = false;
    public $timestamps = false;

    protected $guarded = [];

    protected $casts = [
        'othersCost' => 'array',
    ];
}
