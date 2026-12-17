<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ChicksZoneHasLocations extends Model
{
    protected $table='chicks_zone_has_locations';
    use HasFactory;
    protected $guarded = ['id'];

    public function cZones()
    {
        return $this->belongsTo(ChicksZone::class, 'cZoneId');
    }

    public function districts()
    {
        return $this->belongsTo(District::class, 'location');
    }
}