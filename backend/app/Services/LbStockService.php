<?php

namespace App\Services;

use App\Models\LbStock;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Product;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;

class LbStockService
{
    /**
     * Get egg stock data based on search parameters.
     */
    public function getFeedData0000(Request $request)
    {
        // Generate a unique cache key based on request parameters
        $cacheKey = 'feed_stock_data_' . md5(serialize($request->all()));
        $cacheDuration = now()->addMinutes(10); // Cache for 10 minutes

        return Cache::remember($cacheKey, $cacheDuration, function () use ($request) {

            // Fetch a single record to check `sizeOrWeight` //debugging
            // $data = LbStock::select('lb_stocks.id', 'lb_stocks.productId')
            // ->with('product:id,productName,sizeOrWeight')
            // ->get();

            // dd($data->toArray());

            // Initialize the query builder
            $query = LbStock::select('lb_stocks.id', 'lb_stocks.sectorId', 'lb_stocks.productId', 'lb_stocks.trDate', 'lb_stocks.closing', 'products.sizeOrWeight')
                ->join('products', 'lb_stocks.productId', '=', 'products.id') // Join with products to access categoryId
                ->leftJoin('categories', 'products.categoryId', '=', 'categories.id') // Left join with categories
                ->with(['product:id,productName,sizeOrWeight,categoryId', 'sector:id,name']); // Eager load related data

            // Apply filters based on request parameters
            if ($request->has('sectorId') && $request->sectorId != null) {
                $query->where('lb_stocks.sectorId', $request->sectorId);
            }

            if ($request->has('productId') && $request->productId != null) {
                $query->where('lb_stocks.productId', $request->productId);
            }

            if ($request->has('closing') && $request->closing != null) {
                $query->where('lb_stocks.closing', $request->closing);
            }

            if ($request->has('categoryId') && $request->categoryId != null) {
                $query->where('products.categoryId', $request->categoryId); // Filter by category ID
            }

            // Check if trDate filter is provided
            if ($request->has('trDate') && $request->trDate != null) {
                // Filter by specific transaction date
                $query->whereDate('lb_stocks.trDate', $request->trDate);
            } else {
                // If no trDate filter is provided, get the latest date available
                $latestDate = LbStock::max('trDate');
                $query->whereDate('lb_stocks.trDate', $latestDate);
            }

            // Order by date in descending order to get recent data first
            $query->orderBy('lb_stocks.trDate', 'desc');

            // Apply pagination for efficient handling of large datasets
            $perPage = $request->get('per_page', 100); // Default to 100 items per page
            //return $query->paginate($perPage);

            $data = $query->paginate($perPage);
            // **Transform to Add Bag Calculation**
            $data->getCollection()->transform(function ($item) {
                $sizeOrWeight = (float) $item->product->sizeOrWeight;
                $closing = (float) $item->closing;
                $item->bag = $sizeOrWeight > 0 ? $closing / $sizeOrWeight : 0; // Prevent division by zero
                return $item;
            });

            return $data;
        });
    }

