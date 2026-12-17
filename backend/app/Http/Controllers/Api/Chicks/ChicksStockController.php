<?php

namespace App\Http\Controllers\Api\Chicks;

use App\Http\Controllers\Controller;
use App\Http\Resources\Chicks\ChicksStockResource;
use App\Models\ChicksStock;
use App\Models\Product;
use App\Models\ViewChicksStock;
use App\Services\ChicksStockService;
use Illuminate\Http\Request;
use Carbon\Carbon;
use App\Traits\SectorFilter;
use Illuminate\Support\Facades\DB;

class ChicksStockController extends Controller
{

    use SectorFilter;

    protected $chicksStockService;

    public function __construct(ChicksStockService $chicksStockService)
    {
        $this->chicksStockService = $chicksStockService;
    }

    public function indexddd(Request $request)
    {
        $sectorId        = $request->sectorId ?? null;
        $productId       = $request->productId ?? null;
        $childCategoryId = $request->childCategoryId ?? null;
        $breedId         = $request->breedId ?? null;

        // as-of
        try {
            $asOf = $request->query('date')
                ? \Carbon\Carbon::parse($request->query('date'))->format('Y-m-d')
                : \Carbon\Carbon::today()->format('Y-m-d');
        } catch (\Exception $e) {
            $asOf = \Carbon\Carbon::today()->format('Y-m-d');
        }
        $isToday = $asOf === \Carbon\Carbon::today()->format('Y-m-d');

        $userId  = auth()->id();
        $canPass = $this->adminFilter($userId);

        // ---------- common filters (<= asOf) ----------
        $baseParts = ['v."stockDate" <= ?'];
        $baseBind  = [$asOf];

        if ($sectorId) {
            if (!$canPass) {
                $allowed = \App\Models\UserManagesSectors::where('userId',$userId)->pluck('sectorId')->all();
                if (!in_array($sectorId, $allowed)) {
                    return response()->json(['message'=>'Unauthorized access to this sector'], 403);
                }
            }
            $baseParts[] = 'v."sectorId" = ?'; $baseBind[] = (int)$sectorId;
        } elseif (!$canPass) {
            $allowed = \App\Models\UserManagesSectors::where('userId',$userId)->pluck('sectorId')->all();
            if (!$allowed) return response()->json(['message'=>'No assigned sectors.'],403);
            $baseParts[] = 'v."sectorId" IN ('.implode(',', array_fill(0,count($allowed),'?')).')';
            $baseBind    = array_merge($baseBind, array_map('intval',$allowed));
        }

        if ($productId) {
            $baseParts[] = 'v."productId" = ?'; $baseBind[] = (int)$productId;
        }
        if ($childCategoryId) {
            $pids = \App\Models\Product::where('childCategoryId',$childCategoryId)->pluck('id')->all();
            if (!$pids) return response()->json(['message'=>'Running stock fetched successfully!','data'=>[]],200);
            $baseParts[] = 'v."productId" IN ('.implode(',', array_fill(0,count($pids),'?')).')';
            $baseBind    = array_merge($baseBind, array_map('intval',$pids));
        }
        if ($breedId) {
            $baseParts[] = 'v."breedId" = ?'; $baseBind[] = (int)$breedId;
        }

        // ========== TODAY fast-path (include zeros) ==========
        if ($isToday) {
            $existsWhere = 'WHERE v."stockDate" = ?'
                .(count($baseParts) > 1 ? ' AND '.implode(' AND ', array_slice($baseParts,1)) : '');
            $existsArgs  = array_merge([$asOf], array_slice($baseBind,1));
            $exists = !empty(\DB::select('SELECT 1 FROM "view_chicks_stocks" v '.$existsWhere.' LIMIT 1', $existsArgs));

            if ($exists) {
                $todaySql = 'SELECT
                        v."chicks_stock_id" AS id_raw,
                        v."sectorId", v."sectorname",
                        v."productId", v."productname", v."shortname",
                        v."breedId", v."breedname",
                        v."stockType",
                        v."batchNo",
                        v."stockDate",
                        v."approxQty",
                        v."finalQty",
                        v."closing"
                    FROM "view_chicks_stocks" v '.$existsWhere.'
                    ORDER BY v."sectorId", v."productname", v."batchNo"';

                $rows = collect(\DB::select($todaySql, $existsArgs));

                // aggregates
                $sectorTotals = $prodTotals = $batchTotals = $breedTotals = [];
                foreach ($rows as $r) {
                    $s=(string)$r->sectorId; $p=(string)$r->productId; $b=(string)($r->batchNo??''); $br=(string)($r->breedId??''); $cl=(float)($r->closing??0);
                    $sectorTotals[$s]=($sectorTotals[$s]??0)+$cl;
                    $prodTotals[$s.'|'.$p]=($prodTotals[$s.'|'.$p]??0)+$cl;
                    $batchTotals[$s.'|'.$p.'|'.$b]=($batchTotals[$s.'|'.$p.'|'.$b]??0)+$cl;
                    $breedTotals[$s.'|'.$br]=($breedTotals[$s.'|'.$br]??0)+$cl;
                }

                $data = $rows->map(function($r) use($sectorTotals,$prodTotals,$batchTotals,$breedTotals){
                    $s=(string)$r->sectorId; $p=(string)$r->productId; $b=(string)($r->batchNo??''); $br=(string)($r->breedId??'');
                    $final=(float)($r->finalQty??0); $approx=(float)($r->approxQty??0);
                    return [
                        'id'                    => $r->id_raw ?? null,
                        'sectorId'              => $r->sectorId,
                        'sectorName'            => $r->sectorname ?? null,
                        'productId'             => $r->productId,
                        'productName'           => $r->productname ?? null,
                        'batchNo'               => $r->batchNo,
                        'approxQty'             => $r->approxQty,
                        'finalQty'              => $r->finalQty,
                        'closingBalance'        => (float)($r->closing ?? 0),
                        'stockDate'             => $r->stockDate,
                        'stockType'             => $r->stockType ?? ($final>0 ? 'finalized' : 'approx'),
                        'breedId'               => $r->breedId,
                        'breedName'             => $r->breedname ?? null,
                        'sectorClosingBalance'  => (float)($sectorTotals[$s] ?? 0),
                        'productClosingBalance' => (float)($prodTotals[$s.'|'.$p] ?? 0),
                        'batchClosingBalance'   => (float)($batchTotals[$s.'|'.$p.'|'.$b] ?? 0),
                        'breedClosingBalance'   => (float)($breedTotals[$s.'|'.$br] ?? 0),
                    ];
                })->values();

                return response()->json([
                    'message' => 'Running stock (today, zeros included)',
                    'as_of'   => $asOf,
                    'data'    => $data,
                ], 200);
            }
        }

        // ========== FALLBACK / NON-TODAY: zeros excluded ==========
        // latest date per (sector, product) with closing > 0, then fetch that day's rows (closing > 0)
        $partsLatest = $baseParts; $bindLatest = $baseBind;
        $partsLatest[] = 'COALESCE(v."closing",0) > 0';

        $whereLatest = 'WHERE '.implode(' AND ', $partsLatest);
        $whereFinal  = 'WHERE '.implode(' AND ', array_merge($baseParts, ['COALESCE(v."closing",0) > 0']));

        $sql = <<<SQL
            WITH latest AS (
                SELECT v."sectorId", v."productId", MAX(v."stockDate") AS latest_date
                FROM "view_chicks_stocks" v
                {$whereLatest}
                GROUP BY v."sectorId", v."productId"
            )
            SELECT
                v."chicks_stock_id" AS id_raw,
                v."sectorId", v."sectorname",
                v."productId", v."productname", v."shortname",
                v."breedId", v."breedname",
                v."stockType",
                v."batchNo",
                v."stockDate",
                v."approxQty",
                v."finalQty",
                v."closing"
            FROM "view_chicks_stocks" v
            JOIN latest l
              ON l."sectorId" = v."sectorId"
             AND l."productId" = v."productId"
             AND l."latest_date" = v."stockDate"
            {$whereFinal}
            ORDER BY v."sectorId", v."productname", v."batchNo"
        SQL;

        $rows = collect(\DB::select($sql, array_merge($bindLatest, $baseBind)));

        // aggregates + transform (same format)
        $sectorTotals = $prodTotals = $batchTotals = $breedTotals = [];
        foreach ($rows as $r) {
            $s=(string)$r->sectorId; $p=(string)$r->productId; $b=(string)($r->batchNo??''); $br=(string)($r->breedId??''); $cl=(float)($r->closing??0);
            $sectorTotals[$s]=($sectorTotals[$s]??0)+$cl;
            $prodTotals[$s.'|'.$p]=($prodTotals[$s.'|'.$p]??0)+$cl;
            $batchTotals[$s.'|'.$p.'|'.$b]=($batchTotals[$s.'|'.$p.'|'.$b]??0)+$cl;
            $breedTotals[$s.'|'.$br]=($breedTotals[$s.'|'.$br]??0)+$cl;
        }

        $data = $rows->map(function($r) use($sectorTotals,$prodTotals,$batchTotals,$breedTotals){
            $s=(string)$r->sectorId; $p=(string)$r->productId; $b=(string)($r->batchNo??''); $br=(string)($r->breedId??'');
            $final=(float)($r->finalQty??0);
            return [
                'id'                    => $r->id_raw ?? null,
                'sectorId'              => $r->sectorId,
                'sectorName'            => $r->sectorname ?? null,
                'productId'             => $r->productId,
                'productName'           => $r->productname ?? null,
                'batchNo'               => $r->batchNo,
                'approxQty'             => $r->approxQty,
                'finalQty'              => $r->finalQty,
                'closingBalance'        => (float)($r->closing ?? 0),
                'stockDate'             => $r->stockDate,
                'stockType'             => $r->stockType ?? ($final>0 ? 'finalized' : 'approx'),
                'breedId'               => $r->breedId,
                'breedName'             => $r->breedname ?? null,
                'sectorClosingBalance'  => (float)($sectorTotals[$s] ?? 0),
                'productClosingBalance' => (float)($prodTotals[$s.'|'.$p] ?? 0),
                'batchClosingBalance'   => (float)($batchTotals[$s.'|'.$p.'|'.$b] ?? 0),
                'breedClosingBalance'   => (float)($breedTotals[$s.'|'.$br] ?? 0),
            ];
        })->values();

        return response()->json([
            'message' => $isToday ? 'Running stock (fallback, zeros excluded)' : 'Running stock (as-of, zeros excluded)',
            'as_of'   => $asOf,
            'data'    => $data,
        ], 200);
    }

