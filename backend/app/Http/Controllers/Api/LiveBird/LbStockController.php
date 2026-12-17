<?php

namespace App\Http\Controllers\Api\LiveBird;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Resources\LiveBird\LbStockResource;
use App\Models\LbStock;
use App\Models\Product;
use App\Services\LbStockService;
use Carbon\Carbon;
use App\Traits\SectorFilter;
use Illuminate\Support\Facades\DB;

class LbStockController extends Controller
{

    use SectorFilter;

    protected $feedStockService;

    public function __construct(LbStockService $feedStockService)
    {
        $this->feedStockService = $feedStockService;
    }

    public function index0000(Request $request)
    {
        $startDate = $request->startDate ?? null;
        $endDate = $request->endDate ?? null;
        $sectorId = $request->sectorId ?? null;
        $categoryId = $request->categoryId ?? null;
        $productId = $request->productId ?? null;
        $childCategoryId = $request->childCategoryId ?? null;

        // Base query
        $query = LbStock::query();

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
            $query->where('lb_stocks.sectorId', $sectorId);
        } elseif (!$canPass) {
            // No sector requested: apply sector filter for non-admins
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();
            if (empty($sectorIds)) {
                return response()->json(['message' => 'No assigned sectors.'], 403);
            }
            $query->whereIn('lb_stocks.sectorId', $sectorIds);
        }


        // Filter by categoryId
        if ($categoryId) {
            $query->where('lb_stocks.categoryId', $categoryId);
        }

        // Date range
        if ($startDate && $endDate) {
            $query->whereBetween('trDate', [$startDate, $endDate]);
        }

        // Product filter
        if ($productId) {
            $query->where('lb_stocks.productId', $productId);
        }

        // Child category filter
        if ($childCategoryId) {
            $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
            $query->whereIn('lb_stocks.productId', $productIds);
        }

        // Join product and sector info
        $query->leftJoin('products', 'lb_stocks.productId', '=', 'products.id')
            ->leftJoin('sectors', 'lb_stocks.sectorId', '=', 'sectors.id')
            // ->where('products.categoryId', 2) // ✅ Only Live Bird
            ->whereIn('products.categoryId', [2, 3]) // ✅ Live Bird + Cull Bird
            ->select(
                'lb_stocks.*',
                'products.productName as product_name',
                'products.sizeOrWeight as sizeOrWeight',
                'sectors.name as sector_name'
            )
            ->orderBy('lb_stocks.sectorId')
            ->orderByDesc('lb_stocks.trDate');

        $lb_stocks = $query->get();

