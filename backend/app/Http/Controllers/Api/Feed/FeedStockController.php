<?php

namespace App\Http\Controllers\Api\Feed;

use App\Http\Controllers\Controller;
use App\Http\Resources\Feed\FeedStockResource;
use App\Models\FeedStock;
use App\Models\Product;
use App\Services\FeedStockService;
use Illuminate\Http\Request;
use Carbon\Carbon;
use App\Traits\SectorFilter;
use Illuminate\Support\Facades\DB;
class FeedStockController extends Controller
{
    use SectorFilter;

    protected $feedStockService;

    public function __construct(FeedStockService $feedStockService)
    {
        $this->feedStockService = $feedStockService;
    }

    public function index001(Request $request)
    {
        $startDate = $request->startDate ?? null;
        $endDate = $request->endDate ?? null;
        $sectorId = $request->sectorId ?? null;
        $productId = $request->productId ?? null;
        $childCategoryId = $request->childCategoryId ?? null;

        // Base query
        $query = FeedStock::query();

        // ✅ Apply sector permission filter (custom logic)
        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        if ($sectorId) {
            // If sector is explicitly requested, validate access
            if (!$canPass) {
                $allowedSectors = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();
                if (!in_array($sectorId, $allowedSectors)) {
                    return response()->json(['message' => 'Unauthorized access to this sector'], 403);
                }
            }
            $query->where('feed_stocks.sectorId', $sectorId);
        } elseif (!$canPass) {
            // No sector requested: apply sector filter for non-admins
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();
            if (empty($sectorIds)) {
                return response()->json(['message' => 'No assigned sectors.'], 403);
            }
            $query->whereIn('feed_stocks.sectorId', $sectorIds);
        }

        // Date range
        if ($startDate && $endDate) {
            $query->whereBetween('trDate', [$startDate, $endDate]);
        }

        // Product filter
        if ($productId) {
            $query->where('feed_stocks.productId', $productId);
        }

        // Child category filter
        if ($childCategoryId) {
            $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
            $query->whereIn('feed_stocks.productId', $productIds);
        }

        // Join product and sector info
        $query->leftJoin('products', 'feed_stocks.productId', '=', 'products.id')
              ->leftJoin('sectors', 'feed_stocks.sectorId', '=', 'sectors.id')
              ->where('products.categoryId', 5) // ✅ Only Feed
              ->select(
                  'feed_stocks.*',
                  'products.productName as product_name',
                  'products.sizeOrWeight as sizeOrWeight',
                  'sectors.name as sector_name'
              )
              ->orderBy('feed_stocks.sectorId')
              ->orderByDesc('feed_stocks.trDate');

        $feed_stocks = $query->get();

        // Transform
        $transformedEggStocks = $feed_stocks->map(function ($stock) {
            $openingBalance = $this->feedStockService->getFeedOpeningBalance(
                $stock->sectorId,
                $stock->productId,
                $stock->trDate
            );
            $bagCount = ($stock->sizeOrWeight > 0) ? ($stock->closing / $stock->sizeOrWeight) : 0;

            return [
                'id' => $stock->id,
                'sectorId' => $stock->sectorId,
                'sectorName' => $stock->sector_name,
                'productId' => $stock->productId,
                'productName' => $stock->product_name,
                'sizeOrWeight' => $stock->sizeOrWeight,
                'trDate' => $stock->trDate,
                'openingBalance' => $openingBalance,
                'closingBalance' => $stock->closing,
                'bag' => round($bagCount, 2),
                'lockQty' => $stock->lockQty,
            ];
        });

        return response()->json([
            'message' => 'Success!',
            'data' => $transformedEggStocks
        ], 200);
    }