    public function index29(Request $request)
    {
        $sectorId        = $request->sectorId ?? null;
        $productId       = $request->productId ?? null;
        $childCategoryId = $request->childCategoryId ?? null;
        $breedId         = $request->breedId ?? null;
        $startDate = $request->query('startDate');
        $endDate   = $request->query('endDate');

        try {
            $asOf = $request->query('date')
                ? \Carbon\Carbon::parse($request->query('date'))->format('Y-m-d')
                : \Carbon\Carbon::today()->format('Y-m-d');
        } catch (\Exception $e) {
            $asOf = \Carbon\Carbon::today()->format('Y-m-d');
        }
        $isToday = $asOf === \Carbon\Carbon::today()->format('Y-m-d');

        $userId  = auth()->id();
        $canPass = $this->adminFilter($userId);

        if ($startDate && $endDate) {
            $baseParts = ['v."stockDate" BETWEEN ? AND ?'];
            $baseBind  = [$startDate, $endDate];
        } else {
            $baseParts = ['v."stockDate" <= ?'];
            $baseBind  = [$asOf];
        }

        if ($sectorId) {
            if (!$canPass) {
                $allowed = \App\Models\UserManagesSectors::where('userId',$userId)->pluck('sectorId')->all();
                if (!in_array($sectorId, $allowed)) {
                    return response()->json(['message'=>'Unauthorized access to this sector'], 403);
                }
            }
            $baseParts[] = 'v."sectorId" = ?'; $baseBind[] = (int)$sectorId;
        } elseif (!$canPass) {
            $allowed = \App\Models\UserManagesSectors::where('userId',$userId)->pluck('sectorId')->all();
            if (!$allowed) return response()->json(['message'=>'No assigned sectors.'],403);
            $baseParts[] = 'v."sectorId" IN ('.implode(',', array_fill(0,count($allowed),'?')).')';
            $baseBind    = array_merge($baseBind, array_map('intval',$allowed));
        }

        if ($productId) {
            $baseParts[] = 'v."productId" = ?'; $baseBind[] = (int)$productId;
        }
        if ($childCategoryId) {
            $pids = \App\Models\Product::where('childCategoryId',$childCategoryId)->pluck('id')->all();
            if (!$pids) return response()->json(['message'=>'Running stock fetched successfully!','data'=>[]],200);
            $baseParts[] = 'v."productId" IN ('.implode(',', array_fill(0,count($pids),'?')).')';
            $baseBind    = array_merge($baseBind, array_map('intval',$pids));
        }
        if ($breedId) {
            $baseParts[] = 'v."breedId" = ?'; $baseBind[] = (int)$breedId;
        }

        if ($isToday && !$startDate && !$endDate) {
            $existsWhere = 'WHERE v."stockDate" = ?'
                .(count($baseParts) > 1 ? ' AND '.implode(' AND ', array_slice($baseParts,1)) : '');
            $existsArgs  = array_merge([$asOf], array_slice($baseBind,1));
            $exists = !empty(\DB::select('SELECT 1 FROM "view_chicks_stocks" v '.$existsWhere.' LIMIT 1', $existsArgs));

            if ($exists) {
                $todaySql = 'SELECT
                        v."chicks_stock_id" AS id_raw,
                        v."sectorId", v."sectorname",
                        v."productId", v."productname", v."shortname",
                        v."breedId", v."breedname",
                        v."stockType",
                        v."batchNo",
                        v."stockDate",
                        v."approxQty",
                        v."finalQty",
                        v."closing"
                    FROM "view_chicks_stocks" v '.$existsWhere.'
                    ORDER BY v."sectorId", v."productname", v."batchNo"';

                $rows = collect(\DB::select($todaySql, $existsArgs));

                $sectorTotals = $prodTotals = $batchTotals = $breedTotals = [];
                foreach ($rows as $r) {
                    $s=(string)$r->sectorId; $p=(string)$r->productId; $b=(string)($r->batchNo??''); $br=(string)($r->breedId??''); $cl=(float)($r->closing??0);
                    $sectorTotals[$s]=($sectorTotals[$s]??0)+$cl;
                    $prodTotals[$s.'|'.$p]=($prodTotals[$s.'|'.$p]??0)+$cl;
                    $batchTotals[$s.'|'.$p.'|'.$b]=($batchTotals[$s.'|'.$p.'|'.$b]??0)+$cl;
                    $breedTotals[$s.'|'.$br]=($breedTotals[$s.'|'.$br]??0)+$cl;
                }

                $data = $rows->map(function($r) use($sectorTotals,$prodTotals,$batchTotals,$breedTotals){
                    $s=(string)$r->sectorId; $p=(string)$r->productId; $b=(string)($r->batchNo??''); $br=(string)($r->breedId??'');
                    $final=(float)($r->finalQty??0); $approx=(float)($r->approxQty??0);
                    return [
                        'id'                    => $r->id_raw ?? null,
                        'sectorId'              => $r->sectorId,
                        'sectorName'            => $r->sectorname ?? null,
                        'productId'             => $r->productId,
                        'productName'           => $r->productname ?? null,
                        'batchNo'               => $r->batchNo,
                        'approxQty'             => $r->approxQty,
                        'finalQty'              => $r->finalQty,
                        'closingBalance'        => (float)($r->closing ?? 0),
                        'stockDate'             => $r->stockDate,
                        'stockType'             => $r->stockType ?? ($final>0 ? 'finalized' : 'approx'),
                        'breedId'               => $r->breedId,
                        'breedName'             => $r->breedname ?? null,
                        'sectorClosingBalance'  => (float)($sectorTotals[$s] ?? 0),
                        'productClosingBalance' => (float)($prodTotals[$s.'|'.$p] ?? 0),
                        'batchClosingBalance'   => (float)($batchTotals[$s.'|'.$p.'|'.$b] ?? 0),
                        'breedClosingBalance'   => (float)($breedTotals[$s.'|'.$br] ?? 0),
                    ];
                })->values();

                return response()->json([
                    'message' => 'Running stock (today, zeros included)',
                    'as_of'   => $asOf,
                    'data'    => $data,
                ], 200);
            }
        }

        $partsLatest = $baseParts; $bindLatest = $baseBind;
        $partsLatest[] = 'COALESCE(v."closing",0) > 0';

        $whereLatest = 'WHERE '.implode(' AND ', $partsLatest);
        $whereFinal  = 'WHERE '.implode(' AND ', array_merge($baseParts, ['COALESCE(v."closing",0) > 0']));

        $sql = <<<SQL
            WITH latest AS (
                SELECT v."sectorId", v."productId", MAX(v."stockDate") AS latest_date
                FROM "view_chicks_stocks" v
                {$whereLatest}
                GROUP BY v."sectorId", v."productId"
            )
            SELECT
                v."chicks_stock_id" AS id_raw,
                v."sectorId", v."sectorname",
                v."productId", v."productname", v."shortname",
                v."breedId", v."breedname",
                v."stockType",
                v."batchNo",
                v."stockDate",
                v."approxQty",
                v."finalQty",
                v."closing"
            FROM "view_chicks_stocks" v
            JOIN latest l
              ON l."sectorId" = v."sectorId"
             AND l."productId" = v."productId"
             AND l."latest_date" = v."stockDate"
            {$whereFinal}
            ORDER BY v."sectorId", v."productname", v."batchNo"
        SQL;

        $rows = collect(\DB::select($sql, array_merge($bindLatest, $baseBind)));

        $sectorTotals = $prodTotals = $batchTotals = $breedTotals = [];
        foreach ($rows as $r) {
            $s=(string)$r->sectorId; $p=(string)$r->productId; $b=(string)($r->batchNo??''); $br=(string)($r->breedId??''); $cl=(float)($r->closing??0);
            $sectorTotals[$s]=($sectorTotals[$s]??0)+$cl;
            $prodTotals[$s.'|'.$p]=($prodTotals[$s.'|'.$p]??0)+$cl;
            $batchTotals[$s.'|'.$p.'|'.$b]=($batchTotals[$s.'|'.$p.'|'.$b]??0)+$cl;
            $breedTotals[$s.'|'.$br]=($breedTotals[$s.'|'.$br]??0)+$cl;
        }

        $data = $rows->map(function($r) use($sectorTotals,$prodTotals,$batchTotals,$breedTotals){
            $s=(string)$r->sectorId; $p=(string)$r->productId; $b=(string)($r->batchNo??''); $br=(string)($r->breedId??'');
            $final=(float)($r->finalQty??0);
            return [
                'id'                    => $r->id_raw ?? null,
                'sectorId'              => $r->sectorId,
                'sectorName'            => $r->sectorname ?? null,
                'productId'             => $r->productId,
                'productName'           => $r->productname ?? null,
                'batchNo'               => $r->batchNo,
                'approxQty'             => $r->approxQty,
                'finalQty'              => $r->finalQty,
                'closingBalance'        => (float)($r->closing ?? 0),
                'stockDate'             => $r->stockDate,
                'stockType'             => $r->stockType ?? ($final>0 ? 'finalized' : 'approx'),
                'breedId'               => $r->breedId,
                'breedName'             => $r->breedname ?? null,
                'sectorClosingBalance'  => (float)($sectorTotals[$s] ?? 0),
                'productClosingBalance' => (float)($prodTotals[$s.'|'.$p] ?? 0),
                'batchClosingBalance'   => (float)($batchTotals[$s.'|'.$p.'|'.$b] ?? 0),
                'breedClosingBalance'   => (float)($breedTotals[$s.'|'.$br] ?? 0),
            ];
        })->values();

        return response()->json([
            'message' => $isToday ? 'Running stock (fallback, zeros excluded)' : 'Running stock (as-of, zeros excluded)',
            'as_of'   => $asOf,
            'data'    => $data,
        ], 200);
    }
    public function index(Request $request)
    {
        $sectorId        = $request->sectorId ?? null;
        $productId       = $request->productId ?? null;
        $childCategoryId = $request->childCategoryId ?? null;
        $startDate       = $request->query('startDate');
        $endDate         = $request->query('endDate');

        try {
            $asOf = $request->query('date')
                ? \Carbon\Carbon::parse($request->query('date'))->format('Y-m-d')
                : \Carbon\Carbon::today()->format('Y-m-d');
        } catch (\Exception $e) {
            $asOf = \Carbon\Carbon::today()->format('Y-m-d');
        }
        $isToday = $asOf === \Carbon\Carbon::today()->format('Y-m-d');

        $userId  = auth()->id();
        $canPass = $this->adminFilter($userId);

        // ---- Base date filter
        if ($startDate && $endDate) {
            $baseParts = ['v."stockDate" BETWEEN ? AND ?'];
            $baseBind  = [$startDate, $endDate];
        } else {
            $baseParts = ['v."stockDate" <= ?'];
            $baseBind  = [$asOf];
        }

        // ---- Sector filter with permission
        if ($sectorId) {
            if (!$canPass) {
                $allowed = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->all();
                if (!in_array((int)$sectorId, array_map('intval', $allowed))) {
                    return response()->json(['message' => 'Unauthorized access to this sector'], 403);
                }
            }
            $baseParts[] = 'v."sectorId" = ?';
            $baseBind[]  = (int)$sectorId;
        } elseif (!$canPass) {
            $allowed = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->all();
            if (!$allowed) return response()->json(['message' => 'No assigned sectors.'], 403);
            $placeholders = implode(',', array_fill(0, count($allowed), '?'));
            $baseParts[]  = 'v."sectorId" IN ('.$placeholders.')';
            $baseBind     = array_merge($baseBind, array_map('intval', $allowed));
        }

        // ---- Product / Category filters
        if ($productId) {
            $baseParts[] = 'v."productId" = ?';
            $baseBind[]  = (int)$productId;
        }
        if ($childCategoryId) {
            $pids = \App\Models\Product::where('childCategoryId', $childCategoryId)->pluck('id')->all();
            if (!$pids) {
                return response()->json([
                    'message' => 'Running stock fetched successfully!',
                    'data'    => []
                ], 200);
            }
            $placeholders = implode(',', array_fill(0, count($pids), '?'));
            $baseParts[]  = 'v."productId" IN ('.$placeholders.')';
            $baseBind     = array_merge($baseBind, array_map('intval', $pids));
        }

        // -------------------------------
        // TODAY PATH: include zeros + carry-forward (previous non-zero by batch)
        // Applies only if today and no range was provided
        // -------------------------------
        if ($isToday && !$startDate && !$endDate) {
            // WHERE for today's rows (keep all, including closing=0)
            $todayWhere = 'WHERE v."stockDate" = ?'
                . (count($baseParts) > 1 ? ' AND ' . implode(' AND ', array_slice($baseParts, 1)) : '');
            $todayArgs  = array_merge([$asOf], array_slice($baseBind, 1));

            // Build CTE query: today_rows UNION ALL carry-forward latest non-zero-by-batch not present today
            $sqlToday = <<<SQL
                WITH today_rows AS (
                    SELECT
                        v."chicks_stock_id" AS id_raw,
                        v."sectorId", v."sectorname",
                        v."productId", v."productname", v."shortname",
                        v."stockType",
                        v."batchNo",
                        v."stockDate",
                        v."approxQty",
                        v."finalQty",
                        v."closing"
                    FROM "view_chicks_stocks" v
                    {$todayWhere}
                ),
                latest_nonzero_by_batch AS (
                    -- সর্বশেষ (<= :asOf) non-zero closing প্রতি (sector, product, batch)
                    WITH latest AS (
                        SELECT
                            v."sectorId",
                            v."productId",
                            v."batchNo",
                            MAX(v."stockDate") AS latest_date
                        FROM "view_chicks_stocks" v
                        WHERE v."stockDate" <= ?
                        AND COALESCE(v."closing",0) > 0
                        /* __EXTRA__ */
                        GROUP BY v."sectorId", v."productId", v."batchNo"
                    )
                    SELECT
                        vv."chicks_stock_id" AS id_raw,
                        vv."sectorId", vv."sectorname",
                        vv."productId", vv."productname", vv."shortname",
                        vv."stockType",
                        vv."batchNo",
                        vv."stockDate",
                        vv."approxQty",
                        vv."finalQty",
                        vv."closing"
                    FROM "view_chicks_stocks" vv
                    JOIN latest l
                    ON l."sectorId" = vv."sectorId"
                    AND l."productId" = vv."productId"
                    AND COALESCE(l."batchNo",'') = COALESCE(vv."batchNo",'')
                    AND l."latest_date" = vv."stockDate"
                )
                SELECT * FROM today_rows
                UNION ALL
                SELECT l.*
                FROM latest_nonzero_by_batch l
                LEFT JOIN today_rows t
                ON t."sectorId" = l."sectorId"
                AND t."productId" = l."productId"
                AND COALESCE(t."batchNo",'') = COALESCE(l."batchNo",'')
                WHERE t."sectorId" IS NULL
                ORDER BY "sectorId", "productname", "batchNo"
            SQL;

            // Inject extra filters (excluding the date predicate which is baseParts[0])
            $extra = count($baseParts) > 1
                ? ' AND ' . implode(' AND ', array_slice($baseParts, 1))
                : '';
            $sqlToday = str_replace('/* __EXTRA__ */', $extra, $sqlToday);

            // Bind: today where args + [asOf for latest CTE] + baseBind slice(1) for extra filters
            $rows = collect(\DB::select($sqlToday, array_merge($todayArgs, [$asOf], array_slice($baseBind, 1))));

            // --- Totals (sector/product/batch) ---
            $sectorTotals = $prodTotals = $batchTotals = [];
            foreach ($rows as $r) {
                $s  = (string)$r->sectorId;
                $p  = (string)$r->productId;
                $b  = (string)($r->batchNo ?? '');
                $cl = (float)($r->closing ?? 0);

                $sectorTotals[$s]               = ($sectorTotals[$s] ?? 0) + $cl;
                $prodTotals[$s.'|'.$p]         = ($prodTotals[$s.'|'.$p] ?? 0) + $cl;
                $batchTotals[$s.'|'.$p.'|'.$b] = ($batchTotals[$s.'|'.$p.'|'.$b] ?? 0) + $cl;
            }

            $data = $rows->map(function($r) use($sectorTotals,$prodTotals,$batchTotals){
                $s = (string)$r->sectorId;
                $p = (string)$r->productId;
                $b = (string)($r->batchNo ?? '');
                $final = (float)($r->finalQty ?? 0);

                return [
                    'id'                    => $r->id_raw ?? null,
                    'sectorId'              => $r->sectorId,
                    'sectorName'            => $r->sectorname ?? null,
                    'productId'             => $r->productId,
                    'productName'           => $r->productname ?? null,
                    'batchNo'               => $r->batchNo,
                    'approxQty'             => $r->approxQty,
                    'finalQty'              => $r->finalQty,
                    'closingBalance'        => (float)($r->closing ?? 0),
                    'stockDate'             => $r->stockDate,
                    'stockType'             => $r->stockType ?? ($final > 0 ? 'finalized' : 'approx'),

                    'sectorClosingBalance'  => (float)($sectorTotals[$s] ?? 0),
                    'productClosingBalance' => (float)($prodTotals[$s.'|'.$p] ?? 0),
                    'batchClosingBalance'   => (float)($batchTotals[$s.'|'.$p.'|'.$b] ?? 0),
                ];
            })->values();

            return response()->json([
                'message' => 'Running stock (today + carry-forward by batch)',
                'as_of'   => $asOf,
                'data'    => $data,
            ], 200);
        }

        // -------------------------------
        // AS-OF / RANGE PATH: latest per (sector, product, batch), non-zero only
        // -------------------------------
        $partsLatest = $baseParts;
        $bindLatest  = $baseBind;
        $partsLatest[] = 'COALESCE(v."closing",0) > 0';

        $whereLatest = 'WHERE ' . implode(' AND ', $partsLatest);
        $whereFinal  = 'WHERE ' . implode(' AND ', array_merge($baseParts, ['COALESCE(v."closing",0) > 0']));

        $sql = <<<SQL
            WITH latest AS (
                SELECT
                    v."sectorId",
                    v."productId",
                    v."batchNo",
                    MAX(v."stockDate") AS latest_date
                FROM "view_chicks_stocks" v
                {$whereLatest}
                GROUP BY v."sectorId", v."productId", v."batchNo"
            )
            SELECT
                v."chicks_stock_id" AS id_raw,
                v."sectorId", v."sectorname",
                v."productId", v."productname", v."shortname",
                v."stockType",
                v."batchNo",
                v."stockDate",
                v."approxQty",
                v."finalQty",
                v."closing"
            FROM "view_chicks_stocks" v
            JOIN latest l
            ON l."sectorId" = v."sectorId"
            AND l."productId" = v."productId"
            AND COALESCE(l."batchNo",'') = COALESCE(v."batchNo",'')
            AND l."latest_date" = v."stockDate"
            {$whereFinal}
            ORDER BY v."sectorId", v."productname", v."batchNo"
        SQL;

        $rows = collect(\DB::select($sql, array_merge($bindLatest, $baseBind)));

        // --- Totals (sector/product/batch) ---
        $sectorTotals = $prodTotals = $batchTotals = [];
        foreach ($rows as $r) {
            $s  = (string)$r->sectorId;
            $p  = (string)$r->productId;
            $b  = (string)($r->batchNo ?? '');
            $cl = (float)($r->closing ?? 0);

            $sectorTotals[$s]               = ($sectorTotals[$s] ?? 0) + $cl;
            $prodTotals[$s.'|'.$p]         = ($prodTotals[$s.'|'.$p] ?? 0) + $cl;
            $batchTotals[$s.'|'.$p.'|'.$b] = ($batchTotals[$s.'|'.$p.'|'.$b] ?? 0) + $cl;
        }

        $data = $rows->map(function($r) use($sectorTotals,$prodTotals,$batchTotals){
            $s = (string)$r->sectorId;
            $p = (string)$r->productId;
            $b = (string)($r->batchNo ?? '');
            $final = (float)($r->finalQty ?? 0);

            return [
                'id'                    => $r->id_raw ?? null,
                'sectorId'              => $r->sectorId,
                'sectorName'            => $r->sectorname ?? null,
                'productId'             => $r->productId,
                'productName'           => $r->productname ?? null,
                'batchNo'               => $r->batchNo,
                'approxQty'             => $r->approxQty,
                'finalQty'              => $r->finalQty,
                'closingBalance'        => (float)($r->closing ?? 0),
                'stockDate'             => $r->stockDate,
                'stockType'             => $r->stockType ?? ($final > 0 ? 'finalized' : 'approx'),
                'breedId'               => $r->breedId ?? null,
                'breedName'             => $r->breedname ?? null,
                'sectorClosingBalance'  => (float)($sectorTotals[$s] ?? 0),
                'productClosingBalance' => (float)($prodTotals[$s.'|'.$p] ?? 0),
                'batchClosingBalance'   => (float)($batchTotals[$s.'|'.$p.'|'.$b] ?? 0),
            ];
        })->values();

        return response()->json([
            'message' => $isToday ? 'Running stock (fallback, latest non-zero by batch)' : 'Running stock (as-of, latest non-zero by batch)',
            'as_of'   => $asOf,
            'data'    => $data,
        ], 200);
    }


