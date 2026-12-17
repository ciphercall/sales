<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Vehicle extends Model
{
    use HasFactory,SoftDeletes;

    protected $guarded = ['id'];

    protected $fillable = [
        'vehicleNo', 'vehicleType', 'brand', 'model', 'engineNo', 'chassisNo',
        'registrationNo', 'registrationDate', 'purchaseDate', 'capacityKg', 'boxQty',
        'fuelType', 'currentMeterReading', 'status', 'remarks',
    ];
}