    public function getFeedData(Request $request)
    {
        // Generate a unique cache key based on request parameters
        $cacheKey = 'feed_stock_data_' . md5(serialize($request->all()));
        $cacheDuration = now()->addMinutes(10); // Cache for 10 minutes

        return Cache::remember($cacheKey, $cacheDuration, function () use ($request) {

            // Fetch a single record to check `sizeOrWeight` //debugging
            // $data = LbStock::select('lb_stocks.id', 'lb_stocks.productId')
            // ->with('product:id,productName,sizeOrWeight')
            // ->get();

            // dd($data->toArray());

            // Initialize the query builder
            $query = LbStock::select(
                'lb_stocks.id',
                'lb_stocks.sectorId',
                'lb_stocks.productId',
                'lb_stocks.trDate',
                'lb_stocks.closing',

                // NEW PCS
                'lb_stocks.pcsClosingBalance',
                'lb_stocks.lockPcsQty',

                'products.sizeOrWeight'
            )
                ->join(
                    'products',
                    'lb_stocks.productId',
                    '=',
                    'products.id'
                ) // Join with products to access categoryId

                ->leftJoin(
                    'categories',
                    'products.categoryId',
                    '=',
                    'categories.id'
                ) // Left join with categories

                ->with([
                    'product:id,productName,sizeOrWeight,categoryId',
                    'sector:id,name'
                ]); // Eager load related data

            // Apply filters based on request parameters
            if (
                $request->has('sectorId') &&
                $request->sectorId != null
            ) {
                $query->where(
                    'lb_stocks.sectorId',
                    $request->sectorId
                );
            }

            if (
                $request->has('productId') &&
                $request->productId != null
            ) {
                $query->where(
                    'lb_stocks.productId',
                    $request->productId
                );
            }

            if (
                $request->has('closing') &&
                $request->closing != null
            ) {
                $query->where(
                    'lb_stocks.closing',
                    $request->closing
                );
            }

            if (
                $request->has('categoryId') &&
                $request->categoryId != null
            ) {
                $query->where(
                    'products.categoryId',
                    $request->categoryId
                ); // Filter by category ID
            }

            // Check if trDate filter is provided
            if (
                $request->has('trDate') &&
                $request->trDate != null
            ) {
                // Filter by specific transaction date
                $query->whereDate(
                    'lb_stocks.trDate',
                    $request->trDate
                );
            } else {
                // If no trDate filter is provided, get the latest date available
                $latestDate = LbStock::max('trDate');

                $query->whereDate(
                    'lb_stocks.trDate',
                    $latestDate
                );
            }

            // Order by date in descending order to get recent data first
            $query->orderBy('lb_stocks.trDate', 'desc');

            // Apply pagination for efficient handling of large datasets
            $perPage = $request->get(
                'per_page',
                100
            ); // Default to 100 items per page

            //return $query->paginate($perPage);

            $data = $query->paginate($perPage);

            // **Transform to Add Bag Calculation**
            $data->getCollection()->transform(function ($item) {

                $sizeOrWeight =
                    (float) $item->product->sizeOrWeight;

                $closing =
                    (float) $item->closing;

                $item->bag =
                    $sizeOrWeight > 0
                    ? $closing / $sizeOrWeight
                    : 0; // Prevent division by zero

                // NEW PCS
                $item->pcsClosingBalance =
                    (float) ($item->pcsClosingBalance ?? 0);

                $item->lockPcsQty =
                    (float) ($item->lockPcsQty ?? 0);

                return $item;
            });

            return $data;
        });
    }

    public function FeedstoreOrUpdateStockMINUS0000($sectorId, $productId, $qty, $trDate)
    {
        return DB::transaction(function () use ($sectorId, $productId, $qty, $trDate) {
            // Step 1: Get the most recent closing balance before the current transaction date
            $previousDayStock = LbStock::where('sectorId', $sectorId)
                ->where('productId', $productId)
                ->where('trDate', '<', $trDate)
                ->orderBy('trDate', 'desc')
                ->first();

            // If no previous entry exists, start with a balance of 0
            $previousClosingBalance = $previousDayStock ? $previousDayStock->closing : 0;

            // Step 2: Check if an entry exists for the current day
            $existingStock = LbStock::where('sectorId', $sectorId)
                ->where('productId', $productId)
                ->whereDate('trDate', $trDate)
                ->first();

            if ($existingStock) {
                // If stock exists for the same day, update the closing balance by adding qty
                $existingStock->update([
                    'closing' => $existingStock->closing - $qty
                ]);
            } else {
                // If no stock exists for the current day, create a new entry with the new closing balance
                $newClosingBalance = $previousClosingBalance - $qty;

                $existingStock = LbStock::create([
                    'sectorId' => $sectorId,
                    'productId' => $productId,
                    'closing' => $newClosingBalance,
                    'trDate' => $trDate,
                ]);
            }

            return $existingStock;
        });
    }