    public function getChicksStock(Request $request)
    {
        $data = $this->chicksStockService->getChicksData($request);

        if ($data->isEmpty()) {
            return response()->json([
                'message' => 'No Chicks Stock data found',
                'data' => []
            ], 200);
        }

        $transformedData = ChicksStockResource::collection($data);

        return response()->json([
            'message' => 'Success',
            'data' => $transformedData
        ], 200);
    }





    public function getAvailableChicksStocks(Request $request)
    {
        $sectorId = $request->query('sectorId');

        if (!$sectorId) {
            return response()->json([
                'message' => 'sectorId is required'
            ], 400);
        }

        $ninetyDaysAgo = Carbon::now()->subDays(90)->format('Y-m-d');

        $stocks = DB::table('view_chicks_stocks')
            ->select('productId', 'productname','shortname', DB::raw('SUM(closing) as closingBalance'))
            ->where('sectorId', $sectorId)
            ->whereDate('stockDate', '>=', $ninetyDaysAgo)
            ->groupBy('productId', 'productname','shortname')
            ->havingRaw('SUM(closing) > 0')
            ->orderBy('productname', 'asc')
            ->orderBy('shortname', 'asc')
            ->get();

        return response()->json($stocks);
    }

//
    // public function getSectorWiseStock(Request $request)
    // {
    //     $sectorId = $request->query('sectorId'); // sectorId from query param