    public function index000(Request $request)
    {
        $startDate       = $request->startDate ?: null;
        $endDate         = $request->endDate ?: null;
        $sectorId        = $request->sectorId ?: null;
        $productId       = $request->productId ?: null;
        $childCategoryId = $request->childCategoryId ?: null;

        $hasSearch =
            (!empty($startDate) && !empty($endDate))
            || !empty($sectorId)
            || !empty($productId)
            || !empty($childCategoryId);

        $query = FeedStock::query()->from('feed_stocks');

        $userId  = auth()->id();
        $canPass = $this->adminFilter($userId);

        if ($sectorId) {
            if (!$canPass) {
                $allowedSectors = \App\Models\UserManagesSectors::where('userId', $userId)
                    ->pluck('sectorId')->toArray();

                if (!in_array($sectorId, $allowedSectors)) {
                    return response()->json(['message' => 'Unauthorized access to this sector'], 403);
                }
            }
            $query->where('feed_stocks.sectorId', $sectorId);
        } elseif (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)
                ->pluck('sectorId')->toArray();

            if (empty($sectorIds)) {
                return response()->json(['message' => 'No assigned sectors.'], 403);
            }

            $query->whereIn('feed_stocks.sectorId', $sectorIds);
        }


        $query->where('feed_stocks.categoryId', 5);

        if ($hasSearch) {

            if ($startDate && $endDate) {
                $query->whereBetween('feed_stocks.trDate', [$startDate, $endDate]);
            }

            if ($productId) {
                $query->where('feed_stocks.productId', $productId);
            }


            if ($childCategoryId) {
                $query->where('feed_stocks.childCategoryId', $childCategoryId);
            }


        }

        else {

            $latestSub = FeedStock::from('feed_stocks')
                ->select(
                    DB::raw('MAX("trDate") AS max_trdate'),
                    'sectorId',
                    'productId'
                )
                ->where('categoryId', 5)
                ->groupBy('sectorId', 'productId');

            $query->joinSub($latestSub, 'latest', function ($join) {
                $join->on('feed_stocks.sectorId', '=', 'latest.sectorId')
                    ->on('feed_stocks.productId', '=', 'latest.productId')

                    ->on('feed_stocks.trDate', '=', 'latest.max_trdate');
            });


            $query->where('feed_stocks.closing', '>', 0);
        }

                $query->leftJoin('products', 'feed_stocks.productId', '=', 'products.id')
                ->leftJoin('sectors', 'feed_stocks.sectorId', '=', 'sectors.id')
                ->select(
                    'feed_stocks.*',
                    'products.productName as product_name',
                    'products.sizeOrWeight as sizeOrWeight',
                    'sectors.name as sector_name'
                )
                ->orderBy('feed_stocks.sectorId')
                ->orderByDesc('feed_stocks.trDate');

        $feed_stocks = $query->get();


        // Transform
        $transformedStocks = $feed_stocks->map(function ($stock) {
            $openingBalance = $this->feedStockService->getFeedOpeningBalance(
                $stock->sectorId,
                $stock->productId,
                $stock->trDate
            );

            $bagCount = ($stock->sizeOrWeight > 0)
                ? ($stock->closing / $stock->sizeOrWeight)
                : 0;

            return [
                'id'             => $stock->id,
                'sectorId'       => $stock->sectorId,
                'sectorName'     => $stock->sector_name,
                'productId'      => $stock->productId,
                'productName'    => $stock->product_name,
                'sizeOrWeight'   => $stock->sizeOrWeight,
                'trDate'         => $stock->trDate,
                'openingBalance' => $openingBalance,
                'closingBalance' => $stock->closing,
                'bag'            => round($bagCount, 2),
                'lockQty'        => $stock->lockQty,
            ];
        });