    public function FeedstoreOrUpdateStockMINUS(
        $sectorId,
        $productId,
        $qty,
        $trDate,
        $pcsQty = null
    ) {
        return DB::transaction(function () use (
            $sectorId,
            $productId,
            $qty,
            $trDate,
            $pcsQty
        ) {

            // NEW PCS
            $pcsQty = $pcsQty ?? 0;

            // Step 1: Get the most recent closing balance before the current transaction date
            $previousDayStock = LbStock::where(
                'sectorId',
                $sectorId
            )
                ->where(
                    'productId',
                    $productId
                )
                ->where(
                    'trDate',
                    '<',
                    $trDate
                )
                ->orderBy(
                    'trDate',
                    'desc'
                )
                ->first();

            // If no previous entry exists, start with a balance of 0
            $previousClosingBalance =
                $previousDayStock
                ? $previousDayStock->closing
                : 0;

            // NEW PCS
            $previousPcsClosingBalance =
                $previousDayStock
                ? ($previousDayStock->pcsClosingBalance ?? 0)
                : 0;

            // Step 2: Check if an entry exists for the current day
            $existingStock = LbStock::where(
                'sectorId',
                $sectorId
            )
                ->where(
                    'productId',
                    $productId
                )
                ->whereDate(
                    'trDate',
                    $trDate
                )
                ->first();

            if ($existingStock) {

                // If stock exists for the same day,
                // update the closing balance by subtracting qty
                $existingStock->update([
                    'closing' =>
                    $existingStock->closing - $qty,

                    // NEW PCS
                    'pcsClosingBalance' => ($existingStock->pcsClosingBalance ?? 0)
                        - $pcsQty
                ]);
            } else {

                // If no stock exists for the current day,
                // create a new entry with the new closing balance
                $newClosingBalance =
                    $previousClosingBalance - $qty;

                // NEW PCS
                $newPcsClosingBalance =
                    $previousPcsClosingBalance - $pcsQty;

                $existingStock = LbStock::create([
                    'sectorId' => $sectorId,
                    'productId' => $productId,

                    'closing' => $newClosingBalance,

                    // NEW PCS
                    'pcsClosingBalance' =>
                    $newPcsClosingBalance,

                    'trDate' => $trDate,
                ]);
            }

            return $existingStock;
        });
    }

    public function FeedstoreOrUpdateStock00000(
        $sectorId,
        $productId,
        $qty,
        $trDate,
        $categoryId = null,
        $subCategoryId = null,
        $childCategoryId = null
    ) {
        return DB::transaction(function () use (
            $sectorId,
            $productId,
            $qty,
            $trDate,
            $categoryId,
            $subCategoryId,
            $childCategoryId
        ) {
            // Step 1: Get the most recent closing balance before the current transaction date
            $previousDayStock = LbStock::where('sectorId', $sectorId)
                ->where('productId', $productId)
                ->where('trDate', '<', $trDate)
                ->orderBy('trDate', 'desc')
                ->first();

            // If no previous entry exists, start with a balance of 0
            $previousClosingBalance = $previousDayStock ? $previousDayStock->closing : 0;

            // Step 2: Check if an entry exists for the current day
            $existingStock = LbStock::where('sectorId', $sectorId)
                ->where('productId', $productId)
                ->whereDate('trDate', $trDate)
                ->first();

            if ($existingStock) {
                // If stock exists for the same day, update the closing balance by adding qty
                $existingStock->update([
                    'closing' => $existingStock->closing + $qty,
                    'categoryId'      => $categoryId      ?? $existingStock->categoryId,
                    'subCategoryId'   => $subCategoryId   ?? $existingStock->subCategoryId,
                    'childCategoryId' => $childCategoryId ?? $existingStock->childCategoryId,
                ]);
            } else {
                // If no stock exists for the current day, create a new entry with the new closing balance
                $newClosingBalance = $previousClosingBalance + $qty;

                $existingStock = LbStock::create([
                    'sectorId' => $sectorId,
                    'productId' => $productId,
                    'closing' => $newClosingBalance,
                    'trDate' => $trDate,
                    'categoryId'      => $categoryId,
                    'subCategoryId'   => $subCategoryId,
                    'childCategoryId' => $childCategoryId,
                ]);
            }

            return $existingStock;
        });
    }

