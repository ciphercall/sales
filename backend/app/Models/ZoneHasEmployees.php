<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ZoneHasEmployees extends Model
{
    use HasFactory;
    protected $table='zone_has_employees';

    protected $guarded = ['id'];

    public function zones()
    {
        return $this->belongsTo(Zone::class, 'zoneId');
    }

   public function employees()
{
    return $this->belongsTo(
        SalesEmployeeFlat::class,
        'employeeId',
        'employeeId'
    );
}
    
}