        // Transform
        $transformedEggStocks = $lb_stocks->map(function ($stock) {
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

    public function index(Request $request)
    {
        $startDate = $request->startDate ?? null;
        $endDate = $request->endDate ?? null;
        $sectorId = $request->sectorId ?? null;
        $categoryId = $request->categoryId ?? null;
        $productId = $request->productId ?? null;
        $childCategoryId = $request->childCategoryId ?? null;

        // Base query
        $query = LbStock::query();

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
            $query->where('lb_stocks.sectorId', $sectorId);
        } elseif (!$canPass) {
            // No sector requested: apply sector filter for non-admins
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();
            if (empty($sectorIds)) {
                return response()->json(['message' => 'No assigned sectors.'], 403);
            }
            $query->whereIn('lb_stocks.sectorId', $sectorIds);
        }


        // Filter by categoryId
        if ($categoryId) {
            $query->where('lb_stocks.categoryId', $categoryId);
        }

        // Date range
        if ($startDate && $endDate) {
            $query->whereBetween('trDate', [$startDate, $endDate]);
        }

        // Product filter
        if ($productId) {
            $query->where('lb_stocks.productId', $productId);
        }

        // Child category filter
        if ($childCategoryId) {
            $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
            $query->whereIn('lb_stocks.productId', $productIds);
        }

        // Join product and sector info
        $query->leftJoin('products', 'lb_stocks.productId', '=', 'products.id')
            ->leftJoin('sectors', 'lb_stocks.sectorId', '=', 'sectors.id')
            // ->where('products.categoryId', 2) // ✅ Only Live Bird
            ->whereIn('products.categoryId', [2, 3]) // ✅ Live Bird + Cull Bird
            ->select(
                'lb_stocks.*',
                'products.productName as product_name',
                'products.sizeOrWeight as sizeOrWeight',
                'sectors.name as sector_name'
            )
            ->orderBy('lb_stocks.sectorId')
            ->orderByDesc('lb_stocks.trDate');

        $lb_stocks = $query->get();

        // Transform
        $transformedEggStocks = $lb_stocks->map(function ($stock) {
            $openingBalance = $this->feedStockService->getFeedOpeningBalance(
                $stock->sectorId,
                $stock->productId,
                $stock->trDate
            );

            // ================================
            // NEW: PCS Opening Balance
            // ================================
            $pcsOpeningBalance =
                $this->feedStockService
                ->getFeedPcsOpeningBalance(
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
                // ================================
                // NEW PCS
                // ================================

                'pcsOpeningBalance' =>
                $pcsOpeningBalance,

                'pcsClosingBalance' =>
                $stock->pcsClosingBalance ?? 0,

                'lockPcsQty' =>
                $stock->lockPcsQty ?? 0,
            ];
        });

        return response()->json([
            'message' => 'Success!',
            'data' => $transformedEggStocks
        ], 200);
    }

    public function indexWSStock(Request $request)
    {
        $startDate = $request->startDate ?? null;
        $endDate = $request->endDate ?? null;
        $sectorId = $request->sectorId ?? null;
        $productId = $request->productId ?? null;
        $childCategoryId = $request->childCategoryId ?? null;

        // Base query
        $query = LbStock::query();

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
            $query->where('lb_stocks.sectorId', $sectorId);
        } elseif (!$canPass) {
            // No sector requested: apply sector filter for non-admins
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();
            if (empty($sectorIds)) {
                return response()->json(['message' => 'No assigned sectors.'], 403);
            }
            $query->whereIn('lb_stocks.sectorId', $sectorIds);
        }

        // Date range
        if ($startDate && $endDate) {
            $query->whereBetween('trDate', [$startDate, $endDate]);
        }

        // Product filter
        if ($productId) {
            $query->where('lb_stocks.productId', $productId);
        }

        // Child category filter
        if ($childCategoryId) {
            $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
            $query->whereIn('lb_stocks.productId', $productIds);
        }

        // Join product and sector info
        $query->leftJoin('products', 'lb_stocks.productId', '=', 'products.id')
            ->leftJoin('sectors', 'lb_stocks.sectorId', '=', 'sectors.id')
            ->where('products.categoryId', 7) // ✅ Only Wastage
            ->select(
                'lb_stocks.*',
                'products.productName as product_name',
                'products.sizeOrWeight as sizeOrWeight',
                'sectors.name as sector_name'
            )
            ->orderBy('lb_stocks.sectorId')
            ->orderByDesc('lb_stocks.trDate');

        $lb_stocks = $query->get();

        // Transform
        $transformedEggStocks = $lb_stocks->map(function ($stock) {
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


    public function getLbStock(Request $request)
    {
        $data = $this->feedStockService->getFeedData($request);

        if ($data->isEmpty()) {
            return response()->json([
                'message' => 'No Lb Stock data found',
                'data' => []
            ], 200);
        }

        $transformedData = LbStockResource::collection($data);

        return response()->json([
            'message' => 'Success',
            'data' => $transformedData
        ], 200);
    }

    public function getLbProductStocksByChildCategory(Request $request)
    {
        // Validate the request parameters
        $request->validate([
            'sectorId' => 'required|integer',
            'childCategoryId' => 'required|integer',
        ]);

        $sectorId = $request->sectorId;
        $childCategoryId = $request->childCategoryId;

        // Call the service to get the data
        $stockData = $this->feedStockService->getLbLatestProductStocksBySubCategory($sectorId, $childCategoryId);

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