    public function FeedstoreOrUpdateStock(
        $sectorId,
        $productId,
        $qty,
        $pcsQty,
        $trDate,
        $categoryId = null,
        $subCategoryId = null,
        $childCategoryId = null
    ) {
        return DB::transaction(function () use (
            $sectorId,
            $productId,
            $qty,
            $pcsQty,
            $trDate,
            $categoryId,
            $subCategoryId,
            $childCategoryId
        ) {

            // pcsQty null হলে 0
            $pcsQty = $pcsQty ?? 0;

            // Step 1: Get the most recent closing balance before the current transaction date
            $previousDayStock = LbStock::where('sectorId', $sectorId)
                ->where('productId', $productId)
                ->where('trDate', '<', $trDate)
                ->orderBy('trDate', 'desc')
                ->first();

            // If no previous entry exists, start with a balance of 0
            $previousClosingBalance = $previousDayStock
                ? $previousDayStock->closing
                : 0;

            // NEW: Previous PCS closing balance
            $previousPcsClosingBalance = $previousDayStock
                ? ($previousDayStock->pcsClosingBalance ?? 0)
                : 0;

            // Step 2: Check if an entry exists for the current day
            $existingStock = LbStock::where('sectorId', $sectorId)
                ->where('productId', $productId)
                ->whereDate('trDate', $trDate)
                ->first();

            if ($existingStock) {

                // If stock exists for the same day,
                // update the closing balance by adding qty
                $existingStock->update([
                    'closing' => ($existingStock->closing ?? 0) + $qty,

                    'pcsClosingBalance' => ($existingStock->pcsClosingBalance ?? 0) + $pcsQty,

                    'categoryId' =>
                    $categoryId ?? $existingStock->categoryId,

                    'subCategoryId' =>
                    $subCategoryId ?? $existingStock->subCategoryId,

                    'childCategoryId' =>
                    $childCategoryId ?? $existingStock->childCategoryId,
                ]);
            } else {

                // If no stock exists for the current day,
                // create a new entry with the new closing balance

                $newClosingBalance =
                    $previousClosingBalance + $qty;

                // NEW: PCS closing balance
                $newPcsClosingBalance =
                    $previousPcsClosingBalance + $pcsQty;

                $existingStock = LbStock::create([
                    'sectorId' => $sectorId,
                    'productId' => $productId,

                    'closing' => $newClosingBalance,

                    'pcsClosingBalance' =>
                    $newPcsClosingBalance,

                    'trDate' => $trDate,

                    'categoryId' => $categoryId,
                    'subCategoryId' => $subCategoryId,
                    'childCategoryId' => $childCategoryId,
                ]);
            }

            return $existingStock;
        });
    }

    public function FeedstoreOrUpdateStockdeDuction0000(
        $sectorId,
        $productId,
        $qty,
        $trDate,
        $categoryId,
        $subCategoryId,
        $childCategoryId
    ) {
        return DB::transaction(function () use ($sectorId, $productId, $qty, $trDate) {
            // Step 1: Get the most recent closing balance before the current transaction date
            $previousDayStock = LbStock::where('sectorId', $sectorId)
                ->where('productId', $productId)
                ->where('trDate', '<', $trDate)
                ->orderBy('trDate', 'desc')
                ->first();

            // If no previous entry exists, start with a balance of 0
            $previousClosingBalance = $previousDayStock ? $previousDayStock->closing : 0;

            // Step 2: Check if an entry exists for the current day
            $existingStock = LbStock::where('sectorId', $sectorId)
                ->where('productId', $productId)
                ->whereDate('trDate', $trDate)
                ->first();

            if ($existingStock) {
                // If stock exists for the same day, update the closing balance by adding qty
                $existingStock->update([
                    'closing' => $existingStock->closing - $qty
                ]);
            } else {
                // If no stock exists for the current day, create a new entry with the new closing balance
                $newClosingBalance = $previousClosingBalance - $qty;

                $existingStock = LbStock::create([
                    'sectorId' => $sectorId,
                    'productId' => $productId,
                    'closing' => $newClosingBalance,
                    'trDate' => $trDate,
                ]);
            }

            return $existingStock;
        });
    }
    public function FeedstoreOrUpdateStockdeDuction0001(
        $sectorId,
        $productId,
        $qty,
        $trDate,
        $categoryId = null,
        $subCategoryId = null,
        $childCategoryId = null
    ) {
        return DB::transaction(function () use (
            $sectorId,
            $productId,
            $qty,
            $trDate,
            $categoryId,
            $subCategoryId,
            $childCategoryId
        ) {
            // Step 1: Get the most recent closing balance before the current transaction date
            $previousDayStock = LbStock::where('sectorId', $sectorId)
                ->where('productId', $productId)
                ->where('trDate', '<', $trDate)
                ->orderBy('trDate', 'desc')
                ->first();

            $previousClosingBalance = $previousDayStock ? $previousDayStock->closing : 0;

            // Step 2: Check if an entry exists for the current day
            $existingStock = LbStock::where('sectorId', $sectorId)
                ->where('productId', $productId)
                ->whereDate('trDate', $trDate)
                ->first();

            if ($existingStock) {
                // Update closing + keep / set category fields
                $existingStock->update([
                    'closing'         => $existingStock->closing - $qty,
                    'categoryId'      => $categoryId      ?? $existingStock->categoryId,
                    'subCategoryId'   => $subCategoryId   ?? $existingStock->subCategoryId,
                    'childCategoryId' => $childCategoryId ?? $existingStock->childCategoryId,
                ]);
            } else {
                // New row for this date
                $newClosingBalance = $previousClosingBalance - $qty;

                $existingStock = LbStock::create([
                    'sectorId'        => $sectorId,
                    'productId'       => $productId,
                    'closing'         => $newClosingBalance,
                    'trDate'          => $trDate,
                    'categoryId'      => $categoryId,
                    'subCategoryId'   => $subCategoryId,
                    'childCategoryId' => $childCategoryId,
                ]);
            }

            return $existingStock;
        });
    }

