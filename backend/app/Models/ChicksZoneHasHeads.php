<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ChicksZoneHasHeads extends Model
{
    protected $table='chicks_zone_has_heads';
    use HasFactory;
    protected $guarded = ['id'];

    public function cZones()
    {
        return $this->belongsTo(ChicksZone::class, 'cZoneId');
    }

    public function heads()
    {
        return $this->belongsTo(SalesEmployeeFlat::class, 'zonalHead');
    }
}
