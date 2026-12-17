<?php

namespace App\Http\Controllers\Api\Chicks;

use App\Http\Controllers\Controller;
use App\Http\Requests\Chicks\ChicksDailyPriceRequest;
use App\Http\Resources\Chicks\ChicksDailyPriceResource;
use App\Models\ChicksDailyPrice;
use App\Models\ChicksDailyPriceHistory;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
class ChicksDailyPriceController extends Controller
{
    public function indexold(Request $request)
{
    $oneYearAgo = now()->subYear()->format('Y-m-d');
    $today = today()->format('Y-m-d');

    // Filters
    $categoryId       = $request->categoryId;
    $subCategoryId        = $request->subCategoryId;
    $childCategoryId  = $request->childCategoryId;
    $pId   = $request->pId;
    $status         = $request->status;
    $startDate      = $request->input('startDate', $oneYearAgo);
    $endDate        = $request->input('endDate', $today);
    $limit          = $request->input('limit', 100); // Default 100

    $query = ChicksDailyPrice::query();

    // Filter by categoryId
    if ($categoryId) {
        $query->whereHas('product', function ($query) use ($categoryId) {
            $query->where('categoryId', $categoryId);
        });
    }

    // Filter by subCategoryId
    if ($subCategoryId) {
        $query->whereHas('product', function ($query) use ($subCategoryId) {
            $query->where('subCategoryId', $subCategoryId);
        });
    }

    // Filter by childCategoryId
    if ($childCategoryId) {
        $query->whereHas('product', function ($query) use ($childCategoryId) {
            $query->where('childCategoryId', $childCategoryId);
        });
    }

    // Filter by productId
    if ($pId) {
        $query->where('pId', $pId);
    }

    // Filter by date range
    if ($startDate && $endDate) {
        $query->whereBetween('date', [$startDate, $endDate]);
    }

    // Filter by status
    if ($status) {
        $query->where('status', $status);
    }

    // Fetch daily prices with eager loading of related data
    $chicks_daily_prices = $query->with(['product.category', 'product.subCategory', 'product.childCategory'])->latest()->paginate($limit);

     // Return paginated response
     return response()->json([
        'message' => 'Success!',
        'data' => ChicksDailyPriceResource::collection($chicks_daily_prices),
        'meta' => [
            'current_page' => $chicks_daily_prices->currentPage(),
            'last_page' => $chicks_daily_prices->lastPage(),
            'per_page' => $chicks_daily_prices->perPage(),
            'total' => $chicks_daily_prices->total(),
        ]
    ], 200);
    }

    public function index(Request $request)
    {
        $oneYearAgo = now()->subYear()->toDateString();
        $today = now()->toDateString();

        // Filters
        $categoryId     = $request->categoryId;
        $subCategoryId  = $request->subCategoryId;
        $childCategoryId = $request->childCategoryId;
        $pId            = $request->pId;
        $status         = $request->status;
        $startDate      = $request->input('startDate', $oneYearAgo);
        $endDate        = $request->input('endDate', $today);
        $limit          = (int) $request->input('limit', 150); // default 150

        // ⚡ Base query with eager loading to prevent N+1
        $query = ChicksDailyPrice::query()
            ->with([
                'product:id,productName,shortName,sizeOrWeight,batchNo,basePrice,categoryId,subCategoryId,childCategoryId',
                'product.category:id,name,companyId',
                'product.subCategory:id,subCategoryName',
                'product.childCategory:id,childCategoryName',
                'cZone:id,zoneName',
                'createdBy:id,name',
                'approvedBy:id,name',
                'chicksDpHistory'
            ]);

        // ✅ Apply indexed filters only when needed
        if ($categoryId) {
            $query->whereHas('product', fn($q) => $q->where('categoryId', $categoryId));
        }

        if ($subCategoryId) {
            $query->whereHas('product', fn($q) => $q->where('subCategoryId', $subCategoryId));
        }

        if ($childCategoryId) {
            $query->whereHas('product', fn($q) => $q->where('childCategoryId', $childCategoryId));
        }

        if ($pId) {
            $query->where('pId', $pId);
        }

        if ($startDate && $endDate) {
            $query->whereBetween('date', [$startDate, $endDate]);
        }

        if ($status) {
            $query->where('status', $status);
        }

        // ✅ Select only necessary columns to reduce payload size
        $query->select([
            'id',
            'date',
            'pId',
            'cZoneId',
            'pCost',
            'mrp',
            'salePrice',
            'status',
            'crBy',
            'appBy',
            'categoryId',
            'subCategoryId',
            'childCategoryId'
        ]);

        // ⚡ Order and paginate
        $chicks_daily_prices = $query->latest('date')->paginate($limit);

        // ✅ Return JSON response (unchanged)
        return response()->json([
            'message' => 'Success!',
            'data' => ChicksDailyPriceResource::collection($chicks_daily_prices),
            'meta' => [
                'current_page' => $chicks_daily_prices->currentPage(),
                'last_page' => $chicks_daily_prices->lastPage(),
                'per_page' => $chicks_daily_prices->perPage(),
                'total' => $chicks_daily_prices->total(),
            ]
        ]);
    }