    public function FeedstoreOrUpdateStockdeDuction(
        $sectorId,
        $productId,
        $qty,
        $trDate,
        $categoryId = null,
        $subCategoryId = null,
        $childCategoryId = null,
        $pcsQty = null
    ) {
        return DB::transaction(function () use (
            $sectorId,
            $productId,
            $qty,
            $trDate,
            $categoryId,
            $subCategoryId,
            $childCategoryId,
            $pcsQty
        ) {
            // PCS null হলে 0
            $pcsQty = $pcsQty ?? 0;

            // Step 1: Get the most recent closing balance before the current transaction date
            $previousDayStock = LbStock::where('sectorId', $sectorId)
                ->where('productId', $productId)
                ->where('trDate', '<', $trDate)
                ->orderBy('trDate', 'desc')
                ->first();

            $previousClosingBalance = $previousDayStock
                ? $previousDayStock->closing
                : 0;

            // NEW: Previous PCS closing balance
            $previousPcsClosingBalance = $previousDayStock
                ? ($previousDayStock->pcsClosingBalance ?? 0)
                : 0;

            // Step 2: Check if an entry exists for the current day
            $existingStock = LbStock::where('sectorId', $sectorId)
                ->where('productId', $productId)
                ->whereDate('trDate', $trDate)
                ->first();

            if ($existingStock) {
                // Update closing + keep / set category fields
                $existingStock->update([
                    'closing' =>
                    $existingStock->closing - $qty,

                    // NEW PCS
                    'pcsClosingBalance' => ($existingStock->pcsClosingBalance ?? 0) - $pcsQty,

                    'categoryId' =>
                    $categoryId ?? $existingStock->categoryId,

                    'subCategoryId' =>
                    $subCategoryId ?? $existingStock->subCategoryId,

                    'childCategoryId' =>
                    $childCategoryId ?? $existingStock->childCategoryId,
                ]);
            } else {
                // New row for this date
                $newClosingBalance =
                    $previousClosingBalance - $qty;

                // NEW PCS
                $newPcsClosingBalance =
                    $previousPcsClosingBalance - $pcsQty;

                $existingStock = LbStock::create([
                    'sectorId' => $sectorId,
                    'productId' => $productId,

                    'closing' => $newClosingBalance,

                    // NEW PCS
                    'pcsClosingBalance' =>
                    $newPcsClosingBalance,

                    'trDate' => $trDate,

                    'categoryId' => $categoryId,
                    'subCategoryId' => $subCategoryId,
                    'childCategoryId' => $childCategoryId,
                ]);
            }

            return $existingStock;
        });
    }
    // public function getLbLatestProductStocksByChildCategory(int $sectorId, int $childCategoryId)
    // {
    //     // Cache key for this query
    //     $cacheKey = "latest_stock_sector_{$sectorId}_childCategory_{$childCategoryId}";
    //     $cacheDuration = now()->addMinutes(5); // Cache for 10 minutes

