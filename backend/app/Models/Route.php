<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Route extends Model
{
    use HasFactory,SoftDeletes;

    protected $guarded = ['id'];
    protected $table = 'routes';
    protected $fillable = [
        'name',
        'routeDetail',
        'sourceLocation',
        'destinationLocation',
        'estimatedDistanceKm',
        'estimatedTimeMinutes',
        'routeType',
        'remarks',
        'status',
    ];
}
