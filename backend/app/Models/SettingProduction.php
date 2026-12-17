<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SettingProduction extends Model
{
    protected $table = 'production_settings';

    protected $fillable = [
        'settingID',
        'settingDate',
        'settingTime',
        'flockNo',
        'hatchNo',
        'eggWeight',
        'breed',
        'transferDate',
        'hatchDate',
        'totalCandelling',
        'transferBrusting',
        'GradeA',
        'GradeB',
        'GradeC',
        'earlyMortality',
        'lateMortality',
        'pipLose',
        'hatchBrusting',
        'chicksWeight',
        'completed',
        'chicksType',
        'chicksColor',
        'cockChicksA',
        'cockChicksB',
        'hatchery',
        'setterNo',
        'setterColor',
        'totalTray',
        'totalEgg',
        'note',
        'settingNote',
    ];
}