    //     return Cache::remember($cacheKey, $cacheDuration, function () use ($sectorId, $childCategoryId) {
    //         // Step 1: Optimize using subquery to get the latest closing for each product
    //         return DB::table('lb_stocks as es')
    //             ->join('products as p', 'es.productId', '=', 'p.id')
    //             ->join('child_categories as cc', 'p.childCategoryId', '=', 'cc.id')
    //             ->leftJoin('lb_production_ledgers as el', function ($join) use ($sectorId) {
    //                 // Join to get the latest lockQty from lb_production_ledgers for each product in the sector
    //                 $join->on('el.productId', '=', 'p.id')
    //                      ->on('el.sectorId', '=', DB::raw($sectorId))
    //                      ->whereIn('el.id', function ($query) use ($sectorId) {
    //                          $query->select(DB::raw('MAX(id)'))
    //                                ->from('lb_production_ledgers')
    //                                ->where('sectorId', $sectorId)
    //                                ->groupBy('productId');
    //                      });
    //             })
    //             ->select(
    //                 'cc.id as childCategoryId',
    //                 'cc.childCategoryName as childCategoryName', // Adjust if renamed to 'name'
    //                 'p.id as productId',
    //                 'p.productName',
    //                 'p.sizeOrWeight',
    //                 'p.shortName',
    //                 'p.batchNo',
    //                 'es.closing as closingBalance',
    //                 'es.trDate as latestDate',
    //                 DB::raw('COALESCE(CAST(el."lockQty" AS NUMERIC), 0) as lockQuantity') // Use double quotes around lockQty
    //             )
    //             ->where('es.sectorId', $sectorId)
    //             ->where('p.childCategoryId', $childCategoryId)
    //             ->whereIn('es.id', function ($query) use ($sectorId) {
    //                 // Subquery to get the latest record ID for each product in lb_stocks
    //                 $query->select(DB::raw('MAX(id)'))
    //                     ->from('lb_stocks')
    //                     ->where('sectorId', $sectorId)
    //                     ->groupBy('productId');
    //             })
    //             ->orderBy('cc.id')
    //             ->orderBy('p.id')
    //             ->get();
    //     });
    // }


    public function getLbLatestProductStocksBySubCategory0000(int $sectorId, int $subCategoryId)
    {
        $cacheKey = "latest_stock_sector_{$sectorId}_subCategory_{$subCategoryId}";
        $cacheDuration = now()->addMinutes(5);

        return Cache::remember($cacheKey, $cacheDuration, function () use ($sectorId, $subCategoryId) {
            return DB::table('lb_stocks as es')
                ->join('products as p', 'es.productId', '=', 'p.id')
                ->leftJoin('lb_production_ledgers as el', function ($join) use ($sectorId) {
                    $join->on('el.productId', '=', 'p.id')
                        ->on('el.sectorId', '=', DB::raw($sectorId))
                        ->whereIn('el.id', function ($query) use ($sectorId) {
                            $query->select(DB::raw('MAX(id)'))
                                ->from('lb_production_ledgers')
                                ->where('sectorId', $sectorId)
                                ->groupBy('productId');
                        });
                })
                ->select(
                    'p.subCategoryId as subCategoryId',
                    'p.childCategoryId as childCategoryId',
                    'p.id as productId',
                    'p.productName',
                    'p.sizeOrWeight',
                    'p.shortName',
                    'p.batchNo',
                    'es.closing as closingBalance',
                    'es.trDate as latestDate',
                    DB::raw('COALESCE(CAST(el."lockQty" AS NUMERIC), 0) as lockquantity')
                )
                ->where('es.sectorId', $sectorId)
                ->where('p.subCategoryId', $subCategoryId)
                ->whereIn('es.id', function ($query) use ($sectorId) {
                    $query->select(DB::raw('MAX(id)'))
                        ->from('lb_stocks')
                        ->where('sectorId', $sectorId)
                        ->groupBy('productId');
                })
                ->orderBy('p.subCategoryId')
                ->orderBy('p.id')
                ->get();
        });
    }

