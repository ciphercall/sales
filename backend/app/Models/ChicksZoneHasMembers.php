<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ChicksZoneHasMembers extends Model
{
    protected $table='chicks_zone_has_members';
    use HasFactory;
    protected $guarded = ['id'];

    public function cZones()
    {
        return $this->belongsTo(ChicksZone::class, 'cZoneId');
    }

    public function members()
    {
        return $this->belongsTo(SalesEmployeeFlat::class, 'zonalMember');
    }
}