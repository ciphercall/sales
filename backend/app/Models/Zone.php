<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Zone extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];

    public function zType()
    {
        return $this->hasOne(PaymentType::class, 'id', 'zoneType');
    }

    public function districts()
    {
        return $this->belongsToMany(District::class, 'zone_has_districts', 'zoneId', 'districtId');
    }

  
public function employees()
{
    return $this->belongsToMany(
        SalesEmployeeFlat::class,
        'zone_has_employees',
        'zoneId',
        'employeeId',
        'id',
        'employeeId'
    );
}


}