    public function getLbLatestProductStocksBySubCategory(
        int $sectorId,
        int $subCategoryId
    ) {
        $cacheKey =
            "latest_stock_sector_{$sectorId}_subCategory_{$subCategoryId}";

        $cacheDuration = now()->addMinutes(5);

        return Cache::remember(
            $cacheKey,
            $cacheDuration,
            function () use ($sectorId, $subCategoryId) {

                return DB::table('lb_stocks as es')
                    ->join(
                        'products as p',
                        'es.productId',
                        '=',
                        'p.id'
                    )

                    ->leftJoin(
                        'lb_production_ledgers as el',
                        function ($join) use ($sectorId) {

                            $join->on(
                                'el.productId',
                                '=',
                                'p.id'
                            )
                                ->on(
                                    'el.sectorId',
                                    '=',
                                    DB::raw($sectorId)
                                )
                                ->whereIn(
                                    'el.id',
                                    function ($query) use ($sectorId) {

                                        $query->select(
                                            DB::raw('MAX(id)')
                                        )
                                            ->from(
                                                'lb_production_ledgers'
                                            )
                                            ->where(
                                                'sectorId',
                                                $sectorId
                                            )
                                            ->groupBy('productId');
                                    }
                                );
                        }
                    )

                    ->select(
                        'p.subCategoryId as subCategoryId',
                        'p.childCategoryId as childCategoryId',
                        'p.id as productId',
                        'p.productName',
                        'p.sizeOrWeight',
                        'p.shortName',
                        'p.batchNo',

                        'es.closing as closingBalance',

                        // NEW PCS
                        'es.pcsClosingBalance as pcsClosingBalance',

                        'es.trDate as latestDate',

                        DB::raw(
                            'COALESCE(CAST(el."lockQty" AS NUMERIC), 0) as lockquantity'
                        ),

                        // NEW PCS LOCK
                        DB::raw(
                            'COALESCE(CAST(el."lockPcsQty" AS NUMERIC), 0) as lockPcsQuantity'
                        )
                    )

                    ->where(
                        'es.sectorId',
                        $sectorId
                    )

                    ->where(
                        'p.subCategoryId',
                        $subCategoryId
                    )

                    ->whereIn(
                        'es.id',
                        function ($query) use ($sectorId) {

                            $query->select(
                                DB::raw('MAX(id)')
                            )
                                ->from('lb_stocks')
                                ->where(
                                    'sectorId',
                                    $sectorId
                                )
                                ->groupBy('productId');
                        }
                    )

                    ->orderBy('p.subCategoryId')
                    ->orderBy('p.id')
                    ->get();
            }
        );
    }

    public function getFeedLatestProductStocksByCategory0000(int $sectorId, int $categoryId)
    {

        $cacheKey = "latest_stock_sector_{$sectorId}_category_{$categoryId}";
        $cacheDuration = now()->addMinutes(5);

        return Cache::remember($cacheKey, $cacheDuration, function () use ($sectorId, $categoryId) {
            return DB::table('lb_stocks as es')
                ->join('products as p', 'es.productId', '=', 'p.id')
                ->join('categories as c', 'p.categoryId', '=', 'c.id')
                ->leftJoin('lb_production_ledgers as el', function ($join) use ($sectorId) {
                    $join->on('el.productId', '=', 'p.id')
                        ->on('el.sectorId', '=', DB::raw($sectorId))
                        ->whereIn('el.id', function ($query) use ($sectorId) {
                            $query->select(DB::raw('MAX(id)'))
                                ->from('lb_production_ledgers')
                                ->where('sectorId', $sectorId)
                                ->groupBy('productId');
                        });
                })
                ->select(
                    'c.id as categoryId',
                    'c.name as categoryName',
                    'p.id as productId',
                    'p.productName',
                    'p.sizeOrWeight',
                    'p.shortName',
                    'p.batchNo',
                    'es.closing as closingBalance',
                    'es.trDate as latestDate',
                    DB::raw('COALESCE(CAST(el."lockQty" AS NUMERIC), 0) as lockQuantity')
                )
                ->where('es.sectorId', $sectorId)
                ->where('p.categoryId', $categoryId)
                ->whereIn('es.id', function ($query) use ($sectorId) {
                    $query->select(DB::raw('MAX(id)'))
                        ->from('lb_stocks')
                        ->where('sectorId', $sectorId)
                        ->groupBy('productId');
                })
                ->orderBy('c.id')
                ->orderBy('p.id')
                ->get();
        });
    }