    //     if (!$sectorId) {
    //         return response()->json(['message' => 'sectorId is required'], 400);
    //     }

    //     $stocks = DB::table('view_chicks_stocks')
    //         ->where('sectorId', $sectorId)
    //         ->orderBy('stockDate', 'desc')
    //         ->get();

    //     return response()->json($stocks);
    // }


    public function getSectorWiseStock(Request $request)
    {
        $sectorId = $request->query('sectorId');
        if (!$sectorId) {
            return response()->json(['message' => 'sectorId is required'], 400);
        }

        $asOf = \Carbon\Carbon::today()->format('Y-m-d');

        $sql = <<<SQL
            WITH today_rows AS (
                SELECT
                    v."chicks_stock_id",
                    v."sectorId", v."sectorname",
                    v."productId", v."productname", v."shortname",
                    v."breedId", v."breedname",
                    v."stockType",
                    v."batchNo",
                    v."stockDate",
                    v."approxQty",
                    v."finalQty",
                    v."closing",
                    v."created_at",
                    v."updated_at"
                FROM "view_chicks_stocks" v
                WHERE v."sectorId" = ?
                AND v."stockDate" = CURRENT_DATE
            ),
            latest_nonzero_by_batch AS (
                WITH latest AS (
                    SELECT
                        v."productId",
                        v."batchNo",
                        MAX(v."stockDate") AS latest_date
                    FROM "view_chicks_stocks" v
                    WHERE v."sectorId" = ?
                    AND v."stockDate" <= CURRENT_DATE
                    AND COALESCE(v."closing", 0) > 0
                    GROUP BY v."productId", v."batchNo"
                )
                SELECT
                    vv."chicks_stock_id",
                    vv."sectorId", vv."sectorname",
                    vv."productId", vv."productname", vv."shortname",
                    vv."breedId", vv."breedname",
                    vv."stockType",
                    vv."batchNo",
                    vv."stockDate",
                    vv."approxQty",
                    vv."finalQty",
                    vv."closing",
                    vv."created_at",
                    vv."updated_at"
                FROM "view_chicks_stocks" vv
                JOIN latest l
                ON l."productId" = vv."productId"
                AND COALESCE(l."batchNo",'') = COALESCE(vv."batchNo",'')
                AND l."latest_date" = vv."stockDate"
                WHERE vv."sectorId" = ?
            )
            SELECT * FROM today_rows
            UNION ALL
            SELECT l.*
            FROM latest_nonzero_by_batch l
            LEFT JOIN today_rows t
            ON t."productId" = l."productId"
            AND COALESCE(t."batchNo",'') = COALESCE(l."batchNo",'')
            WHERE t."productId" IS NULL
            ORDER BY "productname", "batchNo", "stockDate"
        SQL;

        $rows = collect(\DB::select($sql, [(int)$sectorId, (int)$sectorId, (int)$sectorId]));

        $sectorTotals = 0.0;
        $productTotals = [];
        $batchTotals   = [];
        $breedTotals   = [];

        foreach ($rows as $r) {
            $cl = (float)($r->closing ?? 0);
            $sectorTotals += $cl;

            $p  = (string)$r->productId;
            $b  = (string)($r->batchNo ?? '');
            $br = (string)($r->breedId ?? '');

            $productTotals[$p]           = ($productTotals[$p]           ?? 0) + $cl;
            $batchTotals[$p.'|'.$b]      = ($batchTotals[$p.'|'.$b]      ?? 0) + $cl;
            $breedTotals[$br]            = ($breedTotals[$br]            ?? 0) + $cl;
        }

        $fmt = function($num) { return number_format((float)$num, 2, '.', ''); };

        $data = $rows->map(function($r) use ($sectorTotals, $productTotals, $batchTotals, $breedTotals, $fmt) {
            $p  = (string)$r->productId;
            $b  = (string)($r->batchNo ?? '');
            $br = (string)($r->breedId ?? '');

            $final = (float)($r->finalQty ?? 0);
            $stockType = $r->stockType ?? ($final > 0 ? 'finalized' : 'approx');

            return [
                "chicks_stock_id"         => $r->chicks_stock_id,
                "sectorId"                => $r->sectorId,
                "sectorname"              => $r->sectorname,
                "productId"               => $r->productId,
                "productname"             => $r->productname,
                "shortname"               => $r->shortname,
                "breedId"                 => $r->breedId,
                "breedname"               => $r->breedname,
                "stockType"               => $stockType,
                "batchNo"                 => $r->batchNo,
                "stockDate"               => $r->stockDate,
                "approxQty"               => $fmt($r->approxQty ?? 0),
                "finalQty"                => $fmt($r->finalQty ?? 0),
                "closing"                 => $fmt($r->closing ?? 0),

                "sector_closing_balance"  => $fmt($sectorTotals),
                "product_closing_balance" => $fmt($productTotals[$p] ?? 0),
                "batch_closing_balance"   => $fmt($batchTotals[$p.'|'.$b] ?? 0),
                "breed_closing_balance"   => $fmt($breedTotals[$br] ?? 0),

                "created_at"              => $r->created_at ?? null,
                "updated_at"              => $r->updated_at ?? null,
            ];
        })->values();


        return response()->json($data, 200);
    }