    // public function store(ChicksDailyPriceRequest $request)
    // {
    //     $cd_price = new ChicksDailyPrice();
    //     $cd_price->fill($request->all());
    //     $cd_price->crBy = auth()->id();
    //     $cd_price->status = 'pending';

    //     $cd_price->save();

    //     return response()->json([
    //         'message' => 'Chicks Daily Price created successfully',
    //         'data' => new ChicksDailyPriceResource($cd_price),
    //     ], 200);
    // }

    public function store(ChicksDailyPriceRequest $request)
    {
        $results = [];

        foreach ($request->prices as $price) {
            $cd_price = new ChicksDailyPrice();
            $cd_price->date = $request->date;
            $cd_price->pId = $price['productId']; // Correct column name
            $cd_price->cZoneId = $price['zoneId']; // Correct column name
            $cd_price->pCost = $price['pCost'];
            $cd_price->mrp = $price['mrp'];
            $cd_price->salePrice = $price['salePrice'];
            $cd_price->categoryId = $price['categoryId'] ?? null;
            $cd_price->subCategoryId = $price['subCategoryId'] ?? null;
            $cd_price->childCategoryId = $price['childCategoryId'] ?? null;
            $cd_price->crBy = auth()->id();
            $cd_price->status = 'pending';

            $cd_price->save();

            $results[] = $cd_price;
        }

        return response()->json([
            'message' => 'Chicks Daily Price entries created successfully',
            'data' => $results,
        ], 200);
    }




    public function show($id)
    {
        $cd_price = ChicksDailyPrice::find($id);
        if (!$cd_price) {
          return response()->json(['message' => 'Chicks Daily Price not found'], 404);
        }
        return new ChicksDailyPriceResource($cd_price);
    }

    public function update(ChicksDailyPriceRequest $request, $id)
    {
        try {
            $cd_price = ChicksDailyPrice::find($id);

            if (!$cd_price) {
                return response()->json([
                    'message' => 'Chicks Daily Price not found.'
                ], 404);
            }

            // Get only fillable fields to check if anything changed
            // $updatedData = $request->only($cd_price->getFillable());
            $updatedData = collect($request->only($cd_price->getFillable()))
            ->except('status') // 🚫 remove 'status' if sent
            ->toArray();
            // Check if any relevant data has changed
            $hasChanged = false;
            foreach ($updatedData as $key => $value) {
                if ($cd_price->$key != $value) {
                    $hasChanged = true;
                    break;
                }
            }

            // Update ChicksDailyPrice
            $cd_price->fill($updatedData);
            $cd_price->appBy = auth()->id();
            $cd_price->save();

            // Only proceed if status is approved
            if ($cd_price->status === 'approved') {
                if ($hasChanged) {
                    // 1️⃣ Update existing ChicksDailyPriceHistory for this chicksDPriceId to status "old"
                    ChicksDailyPriceHistory::where('chicksDPriceId', $cd_price->id)
                        ->update([
                            'status' => 'old',
                            'updated_at' => now(),
                        ]);

                    // 2️⃣ Insert new record into ChicksDailyPriceHistory with status "running"
                    ChicksDailyPriceHistory::create([
                        'chicksDPriceId' => $cd_price->id,
                        'pId' => $cd_price->pId,
                        'cZoneId' => $cd_price->cZoneId,
                        'pCost' => $cd_price->pCost,
                        'mrp' => $cd_price->mrp,
                        'salePrice' => $cd_price->salePrice,
                        'date' => now()->toDateString(),
                        'changeType' => $request->changeType,
                        'status' => 'running',
                        'crBy' => auth()->id(),
                        'appBy' => auth()->id(),
                    ]);
                }
            }

            return response()->json([
                'message' => 'Chicks Daily Price updated successfully.',
                'data' => new ChicksDailyPriceResource($cd_price),
            ], 200);

        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function statusUpdate(Request $request,$id){
        $cd_price = ChicksDailyPrice::find($id);
        $cd_price->status = $request->status;
        $cd_price->appBy = auth()->id();

        $cd_price->update();


        // Create a DailyPriceHistory entry if status is 'approved'
        if ($cd_price->status === 'approved') {
            ChicksDailyPriceHistory::create(attributes: [
                'chicksDPriceId' => $cd_price->id,
                'pId' => $cd_price->pId,
                'cZoneId' => $cd_price->cZoneId,
                'pCost' => $cd_price->pCost,
                'mrp' => $cd_price->mrp,
                'salePrice' => $cd_price->salePrice,
                'date' => now()->toDateString(),
                'status' => 'running',
                'crBy' => auth()->id(),
                'appBy' => auth()->id(),
            ]);
        }

        return response()->json([
            'message' => 'Chicks Daily Price Status change successfully',
        ],200);
    }

    public function multiStatusUpdate(Request $request)
    {
        $request->validate([
            'ids'    => ['required','array','min:1'],
            'ids.*'  => ['integer'],
            'status' => ['required','string','in:pending,approved,declined'],
        ]);

        $ids = collect($request->ids)->unique()->values();

        $foundPrices = ChicksDailyPrice::whereIn('id', $ids)->get();

        $missing = $ids->diff($foundPrices->pluck('id'));

        if ($missing->isNotEmpty()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Some ids were not found.',
                'missing_ids' => $missing->values(),
            ], 422);
        }

        foreach ($foundPrices as $cd_price) {
            $cd_price->status = $request->status;
            $cd_price->appBy  = auth()->id();
            $cd_price->update();

            // ✅ History create only if approved
            if ($cd_price->status === 'approved') {
                ChicksDailyPriceHistory::create([
                    'chicksDPriceId' => $cd_price->id,
                    'pId'            => $cd_price->pId,
                    'cZoneId'        => $cd_price->cZoneId,
                    'pCost'          => $cd_price->pCost,
                    'mrp'            => $cd_price->mrp,
                    'salePrice'      => $cd_price->salePrice,
                    'date'           => now()->toDateString(),
                    'status'         => 'running',
                    'crBy'           => auth()->id(),
                    'appBy'          => auth()->id(),
                ]);
            }
        }

        return response()->json([
            'status'        => 'success',
            'message'       => 'Statuses updated successfully',
            'updated_count' => $foundPrices->count(),
            'status_set'    => $request->status,
            'ids'           => $foundPrices->pluck('id'),
        ], 200);
    }


