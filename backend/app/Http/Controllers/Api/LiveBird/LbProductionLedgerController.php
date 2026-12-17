<?php

namespace App\Http\Controllers\Api\LiveBird;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Resources\LiveBird\LbProductionLedgerResource;
use App\Models\LbProductionLedger;
use App\Models\Product;

class LbProductionLedgerController extends Controller
{

    public function index(Request $request)
    {

        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        // Filters
        $sectorId        = $request->sectorId;
        $categoryId      = $request->categoryId;
        $productId       = $request->productId;
        $childCategoryId = $request->childCategoryId;
        $transactionType = $request->transactionType;
        $startDate      = $request->input('startDate', $oneYearAgo);
        $endDate        = $request->input('endDate', $today);
        $limit          = $request->input('limit', 100); // Default 100


        $query = LbProductionLedger::query();
        //  $query->where('categoryId', 2);
        $query->whereIn('categoryId', [2, 3]);

        // Filter by sectorId
        if ($sectorId) {
            $query->where('sectorId', $sectorId);
        }

        // Filter by categoryId
        if ($categoryId) {
            $query->where('categoryId', $categoryId);
        }

        // Filter by childCategoryId
        if ($childCategoryId) {
            $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
            $query->whereIn('productId', $productIds);
        }

        // Filter by productId
        if ($productId) {
            $query->where('productId', $productId);
        }

        // Filter Date
        if ($startDate && $endDate) {
            $query->whereBetween('date', [$startDate, $endDate]);
        }

        // Filter by single transactionType
        if ($transactionType) {
            $query->where('trType', $transactionType);
        }

        // $fpLedger = $query->latest()->get();
        $fpLedger = $query->with(['product', 'childCategory'])->latest()->paginate($limit);


        // Return paginated response
        return response()->json([
            'message' => 'Success!',
            'data' => LbProductionLedgerResource::collection($fpLedger),
            'meta' => [
                'current_page' => $fpLedger->currentPage(),
                'last_page' => $fpLedger->lastPage(),
                'per_page' => $fpLedger->perPage(),
                'total' => $fpLedger->total(),
            ]
        ], 200);
    }

    public function indexWsLedger(Request $request)
    {

        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

        // Filters
        $sectorId        = $request->sectorId;
        $productId       = $request->productId;
        $childCategoryId = $request->childCategoryId;
        $transactionType = $request->transactionType;
        $startDate      = $request->input('startDate', $oneYearAgo);
        $endDate        = $request->input('endDate', $today);
        $limit          = $request->input('limit', 100); // Default 100


        $query = LbProductionLedger::query();
        $query->where('categoryId', 7);

        // Filter by sectorId
        if ($sectorId) {
            $query->where('sectorId', $sectorId);
        }

        // Filter by childCategoryId
        if ($childCategoryId) {
            $productIds = Product::where('childCategoryId', $childCategoryId)->pluck('id');
            $query->whereIn('productId', $productIds);
        }

        // Filter by productId
        if ($productId) {
            $query->where('productId', $productId);
        }

        // Filter Date
        if ($startDate && $endDate) {
            $query->whereBetween('date', [$startDate, $endDate]);
        }

        // Filter by single transactionType
        if ($transactionType) {
            $query->where('trType', $transactionType);
        }

        // $fpLedger = $query->latest()->get();
        $fpLedger = $query->with(['product', 'childCategory'])->latest()->paginate($limit);


        // Return paginated response
        return response()->json([
            'message' => 'Success!',
            'data' => LbProductionLedgerResource::collection($fpLedger),
            'meta' => [
                'current_page' => $fpLedger->currentPage(),
                'last_page' => $fpLedger->lastPage(),
                'per_page' => $fpLedger->perPage(),
                'total' => $fpLedger->total(),
            ]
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
