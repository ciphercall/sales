<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TrImage extends Model
{
    use HasFactory;

    protected $table = 'tr_images';

    protected $fillable = [
        'trType',
        'trId',
        'trfId',
        'image',
        'imageId',
        'imagePath',
        'date',
        'crBy',
        'appBy',
        'status',
    ];

    protected $casts = [
        'trId' => 'integer',
        'crBy' => 'integer',
        'appBy' => 'integer',
        'date' => 'date:Y-m-d',
    ];
}