    public function destroy($id)
    {
        $cd_price = ChicksDailyPrice::find($id);
        if (!$cd_price) {
            return response()->json(['message' => 'Chicks Daily Price not found'], 404);
        }
        $cd_price->delete();
        return response()->json([
            'message' => 'Chicks Daily Price deleted successfully',
        ],200);
    }

   //Get previous day's prices
    // public function getPricesByDate($date)
    // {
    //     try {
    //         $prices = ChicksDailyPrice::whereDate('date', $date)
    //             ->select('pId', 'cZoneId', 'pCost', 'mrp', 'salePrice')
    //             ->get();

    //         return response()->json([
    //             'status' => 'success',
    //             'data' => $prices,
    //         ]);
    //     } catch (\Exception $e) {
    //         return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to fetch data', 500);
    //     }
    // }


    public function getLatestPrices()
{
    try {
        $latestEntries = ChicksDailyPrice::select('pId', 'cZoneId', 'pCost', 'mrp', 'salePrice', 'updated_at')
            ->orderByDesc('updated_at')
            ->get()
            ->unique(fn ($item) => $item->pId . '_' . $item->cZoneId)
            ->values(); // index reset

        return response()->json([
            'status' => 'success',
            'data' => $latestEntries,
        ]);
    } catch (\Exception $e) {
        return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to fetch latest price data', 500);
    }
}

public function getDPZoneList()
{
  $dpZoneList = ChicksDailyPrice::where('status', 'approved')
    ->with('cZone:id,zoneName')
    ->select('id', 'mrp', 'salePrice','cZoneId')
    ->get();

  $dpZoneList->transform(function ($dp) {
    $dp->zoneName = $dp->cZone->zoneName ?? null;
    unset($dp->zoneId);
    return $dp;
  });

  return response()->json([
    'data' => $dpZoneList
  ], 200);
}


public function getLatestApprovedPrices()
{
    $latestSub = DB::table('chicks_daily_prices')
        ->selectRaw('"pId", MAX(id) AS max_id')
        ->where('status', 'approved')
        ->groupBy(DB::raw('"pId"'));

    $rows = DB::table('chicks_daily_prices AS cdp')
        ->joinSub($latestSub, 'latest', function ($join) {
            $join->on('cdp.id', '=', 'latest.max_id');
        })
        ->leftJoin('products AS p', function ($join) {
            $join->on('p.id', '=', DB::raw('cdp."pId"'));
        })
        ->where('cdp.status', 'approved')
        ->selectRaw(
            'cdp."id"   AS "dailyPriceId",
             cdp."date" AS "date",
             cdp."pId" AS "pId",
             cdp."salePrice" AS "salePrice",
             p."productName" AS "productName",
             p."shortName"  AS "shortName"'
        )
        ->get();

    return response()->json([
        'success' => true,
        'data' => $rows,
    ]);
}


}
