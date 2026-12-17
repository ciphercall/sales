<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\Request;
use App\Models\UserActivity;
use App\Services\ChicksStockService;
use App\Traits\UploadAble;
use App\Services\EggStockService;
use App\Services\FeedStockService;
use App\Services\LbStockService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class ProductController extends Controller
{
    // protected $eggStockService;

    // public function __construct(EggStockService $eggStockService)
    // {
    //     $this->eggStockService = $eggStockService;
    // }

    protected $eggStockService;
    protected $feedStockService;
    protected $lbStockService;
    protected $chicksStockService;

    public function __construct(EggStockService $eggStockService, FeedStockService $feedStockService, LbStockService $lbStockService, ChicksStockService $chicksStockService)
    {
        $this->eggStockService = $eggStockService;
        $this->feedStockService = $feedStockService;
        $this->lbStockService = $lbStockService;
        $this->chicksStockService = $chicksStockService;
    }

    use  UploadAble;

    public function index(Request $request)
    {

        $productId = $request->productId ?? null;
        $productName = $request->productName ?? null;
        $categoryId = $request->categoryId ?? null;
        $subCategoryId = $request->subCategoryId ?? null;
        $childCategoryId = $request->childCategoryId ?? null;
        $status = $request->status ?? null;


        $query = Product::query();

        // Filter by productId
        if ($productId) {
            $query->where('productId', 'LIKE', '%' . $productId . '%');
        }

        //Filter by productName
        if ($productName) {
            $query->orWhere('productName', 'LIKE', '%' . $productName . '%');
        }


        // Filter by categoryId
        if ($categoryId) {
            $query->where('categoryId', $categoryId);
        }


        // Filter by subCategoryId
        if ($subCategoryId) {
            $query->where('subCategoryId', $subCategoryId);
        }

        // Filter by childCategoryId
        if ($childCategoryId) {
            $query->where('childCategoryId', $childCategoryId);
        }

        // Filter by status
        if ($status) {
            $query->where('status', $status);
        }

        // Fetch products with eager loading of related data
        $products = $query->latest()->get();

        // Check if any products found
        if ($products->isEmpty()) {
            return response()->json(['message' => 'No Product found', 'data' => []], 200);
        }

        // Use the ProductResource to transform the data
        $transformedProducts = ProductResource::collection($products);

        // Return products transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => $transformedProducts
        ], 200);
    }

    public function store(ProductRequest $request)
    {
        try {

            $product = new Product();

            $product->productId = $request->productId;
            $product->productName = $request->productName;
            $product->productType = $request->productType;
            $product->sn = $request->sn;
            $product->qrCode = $request->qrCode;
            $product->batchNo = $request->batchNo;
            $product->companyId = $request->companyId;
            $product->categoryId = $request->categoryId;
            $product->subCategoryId = $request->subCategoryId;
            $product->childCategoryId = $request->childCategoryId;
            $product->unitId = $request->unitId;

            if ($request->hasFile('image')) {
                $filename = $this->uploadOne($request->image, 300, 300, config('imagepath.product'));
                $product->image = $filename;    //update new filename
            }
            $product->basePrice = $request->basePrice;
            $product->sizeOrWeight = $request->sizeOrWeight;
            $product->shortName = $request->shortName;
            $product->productForm = $request->productForm;
            $product->warranty = $request->warranty;
            $product->minStock = $request->minStock;
            $product->description = $request->description;
            $product->crBy = auth()->id();
            $product->status = 'pending';

            $product->save();
            // dd($product);
            $userActivity = UserActivity::create([
                'user_id' => auth()->user()->id,
                'module_name' => 'Product',
                'message' => 'New Product created successfully',
                'module_details' => json_encode([
                    'productName' => $product->productName,
                    'basePrice' => $product->basePrice,
                ]),
            ]);
            return response()->json([
                'message' => 'Product created successfully',
                'data' => new ProductResource($product),
            ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function show($id)
    {
        $product = Product::find($id);

        if (!$product) {
            return response()->json(['message' => 'Product not found'], 404);
        }
        return new ProductResource($product);
    }


    public function update(ProductRequest $request, $id)
    {
        try {

            $product = Product::find($id);

            if (!$product) {
                return $this->sendError('Product not found.');
            }

            if ($request->hasFile('image')) {
                $filename = $this->uploadOne($request->image, 300, 300, config('imagepath.product'));
                $this->deleteOne(config('imagepath.product'), $product->image);
                $product->update(['image' => $filename]);
            } else {
                $productimg = Product::find($id);
                $product->image = $productimg->image;
            }
            $product->productName = $request->productName;
            $product->productType = $request->productType;
            $product->sn = $request->sn;
            $product->qrCode = $request->qrCode;
            $product->batchNo = $request->batchNo;
            $product->companyId = $request->companyId;
            $product->categoryId = $request->categoryId;
            $product->subCategoryId = $request->subCategoryId;
            $product->childCategoryId = $request->childCategoryId;
            $product->unitId = $request->unitId;
            $product->basePrice = $request->basePrice;
            $product->sizeOrWeight = $request->sizeOrWeight;
            $product->shortName = $request->shortName;
            $product->productForm = $request->productForm;
            $product->warranty = $request->warranty;
            $product->minStock = $request->minStock;
            $product->description = $request->description;
            $product->status = $request->status;

            $product->update();
            $userActivity = UserActivity::create([
                'user_id' => auth()->user()->id,
                'module_name' => 'Product',
                'message' => 'Product Updated Successfully!',
            ]);

            return response()->json([
                'message' => 'Product Updated successfully',
                'data' => new ProductResource($product),
            ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function statusUpdate(Request $request, $id)
    {
        $product = Product::find($id);
        $product->status = $request->status;
        $product->appBy = auth()->id();

        $product->update();
        return response()->json([
            'message' => 'Product Status change successfully',
        ], 200);
    }

    public function destroy($id)
    {
        $product = Product::find($id);
        if (!$product) {
            return response()->json(['message' => 'Product not found'], 404);
        }

        if ($product->image) {
            $this->deleteOne(config('imagepath.product'), $product->image);
        }
        $userActivity = UserActivity::create([
            'user_id' => auth()->user()->id,
            'module_name' => 'Product',
            'message' => 'Product Deleted Successfully!',
        ]);
        $product->delete();
        return response()->json([
            'message' => 'Product deleted successfully',
        ], 200);
    }

    //product,unit,category join
    public function getProList()
    {
        $proList = Product::where('status', 'approved')
            ->with(['unit:id,name', 'category:id,name'])
            ->select('id', 'productName', 'unitId', 'categoryId', 'shortName', 'batchNo')
            ->get();

        $proList->transform(function ($product) {
            $product->name = $product->unit->name ?? null;
            unset($product->unit);
            return $product;
        });

        return response()->json([
            'data' => $proList
        ], 200);
    }

    public function getProCateList()
    {
        // Fetch products with related category, subcategory, and child category details
        $proCateList = Product::where('status', 'approved')
            ->with([
                'category' => function ($query) {
                    $query->where('status', 'active');
                },
                'subCategory' => function ($query) {
                    $query->where('status', 'active');
                },
                'childCategory' => function ($query) {
                    $query->where('status', 'active');
                }
            ])
            ->select('id', 'productName', 'categoryId', 'subCategoryId', 'childCategoryId')
            ->get();

        // Group products by categoryId
        $groupedProducts = $proCateList->groupBy('categoryId')->map(function ($products, $categoryId) {
            return [
                'categoryId' => $categoryId,
                'categoryName' => $products->first()->category->name ?? null,
                'products' => $products->map(function ($product) {
                    return [
                        'id' => $product->id,
                        'productName' => $product->productName,
                        'sub_category' => [
                            'id' => $product->subCategory->id ?? null,
                            'subCategoryName' => $product->subCategory->subCategoryName ?? null
                        ],
                        'child_category' => [
                            'id' => $product->childCategory->id ?? null,
                            'childCategoryName' => $product->childCategory->childCategoryName ?? null
                        ]
                    ];
                }),
            ];
        });

        // Return a JSON response
        return response()->json([
            'data' => $groupedProducts
        ], 200);
    }

    //apply farm production

    // public function getProductsByChildCategory($id) {
    //     $products = Product::where('childCategoryId', $id)
    //                        ->where('status', 'approved')
    //                        ->select('id','productId', 'productName')
    //                        ->get();

    //     return response()->json([
    //         'data' => $products
    //     ], 200);
    // }

    public function getProductsByChildCategory($id, Request $request)
    {
        $sectorId = $request->sectorId;

        // Get products by child category
        $products = Product::where('childCategoryId', $id)
            ->where('status', 'approved')
            ->select('id', 'productId', 'productName', 'sizeOrWeight', 'shortName')
            ->get();

        // Get stock data from getProductStocksByChildCategory
        $stockData = $this->getProductStocksByChildCategory($sectorId, $id);

        // Map stocks to products by productId
        $productsWithStock = $products->map(function ($product) use ($stockData) {
            $stock = $stockData->firstWhere('productId', $product->id);

            // Add stock data if sectorId and childCategoryId match, else set to 0
            $product->closingBalance = $stock ? $stock->closingBalance : 0;
            $product->lockquantity = $stock ? $stock->lockquantity : 0;

            return $product;
        });

        return response()->json([
            'data' => $productsWithStock
        ], 200);
    }
    private function getProductStocksByChildCategory($sectorId, $childCategoryId)
    {
        return $this->eggStockService->getLatestProductStocksByChildCategory($sectorId, $childCategoryId);
    }
    //
    public function getProductStockByFilters($id, Request $request)
    {
        $sectorId = $request->sectorId;

        // Get products by child category and approved status
        $products = Product::where('childCategoryId', $id)
            ->where('status', 'approved')
            ->select('id', 'productId', 'productName', 'minStock', 'sizeOrWeight', 'shortName')
            ->get();

        // Get stock data based on sectorId and childCategoryId
        $stockData = $this->getProductStocksByChildCategory($sectorId, $id);

        // Map products with stock data, if stock data is not found, set to 0
        $productsWithStock = $products->map(function ($product) use ($stockData) {
            // Find matching stock data for the current product
            $stock = $stockData->firstWhere('productId', $product->id);

            // Set stock details (closingBalance, lockquantity), defaulting to 0 if no stock data exists
            $product->closingBalance = $stock ? $stock->closingBalance : 0;
            $product->lockquantity = $stock ? $stock->lockquantity : 0;

            return $product;
        });

        // Return the data as JSON
        return response()->json([
            'data' => $productsWithStock
        ], 200);
    }

    //
    // filtering childCategory to product
    public function getChildCateProductApproveList()
    {
        $childCateProList = Product::where('status', 'approved')
            ->with(['unit:id,name', 'childCategory:id,childCategoryName'])
            ->select('id', 'productName', 'sizeOrWeight', 'shortName', 'unitId', 'childCategoryId')
            ->get();

        $childCateProList->transform(function ($product) {
            $product->name = $product->unit->name ?? null;
            $product->childCategoryName = $product->childCategory->childCategoryName ?? null;
            $product->childCategoryId = $product->childCategory->id ?? null;
            unset($product->unit, $product->childCategory);

            return $product;
        });

        return response()->json([
            'data' => $childCateProList
        ], 200);
    }

    // Feed Sales stock production ledgers api
    public function getFeedProductsByChildCategory($id, Request $request)
    {
        $sectorId = $request->sectorId;

        // Get products by child category
        $products = Product::where('childCategoryId', $id)
            ->where('status', 'approved')
            ->select('id', 'productId', 'productName', 'sizeOrWeight', 'shortName', 'batchNo')
            ->get();

        // Get stock data from getFeedProductStocksByChildCategory
        $stockData = $this->getFeedProductStocksByChildCategory($sectorId, $id);

        // Map stocks to products by productId
        $productsWithStock = $products->map(function ($product) use ($stockData) {
            $stock = $stockData->firstWhere('productId', $product->id);

            // Add stock data if sectorId and childCategoryId match, else set to 0
            $product->closingBalance = $stock ? $stock->closingBalance : 0;
            $product->lockquantity = $stock ? $stock->lockquantity : 0;

            return $product;
        });

        return response()->json([
            'data' => $productsWithStock
        ], 200);
    }


    private function getFeedProductStocksByChildCategory($sectorId, $childCategoryId)
    {
        $sectorId = (int) $sectorId;

        if ($sectorId <= 0) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid sectorId'
            ], 422);
        }

        return $this->feedStockService->getFeedLatestProductStocksByChildCategory($sectorId, $childCategoryId);
    }


    //category
    public function getFeedProductsByCategory($id, Request $request)
    {

        $sectorId = $request->query('sectorId');

        $products = Product::where('categoryId', $id)
            ->where('status', 'approved')
            ->select('id', 'productId', 'productName', 'sizeOrWeight', 'shortName', 'batchNo')
            ->get();


        $stockData = $this->getFeedProductStocksByCategory($sectorId, $id)->keyBy('productId');


        $productsWithStock = $products->map(function ($p) use ($stockData) {
            $stock = $stockData->get($p->id);
            $p->closingBalance = $stock->closingBalance ?? 0;
            $p->lockquantity   = $stock->lockquantity   ?? 0;
            return $p;
        });

        return response()->json(['data' => $productsWithStock], 200);
    }
    private function getFeedProductStocksByCategory($sectorId, $categoryId)
    {
        return $this->feedStockService->getFeedLatestProductStocksByCategory($sectorId, $categoryId);
    }



    //
    public function getFeedProductStockByFilters($id, Request $request)
    {
        $sectorId = $request->sectorId;

        // Get products by child category and approved status
        $products = Product::where('childCategoryId', $id)
            ->where('status', 'approved')
            ->select('id', 'productId', 'productName', 'minStock', 'shortName', 'sizeOrWeight', 'batchNo')
            ->get();

        // Get stock data based on sectorId and childCategoryId
        $stockData = $this->getFeedProductStocksByChildCategory($sectorId, $id);

        // Map products with stock data, if stock data is not found, set to 0
        $productsWithStock = $products->map(function ($product) use ($stockData) {
            // Find matching stock data for the current product
            $stock = $stockData->firstWhere('productId', $product->id);

            // Set stock details (closingBalance, lockquantity), defaulting to 0 if no stock data exists
            $product->closingBalance = $stock ? $stock->closingBalance : 0;
            $product->lockquantity = $stock ? $stock->lockquantity : 0;

            return $product;
        });

        // Return the data as JSON
        return response()->json([
            'data' => $productsWithStock
        ], 200);
    }

    public function getFeedCateProductStockByFilters($id, Request $request)
    {
        $sectorId = $request->query('sectorId');
        $products = Product::where('categoryId', $id)
            ->where('status', 'approved')
            ->select('id', 'productId', 'productName', 'minStock', 'shortName', 'sizeOrWeight', 'batchNo')
            ->get();

        $stockData = $this->getFeedProductStocksByCategory($sectorId, $id)->keyBy('productId');

        $productsWithStock = $products->map(function ($p) use ($stockData) {
            $stock = $stockData->get($p->id);
            $p->closingBalance = $stock->closingBalance ?? 0;
            $p->lockquantity   = $stock->lockquantity   ?? 0;
            return $p;
        });

        return response()->json(['data' => $productsWithStock], 200);
    }


    //only feedCategory product show
    public function getApprovedFeedProducts()
    {
        try {
            $feedCategoryId = 5;  // Feed category ID


            $products = Product::where('categoryId', $feedCategoryId)
                ->where('status', 'approved')
                ->orderBy('id', 'asc')
                ->get(['id', 'productName', 'shortName', 'batchNo']);


            return response()->json(['data' => $products], 200);
        } catch (\Exception $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    //only chicksCategory product show
    public function getApproveChicksProducts()
    {
        try {
            $chicksCategoryId = 4;  // Chicks category ID


            $products = Product::where('categoryId', $chicksCategoryId)
                ->where('status', 'approved')
                ->orderBy('id', 'asc')
                ->get(['id', 'productName', 'shortName', 'batchNo']);


            return response()->json(['data' => $products], 200);
        } catch (\Exception $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    //only fzCategory product show
    public function getApprovedFzProducts()
    {
        try {
            $fzCategoryId = 6;  // Fertilizer category ID


            $products = Product::where('categoryId', $fzCategoryId)
                ->where('status', 'approved')
                ->orderBy('id', 'asc')
                ->get(['id', 'productName', 'shortName', 'batchNo']);


            return response()->json(['data' => $products], 200);
        } catch (\Exception $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    //only lbCategory product show
    public function getApprovedLbProducts()
    {
        try {
            $lbCategoryId = 2;  // liveBird category ID


            $products = Product::where('categoryId', $lbCategoryId)
                ->where('status', 'approved')
                ->orderBy('id', 'asc')
                ->get(['id', 'productName', 'shortName', 'batchNo']);


            return response()->json(['data' => $products], 200);
        } catch (\Exception $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    //only wsCategory product show
    public function getApprovedWsProducts()
    {
        try {
            $wsCategoryId = 7;  // ws category ID


            $products = Product::where('categoryId', $wsCategoryId)
                ->where('status', 'approved')
                ->orderBy('id', 'asc')
                ->get(['id', 'productName', 'shortName', 'batchNo']);


            return response()->json(['data' => $products], 200);
        } catch (\Exception $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    // chicks Sales stock production ledgers api
    public function getChicksProductsByChildCategory($id, Request $request)
    {
        $sectorId = $request->sectorId;

        // Get products by child category
        $products = Product::where('childCategoryId', $id)
            ->where('status', 'approved')
            ->select('id', 'productId', 'productName', 'sizeOrWeight', 'shortName', 'batchNo')
            ->get();

        // Get stock data from getChicksProductStocksByChildCategory
        $stockData = $this->getChicksProductStocksByChildCategory($sectorId, $id);

        // Map stocks to products by productId
        $productsWithStock = $products->map(function ($product) use ($stockData) {
            $stock = $stockData->firstWhere('productId', $product->id);

            // Add stock data if sectorId and childCategoryId match, else set to 0
            $product->closingBalance = $stock ? $stock->closingBalance : 0;

            return $product;
        });

        return response()->json([
            'data' => $productsWithStock
        ], 200);
    }


    private function getChicksProductStocksByChildCategory($sectorId, $childCategoryId)
    {
        return $this->chicksStockService->getChicksLatestProductStocksByChildCategory($sectorId, $childCategoryId);
    }


    public function getChicksProductStockByFilters($id, Request $request)
    {
        $sectorId = $request->sectorId;

        // Get products by child category and approved status
        $products = Product::where('childCategoryId', $id)
            ->where('status', 'approved')
            ->select('id', 'productId', 'productName', 'minStock', 'shortName', 'sizeOrWeight', 'batchNo')
            ->get();

        // Get stock data based on sectorId and childCategoryId
        $stockData = $this->getChicksProductStocksByChildCategory($sectorId, $id);

        // Map products with stock data, if stock data is not found, set to 0
        $productsWithStock = $products->map(function ($product) use ($stockData) {
            // Find matching stock data for the current product
            $stock = $stockData->firstWhere('productId', $product->id);

            // Set stock details (closingBalance, lockquantity), defaulting to 0 if no stock data exists
            $product->closingBalance = $stock ? $stock->closingBalance : 0;

            return $product;
        });

        // Return the data as JSON
        return response()->json([
            'data' => $productsWithStock
        ], 200);
    }

    //
    // public function getProductsWithCategory()
    // {
    //     $products = Product::with(['category', 'subCategory', 'childCategory'])
    //         ->where('status', 'approved')
    //         ->where('categoryId', 4)
    //         ->get()
    //         ->map(function ($product) {
    //             return [
    //                 'productName' => $product->productName,
    //                 'shortName' => $product->shortName,
    //                 'basePrice' => $product->basePrice,
    //                 'categoryId' => $product->categoryId,
    //                 'categoryName' => optional($product->category)->name,
    //                 'subCategoryId' => $product->subCategoryId,
    //                 'subCategoryName' => optional($product->subCategory)->subCategoryName,
    //                 'childCategoryId' => $product->childCategoryId,
    //                 'childCategoryName' => optional($product->childCategory)->childCategoryName,
    //             ];
    //         });

    //     return response()->json([
    //         'message' => 'Approved Chicks products fetched successfully',
    //         'data' => $products
    //     ]);
    // }


    public function getProductsWithCategory()
    {
        $products = Cache::remember('approved_chicks_products', now()->addMinutes(30), function () {
            return Product::with(['category', 'subCategory', 'childCategory'])
                ->where('status', 'approved')
                ->where('categoryId', 4)
                ->get()
                ->map(function ($product) {
                    return [
                        'id' => $product->id,
                        'productName' => $product->productName,
                        'shortName' => $product->shortName,
                        'basePrice' => $product->basePrice,
                        'categoryId' => $product->categoryId,
                        'categoryName' => optional($product->category)->name,
                        'subCategoryId' => $product->subCategoryId,
                        'subCategoryName' => optional($product->subCategory)->subCategoryName,
                        'childCategoryId' => $product->childCategoryId,
                        'childCategoryName' => optional($product->childCategory)->childCategoryName,
                    ];
                });
        });

        return response()->json([
            'message' => 'Approved Chicks products fetched successfully (cached)',
            'data' => $products
        ]);
    }


    //lb bird
    // public function getlbProductStockByFilters($id, Request $request) {
    //     $sectorId = $request->sectorId;

    //     // Get products by child category and approved status
    //     $products = Product::where('childCategoryId', $id)
    //                        ->where('status', 'approved')
    //                        ->select('id', 'productId', 'productName', 'minStock','shortName','sizeOrWeight','batchNo')
    //                        ->get();

    //     // Get stock data based on sectorId and childCategoryId
    //     $stockData = $this->getLbProductStocksByChildCategory($sectorId, $id);

    //     // Map products with stock data, if stock data is not found, set to 0
    //     $productsWithStock = $products->map(function ($product) use ($stockData) {
    //         // Find matching stock data for the current product
    //         $stock = $stockData->firstWhere('productId', $product->id);

    //         // Set stock details (closingBalance, lockquantity), defaulting to 0 if no stock data exists
    //         $product->closingBalance = $stock ? $stock->closingBalance : 0;
    //         $product->lockquantity = $stock ? $stock->lockquantity : 0;

    //         return $product;
    //     });

    //     // Return the data as JSON
    //     return response()->json([
    //         'data' => $productsWithStock
    //     ], 200);
    // }

    // private function getLbProductStocksByChildCategory($sectorId, $childCategoryId) {
    //     return $this->lbStockService->getLbLatestProductStocksByChildCategory($sectorId, $childCategoryId);
    // }


    //
    public function getlbProductStockByFilters0000($id, Request $request)
    {
        $sectorId = $request->sectorId;

        // Get products by sub category and approved status
        $products = Product::where('subCategoryId', $id)
            ->where('status', 'approved')
            ->select(
                'id',
                'productId',
                'productName',
                'minStock',
                'shortName',
                'sizeOrWeight',
                'batchNo',
                'subCategoryId',
                'childCategoryId'
            )
            ->get();

        // Get stock data based on sectorId and subCategoryId
        $stockData = $this->getLbProductStocksBySubCategory($sectorId, $id);

        // Map products with stock data, if stock data is not found, set to 0
        $productsWithStock = $products->map(function ($product) use ($stockData) {
            $stock = $stockData->firstWhere('productId', $product->id);

            $product->closingBalance = $stock ? $stock->closingBalance : 0;
            $product->lockquantity = $stock ? $stock->lockquantity : 0;

            return $product;
        });

        return response()->json([
            'data' => $productsWithStock
        ], 200);
    }

    public function getlbProductStockByFilters($id, Request $request)
    {
        $sectorId = $request->sectorId;

        // Get products by sub category and approved status
        $products = Product::where('subCategoryId', $id)
            ->where('status', 'approved')
            ->select(
                'id',
                'productId',
                'productName',
                'minStock',
                'shortName',
                'sizeOrWeight',
                'batchNo',
                'subCategoryId',
                'childCategoryId'
            )
            ->get();

        // Get stock data based on sectorId and subCategoryId
        $stockData = $this->getLbProductStocksBySubCategory($sectorId, $id);

        // Map products with stock data, if stock data is not found, set to 0
        $productsWithStock = $products->map(function ($product) use ($stockData) {

            $stock = $stockData->firstWhere('productId', $product->id);

            // Existing KG
            $product->closingBalance =
                $stock ? $stock->closingBalance : 0;

            $product->lockquantity =
                $stock ? $stock->lockquantity : 0;

            // NEW PCS
            $product->pcsClosingBalance =
                $stock ? ($stock->pcsClosingBalance ?? 0) : 0;

            $product->lockPcsQty =
                $stock ? ($stock->lockPcsQty ?? $stock->lockPcsQuantity ?? 0) : 0;

            return $product;
        });

        return response()->json([
            'data' => $productsWithStock
        ], 200);
    }

    private function getLbProductStocksBySubCategory($sectorId, $subCategoryId)
    {
        return $this->lbStockService->getLbLatestProductStocksBySubCategory($sectorId, $subCategoryId);
    }

    //
    public function getLbAdjustmentProducts(\Illuminate\Http\Request $request)
{
    $validated = $request->validate([
        'sectorId' => ['required', 'integer', 'exists:sectors,id'],
        'categoryId' => ['required', 'integer', 'exists:categories,id'],
    ]);

    $sectorId = (int) $validated['sectorId'];
    $categoryId = (int) $validated['categoryId'];

    // Read only the most recent balance for EACH product in this sector.
    // Sorting by date and id avoids borrowing another sector's balance.
    // Include approved products even if they have no stock row (zero balance).
    $products = \App\Models\Product::query()
        ->where('categoryId', $categoryId)
        ->where('status', 'approved')
        ->select(['id', 'productName', 'shortName', 'categoryId'])
        ->orderBy('id')
        ->get();

    $stockByProduct = \Illuminate\Support\Facades\DB::table('lb_stocks')
        ->where('sectorId', $sectorId)
        ->whereIn('productId', $products->pluck('id'))
        ->orderByDesc('trDate')
        ->orderByDesc('id')
        ->get(['productId', 'closing', 'pcsClosingBalance'])
        ->unique('productId')
        ->keyBy('productId');

    $data = $products->map(function ($product) use ($stockByProduct) {
        $stock = $stockByProduct->get($product->id);
        return [
            'id' => $product->id,
            'productName' => $product->productName,
            'shortName' => $product->shortName,
            'categoryId' => $product->categoryId,
            'closingBalance' => (float) ($stock->closing ?? 0),
            'pcsClosingBalance' => (float) ($stock->pcsClosingBalance ?? 0),
        ];
    });

    return response()->json(['message' => 'Success!', 'data' => $data]);
}


    //
    public function getProListEgg()
    {
        $proList = Product::where('status', 'approved')
            ->where('categoryId', 1)
            ->with([
                'unit:id,name',
                'category:id,name'
            ])
            ->select(
                'id',
                'productName',
                'unitId',
                'categoryId',
                'shortName',
                'batchNo'
            )
            ->get();

        $proList->transform(function ($product) {
            $product->name = $product->unit->name ?? null;
            unset($product->unit);

            return $product;
        });

        return response()->json([
            'data' => $proList
        ], 200);
    }

    //

    public function getMaterialProductList()
    {
        $products = Cache::remember(
            'material_product_list',
            now()->addHours(6),
            function () {
                return Product::where('status', 'approved')
                    ->whereHas('category', function ($query) {
                        $query->whereIn('name', ['Live Bird', 'Cull Bird']);
                    })
                    ->with('category:id,name')
                    ->select(
                        'id',
                        'productId',
                        'productName',
                        'shortName',
                        'categoryId',
                        'description'
                    )
                    ->orderBy('id', 'asc')
                    ->get()
                    ->map(function ($product) {
                        return [
                            'id' => $product->id,
                            'mId' => $product->productId,
                            'mName' => $product->productName .
                                ($product->shortName ? ' (' . $product->shortName . ')' : ''),
                            'categoryType' => $product->category->name ?? null,
                            'note' => $product->description,
                        ];
                    });
            }
        );

        return response()->json([
            'data' => $products
        ], 200);
    }


    public function getVendorList()
    {
        try {

            $vendorList = Cache::remember(
                'scm_public_vendor_list',
                now()->addHours(6),
                function () {

                    $response = Http::timeout(15)
                        ->get(rtrim((string) config('services.scm.base_url'), '/') . '/api/v2/public/vendors');

                    if (!$response->successful()) {
                        throw new \Exception('SCM Vendor API request failed.');
                    }

                    $vendors = $response->json('data', []);

                    return collect($vendors)->map(function ($vendor) {

                        // vendor_category + vendor_type
                        $noteParts = array_filter([
                            $vendor['vendor_category'] ?? null,
                            $vendor['vendor_type'] ?? null,
                        ], function ($value) {
                            return !is_null($value) && trim($value) !== '';
                        });

                        return [
                            'id' => $vendor['id'] ?? null,

                            'vId' => $vendor['vendor_code'] ?? null,

                            'vName' => $vendor['display_name'] ?? null,

                            'phone' => $vendor['phone'] ?? null,

                            'address' => $vendor['email'] ?? null,

                            'note' => !empty($noteParts)
                                ? implode(' - ', $noteParts)
                                : null,
                        ];
                    })->values();
                }
            );

            return response()->json([
                'data' => $vendorList,
            ], 200);
        } catch (\Exception $e) {

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Vendor list load failed.', 500);
        }
    }

    ///

public function serviceProducts(Request $request)
{
    $validated = $request->validate([
        'category_id' => 'required|integer',
        'sub_category_id' => 'required|integer',
        'child_category_id' => 'required|integer',
    ]);

    $products = Product::query()
        ->where('categoryId', $validated['category_id'])
        ->where('subCategoryId', $validated['sub_category_id'])
        ->where('childCategoryId', $validated['child_category_id'])
        ->get();

    return response()->json([
        'status' => 'success',
        'data' => $products,
    ], 200);
}

}
