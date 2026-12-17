<?php

namespace App\Http\Controllers\Api\Chicks;

use App\Http\Controllers\Controller;
use App\Models\SettingProduction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SettingProductionController extends Controller
{

    public function index(Request $request)
    {
        $hatchery    = trim((string) $request->query('hatchery', ''));
        $hatchDate   = trim((string) $request->query('hatchDate', ''));
        $settingID   = trim((string) $request->query('settingID', ''));
        $settingDate = trim((string) $request->query('settingDate', ''));
        $limit       = (int) $request->query('limit', 0);

        $q = DB::table('production_settings')->select([
            'id','settingID','settingDate','settingTime','flockNo','hatchNo',
            'eggWeight','breed','transferDate','hatchDate','totalCandelling',
            'transferBrusting','GradeA','GradeB','GradeC','earlyMortality',
            'lateMortality','pipLose','hatchBrusting','chicksWeight','completed',
            'chicksType','chicksColor','cockChicksA','cockChicksB','hatchery',
            'setterNo','setterColor','totalTray','totalEgg','note','settingNote',
            'status','created_at','updated_at',
        ]);

        if ($hatchery !== '') {
            $q->whereRaw('LOWER(hatchery) = ?', [strtolower($hatchery)]);
        }

        if ($hatchDate !== '') {
            $q->whereDate('hatchDate', $hatchDate);
        }

        if ($settingID !== '') {
            $q->where('settingID', $settingID);
        }

        if ($settingDate !== '') {
            $q->whereDate('settingDate', $settingDate);
        }

        if ($limit > 0) {
            $p = $q->paginate($limit);
            return response()->json([
                'data' => $p->items(),
                'meta' => [
                    'current_page' => $p->currentPage(),
                    'last_page'    => $p->lastPage(),
                    'per_page'     => $p->perPage(),
                    'total'        => $p->total(),
                ],
            ]);
        }

        return response()->json(['data' => $q->get()]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'settingID'         => 'required|string',
            'settingDate'       => 'required|date',
            'settingTime'       => 'nullable',
            'flockNo'           => 'nullable|string',
            'hatchNo'           => 'nullable|string',
            'eggWeight'         => 'nullable|numeric',
            'breed'             => 'nullable|string',
            'transferDate'      => 'nullable|date',
            'hatchDate'         => 'nullable|date',
            'totalCandelling'   => 'nullable|numeric',
            'transferBrusting'  => 'nullable|numeric',
            'GradeA'            => 'nullable|numeric',
            'GradeB'            => 'nullable|numeric',
            'GradeC'            => 'nullable|numeric',
            'earlyMortality'    => 'nullable|numeric',
            'lateMortality'     => 'nullable|numeric',
            'pipLose'           => 'nullable|numeric',
            'hatchBrusting'     => 'nullable|numeric',
            'chicksWeight'      => 'nullable|numeric',
            'completed'         => 'nullable|string',
            'chicksType'        => 'nullable|string',
            'chicksColor'       => 'nullable|string',
            'cockChicksA'       => 'nullable|string',
            'cockChicksB'       => 'nullable|string',
            'hatchery'          => 'nullable|string',
            'setterNo'          => 'nullable|string',
            'setterColor'       => 'nullable|string',
            'totalTray'         => 'nullable|numeric',
            'totalEgg'          => 'nullable|numeric',
            'note'              => 'nullable|string',
            'settingNote'       => 'nullable|string',
            'status'            => 'nullable|string|in:approved,pending,rejected',
        ]);

        $record = SettingProduction::create($validated);

        return response()->json([
            'message' => 'Production setting record created successfully',
            'data'    => $record
        ], 201);
    }

    //
    public function getFilterSettingIds()
{
    $startDate = now()->subMonth()->startOfDay();   //  pre one month
    $endDate   = now()->addDays(21)->endOfDay();    //  +21 days

    $settings = SettingProduction::whereBetween('hatchDate', [$startDate, $endDate])
        ->select('id', 'settingID')
        ->orderBy('hatchDate', 'desc')
        ->get();

    return response()->json([
        'message' => 'Success!',
        'data' => $settings,
    ], 200);
}

}