        return response()->json([
            'message' => 'Success!',
            'data'    => $transformedStocks,
        ], 200);
    }


    public function index002(Request $request)
    {
        $startDate = $request->startDate ?? null;
        $endDate = $request->endDate ?? null;
        $sectorId = $request->sectorId ?? null;
        $productId = $request->productId ?? null;
        $childCategoryId = $request->childCategoryId ?? null;
        $limit = $request->input('limit', 200);

        // Base query
        $query = FeedStock::query();

        // ✅ Apply sector permission filter (custom logic)
        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        if ($sectorId) {
            // If sector is explicitly requested, validate access
            if (!$canPass) {
                $allowedSectors = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();
                if (!in_array($sectorId, $allowedSectors)) {
                    return response()->json(['message' => 'Unauthorized access to this sector'], 403);
                }
            }
            $query->where('feed_stocks.sectorId', $sectorId);
        } elseif (!$canPass) {
            // No sector requested: apply sector filter for non-admins
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();
            if (empty($sectorIds)) {
                return response()->json(['message' => 'No assigned sectors.'], 403);
            }
            $query->whereIn('feed_stocks.sectorId', $sectorIds);
        }

        // Date range
        if ($startDate && $endDate) {
            $query->whereBetween('trDate', [$startDate, $endDate]);
        }

        // Product filter
        if ($productId) {
            $query->where('feed_stocks.productId', $productId);
        }

        // Child category filter
        if ($childCategoryId) {
            $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
            $query->whereIn('feed_stocks.productId', $productIds);
        }

        // Join product and sector info
        $query->leftJoin('products', 'feed_stocks.productId', '=', 'products.id')
              ->leftJoin('sectors', 'feed_stocks.sectorId', '=', 'sectors.id')
              ->where('products.categoryId', 5) // ✅ Only Feed
              ->select(
                  'feed_stocks.*',
                  'products.productName as product_name',
                  'products.sizeOrWeight as sizeOrWeight',
                  'sectors.name as sector_name'
              )
              ->orderBy('feed_stocks.sectorId')
              ->orderByDesc('feed_stocks.trDate');

        // $feed_stocks = $query->get();
        $feed_stocks = $query->paginate($limit);

        // Transform
        // $transformedEggStocks = $feed_stocks->map(function ($stock) {
        //     $openingBalance = $this->feedStockService->getFeedOpeningBalance(
        //         $stock->sectorId,
        //         $stock->productId,
        //         $stock->trDate
        //     );

        $transformedEggStocks = collect($feed_stocks->items())->map(function ($stock) {
            $openingBalance = $this->feedStockService->getFeedOpeningBalance(
                $stock->sectorId,
                $stock->productId,
                $stock->trDate
            );


            $bagCount = ($stock->sizeOrWeight > 0) ? ($stock->closing / $stock->sizeOrWeight) : 0;

            return [
                'id' => $stock->id,
                'sectorId' => $stock->sectorId,
                'sectorName' => $stock->sector_name,
                'productId' => $stock->productId,
                'productName' => $stock->product_name,
                'sizeOrWeight' => $stock->sizeOrWeight,
                'trDate' => $stock->trDate,
                'openingBalance' => $openingBalance,
                'closingBalance' => $stock->closing,
                'bag' => round($bagCount, 2),
                'lockQty' => $stock->lockQty,
            ];
        });

        return response()->json([
            'message' => 'Success!',
            'data' => $transformedEggStocks,
            'meta' => [
                'current_page' => $feed_stocks->currentPage(),
                'last_page' => $feed_stocks->lastPage(),
                'per_page' => $feed_stocks->perPage(),
                'total' => $feed_stocks->total(),
            ]
        ], 200);
    }


    public function index(Request $request)
    {
        $startDate = $request->startDate ?? null;
        $endDate = $request->endDate ?? null;
        $sectorId = $request->sectorId ?? null;
        $productId = $request->productId ?? null;
        $childCategoryId = $request->childCategoryId ?? null;
        $limit = $request->input('limit', 200);

        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        // ----------------------------------------
        // Base query for both detail and summary
        // ----------------------------------------
        $baseQuery = FeedStock::query()
            ->leftJoin('products', 'feed_stocks.productId', '=', 'products.id')
            ->leftJoin('sectors', 'feed_stocks.sectorId', '=', 'sectors.id')
            ->where('products.categoryId', 5); // Only Feed

        // Sector permission filter
        if ($sectorId) {
            if (!$canPass) {
                $allowedSectors = \App\Models\UserManagesSectors::where('userId', $userId)
                    ->pluck('sectorId')
                    ->toArray();

                if (!in_array($sectorId, $allowedSectors)) {
                    return response()->json([
                        'message' => 'Unauthorized access to this sector'
                    ], 403);
                }
            }

            $baseQuery->where('feed_stocks.sectorId', $sectorId);
        } elseif (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)
                ->pluck('sectorId')
                ->toArray();

            if (empty($sectorIds)) {
                return response()->json([
                    'message' => 'No assigned sectors.'
                ], 403);
            }

            $baseQuery->whereIn('feed_stocks.sectorId', $sectorIds);
        }

        // Date range filter
        if ($startDate && $endDate) {
            $baseQuery->whereBetween('feed_stocks.trDate', [$startDate, $endDate]);
        }

        // Product filter
        if ($productId) {
            $baseQuery->where('feed_stocks.productId', $productId);
        }

        // Child category filter
        if ($childCategoryId) {
            $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
            $baseQuery->whereIn('feed_stocks.productId', $productIds);
        }

        // ----------------------------------------
        // Detail query (paginated)
        // ----------------------------------------
        $detailQuery = clone $baseQuery;

        $feed_stocks = $detailQuery
            ->select(
                'feed_stocks.*',
                'products.productName as product_name',
                'products.sizeOrWeight as sizeOrWeight',
                'sectors.name as sector_name'
            )
            ->orderBy('feed_stocks.sectorId')
            ->orderByDesc('feed_stocks.trDate')
            ->orderByDesc('feed_stocks.id')
            ->paginate($limit);

        $transformedFeedStocks = collect($feed_stocks->items())->map(function ($stock) {
            $openingBalance = $this->feedStockService->getFeedOpeningBalance(
                $stock->sectorId,
                $stock->productId,
                $stock->trDate
            );

            $bagCount = ($stock->sizeOrWeight > 0)
                ? ($stock->closing / $stock->sizeOrWeight)
                : 0;

            return [
                'id' => $stock->id,
                'sectorId' => $stock->sectorId,
                'sectorName' => $stock->sector_name,
                'productId' => $stock->productId,
                'productName' => $stock->product_name,
                'sizeOrWeight' => $stock->sizeOrWeight,
                'trDate' => $stock->trDate,
                'openingBalance' => $openingBalance,
                'closingBalance' => $stock->closing,
                'bag' => round($bagCount, 2),
                'lockQty' => $stock->lockQty,
            ];
        })->values();

        // ----------------------------------------
        // Summary query (ALL filtered data, no pagination)
        // ----------------------------------------
        $summaryQuery = clone $baseQuery;

        $summaryStocks = $summaryQuery
            ->select(
                'feed_stocks.id',
                'feed_stocks.sectorId',
                'feed_stocks.productId',
                'feed_stocks.trDate',
                'feed_stocks.closing',
                'feed_stocks.lockQty',
                'products.productName as product_name',
                'products.sizeOrWeight as sizeOrWeight',
                'sectors.name as sector_name'
            )
            ->orderBy('feed_stocks.sectorId')
            ->orderBy('feed_stocks.productId')
            ->orderByDesc('feed_stocks.trDate')
            ->orderByDesc('feed_stocks.id')
            ->get();

        $latestMap = [];

        foreach ($summaryStocks as $stock) {
            $key = $stock->sectorId . '_' . $stock->productId;

            if (!isset($latestMap[$key])) {
                $latestMap[$key] = $stock;
                continue;
            }

            $existing = $latestMap[$key];

            if (
                $stock->trDate > $existing->trDate ||
                ($stock->trDate == $existing->trDate && $stock->id > $existing->id)
            ) {
                $latestMap[$key] = $stock;
            }
        }

        $latestClosingBalances = collect($latestMap)->map(function ($stock) {
            $bagCount = ($stock->sizeOrWeight > 0)
                ? ($stock->closing / $stock->sizeOrWeight)
                : 0;

            return [
                'sector' => $stock->sector_name,
                'product' => $stock->product_name,
                'bag' => round($bagCount, 2),
                'lastClosingBalance' => $stock->closing,
            ];
        })->values();

        return response()->json([
            'message' => 'Success!',
            'data' => $transformedFeedStocks,
            'latestClosingBalances' => $latestClosingBalances,
            'meta' => [
                'current_page' => $feed_stocks->currentPage(),
                'last_page' => $feed_stocks->lastPage(),
                'per_page' => $feed_stocks->perPage(),
                'total' => $feed_stocks->total(),
            ]
        ], 200);
    }




    // public function indexWSStock(Request $request)
    // {
    //     $startDate = $request->startDate ?? null;
    //     $endDate = $request->endDate ?? null;
    //     $sectorId = $request->sectorId ?? null;
    //     $productId = $request->productId ?? null;
    //     $childCategoryId = $request->childCategoryId ?? null;

    //     // Base query
    //     $query = FeedStock::query();

    //     // ✅ Apply sector permission filter (custom logic)
    //     $userId = auth()->id();
    //     $canPass = $this->adminFilter($userId);

    //     if ($sectorId) {
    //         // If sector is explicitly requested, validate access
    //         if (!$canPass) {
    //             $allowedSectors = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();
    //             if (!in_array($sectorId, $allowedSectors)) {
    //                 return response()->json(['message' => 'Unauthorized access to this sector'], 403);
    //             }
    //         }
    //         $query->where('feed_stocks.sectorId', $sectorId);
    //     } elseif (!$canPass) {
    //         // No sector requested: apply sector filter for non-admins
    //         $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();
    //         if (empty($sectorIds)) {
    //             return response()->json(['message' => 'No assigned sectors.'], 403);
    //         }
    //         $query->whereIn('feed_stocks.sectorId', $sectorIds);
    //     }

    //     // Date range
    //     if ($startDate && $endDate) {
    //         $query->whereBetween('trDate', [$startDate, $endDate]);
    //     }

    //     // Product filter
    //     if ($productId) {
    //         $query->where('feed_stocks.productId', $productId);
    //     }

    //     // Child category filter
    //     if ($childCategoryId) {
    //         $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
    //         $query->whereIn('feed_stocks.productId', $productIds);
    //     }

    //     // Join product and sector info
    //     $query->leftJoin('products', 'feed_stocks.productId', '=', 'products.id')
    //           ->leftJoin('sectors', 'feed_stocks.sectorId', '=', 'sectors.id')
    //           ->where('products.categoryId', 7) // ✅ Only Wastage
    //           ->select(
    //               'feed_stocks.*',
    //               'products.productName as product_name',
    //               'products.sizeOrWeight as sizeOrWeight',
    //               'sectors.name as sector_name'
    //           )
    //           ->orderBy('feed_stocks.sectorId')
    //           ->orderByDesc('feed_stocks.trDate');

    //     $feed_stocks = $query->get();

    //     // Transform
    //     $transformedEggStocks = $feed_stocks->map(function ($stock) {
    //         $openingBalance = $this->feedStockService->getFeedOpeningBalance(
    //             $stock->sectorId,
    //             $stock->productId,
    //             $stock->trDate
    //         );
    //         $bagCount = ($stock->sizeOrWeight > 0) ? ($stock->closing / $stock->sizeOrWeight) : 0;

    //         return [
    //             'id' => $stock->id,
    //             'sectorId' => $stock->sectorId,
    //             'sectorName' => $stock->sector_name,
    //             'productId' => $stock->productId,
    //             'productName' => $stock->product_name,
    //             'sizeOrWeight' => $stock->sizeOrWeight,
    //             'trDate' => $stock->trDate,
    //             'openingBalance' => $openingBalance,
    //             'closingBalance' => $stock->closing,
    //             'bag' => round($bagCount, 2),
    //             'lockQty' => $stock->lockQty,
    //         ];
    //     });

    //     return response()->json([
    //         'message' => 'Success!',
    //         'data' => $transformedEggStocks
    //     ], 200);
    // }


    public function indexFZStock(Request $request)
    {
        $startDate       = $request->startDate ?: null;
        $endDate         = $request->endDate ?: null;
        $sectorId        = $request->sectorId ?: null;
        $productId       = $request->productId ?: null;
        $childCategoryId = $request->childCategoryId ?: null;

        // 🔍 আসল সার্চ হয়েছে কিনা
        $hasSearch =
            (!empty($startDate) && !empty($endDate))   // proper date range
            || !empty($sectorId)
            || !empty($productId)
            || !empty($childCategoryId);

        // Base query
        $query = FeedStock::query()->from('feed_stocks');

        // ✅ sector permission
        $userId  = auth()->id();
        $canPass = $this->adminFilter($userId);

        if ($sectorId) {
            if (!$canPass) {
                $allowedSectors = \App\Models\UserManagesSectors::where('userId', $userId)
                    ->pluck('sectorId')->toArray();

                if (!in_array($sectorId, $allowedSectors)) {
                    return response()->json(['message' => 'Unauthorized access to this sector'], 403);
                }
            }
            $query->where('feed_stocks.sectorId', $sectorId);
        } elseif (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)
                ->pluck('sectorId')->toArray();

            if (empty($sectorIds)) {
                return response()->json(['message' => 'No assigned sectors.'], 403);
            }
            $query->whereIn('feed_stocks.sectorId', $sectorIds);
        }

        // 🔸 সবসময় Fertilizer category
        $query->where('feed_stocks.categoryId', 6);

        // =========================
        // 1) SEARCH MODE
        // =========================
        if ($hasSearch) {

            if (!empty($startDate) && !empty($endDate)) {
                $query->whereBetween('feed_stocks.trDate', [$startDate, $endDate]);
            }

            if (!empty($productId)) {
                $query->where('feed_stocks.productId', $productId);
            }

            if (!empty($childCategoryId)) {
                // যদি feed_stocks টেবিলে childCategoryId থাকে
                $query->where('feed_stocks.childCategoryId', $childCategoryId);

                // পুরানো স্টাইল রাখতে চাইলে নিচের দুটো লাইন ব্যবহার করতে পারো:
                // $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
                // $query->whereIn('feed_stocks.productId', $productIds);
            }

            // search mode এ closing = 0 হলেও আসতে পারবে ( চাইলে এখানে আলাদা ফিল্টার দিতে পারো )

        }
        // =========================
        // 2) DEFAULT MODE
        // =========================
        else {

            // প্রতি sector+product এর সর্বশেষ trDate বের করা
            $latestSub = FeedStock::from('feed_stocks')
                ->select(
                    DB::raw('MAX("trDate") AS max_trdate'),
                    'sectorId',
                    'productId'
                )
                ->where('categoryId', 6)
                ->groupBy('sectorId', 'productId');

            $query->joinSub($latestSub, 'latest', function ($join) {
                $join->on('feed_stocks.sectorId', '=', 'latest.sectorId')
                    ->on('feed_stocks.productId', '=', 'latest.productId')
                    ->on('feed_stocks.trDate', '=', 'latest.max_trdate');
            });

            // ডিফল্টে শুধু যেখানে closing > 0
            $query->where('feed_stocks.closing', '>', 0);
        }

        // product + sector তথ্য
        $query->leftJoin('products', 'feed_stocks.productId', '=', 'products.id')
            ->leftJoin('sectors', 'feed_stocks.sectorId', '=', 'sectors.id')
            ->select(
                'feed_stocks.*',
                'products.productName as product_name',
                'products.sizeOrWeight as sizeOrWeight',
                'sectors.name as sector_name'
            )
            ->orderBy('feed_stocks.sectorId')
            ->orderByDesc('feed_stocks.trDate');

        $feed_stocks = $query->get();

        // Transform
        $transformedStocks = $feed_stocks->map(function ($stock) {
            $openingBalance = $this->feedStockService->getFeedOpeningBalance(
                $stock->sectorId,
                $stock->productId,
                $stock->trDate
            );

            $bagCount = ($stock->sizeOrWeight > 0)
                ? ($stock->closing / $stock->sizeOrWeight)
                : 0;

            return [
                'id'             => $stock->id,
                'sectorId'       => $stock->sectorId,
                'sectorName'     => $stock->sector_name,
                'productId'      => $stock->productId,
                'productName'    => $stock->product_name,
                'sizeOrWeight'   => $stock->sizeOrWeight,
                'trDate'         => $stock->trDate,
                'openingBalance' => $openingBalance,
                'closingBalance' => $stock->closing,
                'bag'            => round($bagCount, 2),
                'lockQty'        => $stock->lockQty,
            ];
        });

        return response()->json([
            'message' => 'Success!',
            'data'    => $transformedStocks,
        ], 200);
    }


    public function getFeedStock(Request $request)
    {
        $data = $this->feedStockService->getFeedData($request);

        if ($data->isEmpty()) {
            return response()->json([
                'message' => 'No Feed Stock data found',
                'data' => []
            ], 200);
        }

        $transformedData = FeedStockResource::collection($data);

        return response()->json([
            'message' => 'Success',
            'data' => $transformedData
        ], 200);
    }

    public function getFeedProductStocksByChildCategory(Request $request)
    {
            // Validate the request parameters
            $request->validate([
                'sectorId' => 'required|integer',
                'childCategoryId' => 'required|integer',
            ]);

            $sectorId = $request->sectorId;
            $childCategoryId = $request->childCategoryId;

            // Call the service to get the data
            $stockData = $this->feedStockService->getFeedLatestProductStocksByChildCategory($sectorId, $childCategoryId);

            return response()->json([
                'status' => 'success',
                'data' => $stockData
            ], 200);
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