    public function getSectorProductBatches(Request $request)
    {
        $sectorId = $request->query('sectorId');

        if (!$sectorId) {
            return response()->json(['message' => 'sectorId is required'], 400);
        }

        // Get 1 month ago date
        $oneMonthAgo = now()->subMonth()->format('Y-m-d');

        $stocks = DB::table('view_chicks_stocks')
            ->select(
                'productId',
                // 'productname',
                'shortname',
                'batchNo',
                'approxQty',
                'finalQty',
                'closing AS closingBalance'
            )
            ->where('sectorId', $sectorId)
            ->whereDate('stockDate', '>=', $oneMonthAgo)
            ->orderBy('productId')
            ->orderByDesc('stockDate')
            ->get();

        // Group by productId and include multiple batchNos under each product
        $grouped = $stocks->groupBy('productId')->map(function ($items) {
            return [
                'productId'   => $items[0]->productId,
                // 'productname' => $items[0]->productname,
                'shortname' => $items[0]->shortname,
                'batches'     => $items->map(function ($item) {
                    return [
                        'batchNo'        => $item->batchNo,
                        'approxQty'      => $item->approxQty,
                        'finalQty'       => $item->finalQty,
                        'closingBalance' => $item->closingBalance,
                    ];
                })->values(),
            ];
        })->values();

        return response()->json($grouped);
    }

    public function store(Request $request)
    {
        //
    }


    public function show(string $id)
    {
        //
    }


    public function update(Request $request, string $id)
    {
        //
    }


    public function destroy(string $id)
    {
        //
    }
}