    public function getFeedLatestProductStocksByCategory(
        int $sectorId,
        int $categoryId
    ) {

        $cacheKey =
            "latest_stock_sector_{$sectorId}_category_{$categoryId}";

        $cacheDuration = now()->addMinutes(5);

        return Cache::remember(
            $cacheKey,
            $cacheDuration,
            function () use ($sectorId, $categoryId) {

                return DB::table('lb_stocks as es')

                    ->join(
                        'products as p',
                        'es.productId',
                        '=',
                        'p.id'
                    )

                    ->join(
                        'categories as c',
                        'p.categoryId',
                        '=',
                        'c.id'
                    )

                    ->leftJoin(
                        'lb_production_ledgers as el',
                        function ($join) use ($sectorId) {

                            $join->on(
                                'el.productId',
                                '=',
                                'p.id'
                            )
                                ->on(
                                    'el.sectorId',
                                    '=',
                                    DB::raw($sectorId)
                                )
                                ->whereIn(
                                    'el.id',
                                    function ($query) use ($sectorId) {

                                        $query->select(
                                            DB::raw('MAX(id)')
                                        )
                                            ->from(
                                                'lb_production_ledgers'
                                            )
                                            ->where(
                                                'sectorId',
                                                $sectorId
                                            )
                                            ->groupBy('productId');
                                    }
                                );
                        }
                    )

                    ->select(
                        'c.id as categoryId',
                        'c.name as categoryName',
                        'p.id as productId',
                        'p.productName',
                        'p.sizeOrWeight',
                        'p.shortName',
                        'p.batchNo',

                        'es.closing as closingBalance',

                        // NEW PCS
                        'es.pcsClosingBalance as pcsClosingBalance',

                        'es.trDate as latestDate',

                        DB::raw(
                            'COALESCE(CAST(el."lockQty" AS NUMERIC), 0) as lockQuantity'
                        ),

                        // NEW PCS LOCK
                        DB::raw(
                            'COALESCE(CAST(el."lockPcsQty" AS NUMERIC), 0) as lockPcsQuantity'
                        )
                    )

                    ->where(
                        'es.sectorId',
                        $sectorId
                    )

                    ->where(
                        'p.categoryId',
                        $categoryId
                    )

                    ->whereIn(
                        'es.id',
                        function ($query) use ($sectorId) {

                            $query->select(
                                DB::raw('MAX(id)')
                            )
                                ->from('lb_stocks')
                                ->where(
                                    'sectorId',
                                    $sectorId
                                )
                                ->groupBy('productId');
                        }
                    )

                    ->orderBy('c.id')
                    ->orderBy('p.id')
                    ->get();
            }
        );
    }

    public function getFeedOpeningBalance($sectorId, $productId, $trDate)
    {
        // Query to find the latest closing balance before the given trDate
        $result = DB::table('lb_stocks')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->where('trDate', '<', $trDate)
            ->orderBy('trDate', 'desc')
            ->orderBy('id', 'desc')
            ->value('closing'); // Fetch the 'closing' value

        // Return the result or default to 0 if no previous record is found
        return $result ?? 0;
    }


    public function getFeedPcsOpeningBalance(
        $sectorId,
        $productId,
        $trDate
    ) {
        // Query to find the latest PCS closing balance before the given trDate
        $result = DB::table('lb_stocks')
            ->where('sectorId', $sectorId)
            ->where('productId', $productId)
            ->where('trDate', '<', $trDate)
            ->orderBy('trDate', 'desc')
            ->orderBy('id', 'desc')
            ->value('pcsClosingBalance');

        // Return the result or default to 0
        return $result ?? 0;
    }
}
