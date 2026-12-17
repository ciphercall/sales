<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ChicksZone extends Model
{
    use HasFactory,SoftDeletes;
    protected $guarded = ['id'];

    public function districts()
    {
        return $this->belongsToMany(District::class, 'chicks_zone_has_locations', 'cZoneId', 'location');
    }

    public function heads()
    {
        return $this->belongsToMany(SalesEmployeeFlat::class, 'chicks_zone_has_heads', 'cZoneId', 'zonalHead');
    }

    public function members()
    {
        return $this->belongsToMany(SalesEmployeeFlat::class, 'chicks_zone_has_members', 'cZoneId', 'zonalMember');
    }

}