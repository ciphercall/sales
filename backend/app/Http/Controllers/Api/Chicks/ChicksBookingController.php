<?php

namespace App\Http\Controllers\Api\Chicks;

use App\Http\Controllers\Controller;
use App\Http\Requests\Chicks\ChicksBookingRequest;
use App\Http\Resources\Chicks\ChicksBookingResource;
use App\Models\ChicksBooking;
use App\Models\ChicksBookingDetail;
use App\Models\ChicksDailyPrice;
use Illuminate\Http\Request;
use App\Traits\SectorFilter;
use Illuminate\Support\Facades\DB;
class ChicksBookingController extends Controller
{
    use SectorFilter;
    public function index(Request $request)
    {

        $oneYearAgo = now()->subYear()->format('Y-m-d');
        $today = today()->format('Y-m-d');

         // Filters
      $cBookingId       = $request->cBookingId;
      $dealerId        = $request->dealerId;
      $bookingPointId  = $request->bookingPointId;
      $bookingPerson   = $request->bookingPerson;
      $commissionId   = $request->commissionId;
      $pId       = $request->pId;
      $childCategoryId = $request->childCategoryId;
      $startDate      = $request->input('startDate', $oneYearAgo);
      $endDate        = $request->input('endDate', $today);
      $status         = $request->status;
      $limit          = $request->input('limit', 100); // Default 100


        $query = ChicksBooking::query();
        // ✅ Sector-based filter
        $userId = auth()->id();
        $canPass = $this->adminFilter($userId);

        if (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->toArray();

            if (!empty($sectorIds)) {
                $query->where(function ($q) use ($sectorIds) {
                    $q->whereIn('bookingPointId', $sectorIds);
                });
            } else {
                return response()->json(['message' => 'No sector access assigned.'], 403);
            }
        }
          // Filter by cBookingId
        if ($cBookingId) {
            $query->where('cBookingId', 'LIKE', '%' . $cBookingId . '%');
        }
        // Filter by dealerId
           if ($dealerId) {
          $query->Where('dealerId', $dealerId);
        }
         // Filter by bookingPointId
       if ($bookingPointId) {
        $query->Where('bookingPointId', $bookingPointId);
      }
        // Filter by bookingPerson
        if ($bookingPerson) {
            $query->Where('bookingPerson', operator: $bookingPerson);
        }

        // Filter by commissionId
        if ($commissionId) {
            $query->Where('commissionId', operator: $commissionId);
        }

       // Filter by productId within feedBookingDetails
        if ($pId) {
            $query->whereHas('chicksBookingDetails', function ($q) use ($pId) {
                $q->where('productId', $pId);
            });
        }
       // Filter by childCategoryId within chicksBookingDetails' products
        if ($childCategoryId) {
            $query->whereHas('chicksBookingDetails.product', function ($q) use ($childCategoryId) {
                $q->where('childCategoryId', $childCategoryId);
            });
        }
         //Filter Date
         if ($startDate && $endDate) {
          $query->whereBetween('bookingDate', [$startDate, $endDate]);
      }

        // Filter by status
        if ($status) {
          $query->where('status', $status);
        }

        // Fetch feed bookings with eager loading of related data

        //$feed_bookings = $query->latest()->get();
        $feed_bookings = $query->with(['dealer', 'bookingPoint', 'chicksBookingDetails.product.childCategory'])->latest()->paginate($limit);
        // Return paginated response
        return response()->json([
            'message' => 'Success!',
            'data' => ChicksBookingResource::collection($feed_bookings),
            'meta' => [
                'current_page' => $feed_bookings->currentPage(),
                'last_page' => $feed_bookings->lastPage(),
                'per_page' => $feed_bookings->perPage(),
                'total' => $feed_bookings->total(),
            ]
        ], 200);

    }


    public function store(ChicksBookingRequest $request)
    {
        try {

            $chicks_booking = new ChicksBooking();
            $chicks_booking->cBookingId = $request->cBookingId;
            $chicks_booking->dealerId = $request->dealerId;
            $chicks_booking->categoryId = $request->categoryId;
            $chicks_booking->subCategoryId = $request->subCategoryId;
            $chicks_booking->childCategoryId = $request->childCategoryId;
            $chicks_booking->commissionId = $request->commissionId;
            $chicks_booking->bookingPointId = $request->bookingPointId;
            $chicks_booking->chicksPriceId = $request->chicksPriceId;
            $chicks_booking->cZoneId = $request->cZoneId;
            $chicks_booking->bookingPerson = $request->bookingPerson;
            $chicks_booking->bookingType = $request->bookingType;
            $chicks_booking->isBookingMoney = $request->isBookingMoney;
            $chicks_booking->isMultiDelivery = $request->isMultiDelivery;
            $chicks_booking->deliveryDetails = json_encode($request->deliveryDetails);
            $chicks_booking->discount = $request->discount;
            $chicks_booking->discountType = $request->discountType;
            $chicks_booking->advanceAmount = $request->advanceAmount;
            $chicks_booking->totalAmount = $request->totalAmount;
            $chicks_booking->bookingDate = $request->bookingDate;
            $chicks_booking->invoiceDate = $request->invoiceDate;
            $chicks_booking->note = $request->note;
            $chicks_booking->crBy = auth()->id();
            $chicks_booking->status = 'pending';

            $chicks_booking->save();

            //dd($chicks_booking);


            // Detail input START
            $cbId = $chicks_booking->id;


            foreach ($request->input('chicks_bookings', []) as $detail) {
              $pId = $detail['pId'];
              $cdPriceId = $detail['cdPriceId'];
              $unitId = $detail['unitId'];
              $bQty = $detail['bQty'];
              $salePrice = $detail['salePrice'];
              $mrp = $detail['mrp'];
              $note = $detail['note'] ?? null;
              $settingId = $detail['settingId'] ?? [];
              $flockId = $detail['flockId'] ?? [];



              $fbDetail = new ChicksBookingDetail();
              $fbDetail->cbId = $cbId;
              $fbDetail->pId = $pId;
              $fbDetail->cdPriceId = $cdPriceId;
              $fbDetail->unitId = $unitId;
              $fbDetail->bQty = $bQty;
              $fbDetail->salePrice = $salePrice;
              $fbDetail->mrp = $mrp;
              $fbDetail->note = $note;
              $fbDetail->settingId = json_encode($settingId);
              $fbDetail->flockId = json_encode($flockId);
              $fbDetail->save();
            }

            return response()->json([
              'message' => 'Chicks Booking created successfully',
              'data' => new ChicksBookingResource($chicks_booking),
            ], 200);
          } catch (\Exception $e) {
            // Handle the exception here
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
          }
    }


    public function show($id)
    {
        $chicks_booking = ChicksBooking::find($id);
        if (!$chicks_booking) {
          return response()->json(['message' => 'Chicks Booking not found'], 404);
        }
        return new ChicksBookingResource($chicks_booking);
    }


    public function update(ChicksBookingRequest $request, string $id)
    {
        try {
            $chicks_booking = ChicksBooking::find($id);

            if (!$chicks_booking) {
                return response()->json(['message' => 'Chicks Booking not found.'], 404);
            }

            // Update the main ChicksBooking fields
            $chicks_booking->dealerId = $request->dealerId;
            $chicks_booking->categoryId = $request->categoryId;
            $chicks_booking->subCategoryId = $request->subCategoryId;
            $chicks_booking->childCategoryId = $request->childCategoryId;
            $chicks_booking->commissionId = $request->commissionId;
            $chicks_booking->bookingPointId = $request->bookingPointId;
            $chicks_booking->chicksPriceId = $request->chicksPriceId;
            $chicks_booking->cZoneId = $request->cZoneId;
            $chicks_booking->bookingPerson = $request->bookingPerson;
            $chicks_booking->bookingType = $request->bookingType;
            $chicks_booking->isBookingMoney = $request->isBookingMoney;
            $chicks_booking->isMultiDelivery = $request->isMultiDelivery;
            $chicks_booking->deliveryDetails = json_encode($request->deliveryDetails);
            $chicks_booking->discount = $request->discount;
            $chicks_booking->discountType = $request->discountType;
            $chicks_booking->advanceAmount = $request->advanceAmount;
            $chicks_booking->totalAmount = $request->totalAmount;
            $chicks_booking->bookingDate = $request->bookingDate;
            $chicks_booking->invoiceDate = $request->invoiceDate;
            $chicks_booking->note = $request->note;
            $chicks_booking->status = 'pending';

            $chicks_booking->update();

            // Update FeedBookingDetails
            $existingDetailIds = $chicks_booking->chicksBookingDetails()->pluck('id')->toArray();

            foreach ($request->input('chicks_bookings', []) as $detail) {
                if (isset($detail['id']) && in_array($detail['id'], $existingDetailIds)) {
                    // Update existing detail
                    $fbDetail = ChicksBookingDetail::find($detail['id']);
                    $fbDetail->pId = $detail['pId'];
                    $fbDetail->cdPriceId = $detail['cdPriceId'];
                    $fbDetail->unitId = $detail['unitId'];
                    $fbDetail->bQty = $detail['bQty'];
                    $fbDetail->salePrice = $detail['salePrice'];
                    $fbDetail->mrp = $detail['mrp'];
                    $fbDetail->note = $detail['note'];
                    $fbDetail->settingId = json_encode($detail['settingId'] ?? []);
                    $fbDetail->flockId = json_encode($detail['flockId'] ?? []);

                    $fbDetail->save();

                    // Remove updated detail ID from the list of existing IDs
                    $existingDetailIds = array_diff($existingDetailIds, [$fbDetail->id]);
                } else {
                    // Create new detail if not exists
                    $fbDetail = new ChicksBookingDetail();
                    $fbDetail->cbId = $chicks_booking->id;
                    $fbDetail->pId = $detail['pId'];
                    $fbDetail->cdPriceId = $detail['cdPriceId'];
                    $fbDetail->unitId = $detail['unitId'];
                    $fbDetail->bQty = $detail['bQty'];
                    $fbDetail->salePrice = $detail['salePrice'];
                    $fbDetail->mrp = $detail['mrp'];
                    $fbDetail->note = $detail['note'];
                    $fbDetail->settingId = json_encode($detail['settingId'] ?? []);
                    $fbDetail->flockId = json_encode($detail['flockId'] ?? []);

                    $fbDetail->save();
                }
            }

            // Delete removed details
            ChicksBookingDetail::whereIn('id', $existingDetailIds)->delete();

            return response()->json([
                'message' => 'Chicks Booking updated successfully',
                'data' => new ChicksBookingResource($chicks_booking),
            ], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function statusUpdate(Request $request, $id)
    {
      $chicks_booking = ChicksBooking::find($id);
      $chicks_booking->status = $request->status;
      $chicks_booking->appBy = auth()->id();

      $chicks_booking->update();
      return response()->json([
        'message' => 'Chicks Booking Status change successfully',
      ], 200);
    }

public function multiStatusUpdate(Request $request)
{
    $request->validate([
        'ids'    => ['required','array','min:1'],
        'ids.*'  => ['integer'],
        'status' => ['required','string','in:pending,approved,declined'],
    ]);

    $ids = collect($request->ids)->unique()->values();

    $foundIds = ChicksBooking::whereIn('id', $ids)->pluck('id');

    $missing = $ids->diff($foundIds);

    if ($missing->isNotEmpty()) {
        return response()->json([
            'status'  => 'error',
            'message' => 'Some ids were not found.',
            'missing_ids' => $missing->values(),
        ], 422);
    }

    $updated = ChicksBooking::whereIn('id', $foundIds)->update([
        'status' => $request->status,
        'appBy'  => auth()->id(),
    ]);

    return response()->json([
        'status'        => 'success',
        'message'       => 'Statuses updated successfully',
        'updated_count' => $updated,
        'status_set'    => $request->status,
        'ids'           => $foundIds,
    ], 200);
}


    public function destroy($id)
    {
        $chicks_booking = ChicksBooking::find($id);
        if (!$chicks_booking) {
          return response()->json(['message' => 'Chicks Booking not found'], 404);
        }
        $chicks_booking->delete();
        return response()->json([
          'message' => 'Chicks Booking deleted successfully',
        ], 200);
     }


     public function getChicksBookList()
     {

         $bookList = ChicksBooking::with(['dealer','bookingPoint'])
             ->where('status', 'approved')
             ->select('id', 'cBookingId', 'dealerId','bookingPointId','invoiceDate')
             ->get();


         $bookList = $bookList->map(function($booking) {
             return [
                 'id' => $booking->id,
                 'cBookingId' => $booking->cBookingId,
                 'dealer' => [
                     'id' => $booking->dealer->id ?? null,
                     'tradeName' => $booking->dealer->tradeName ?? null,
                     'dealerCode' => $booking->dealer->dealerCode ?? null,
                     'zoneName' => $booking->dealer->zone->zoneName ?? null,
                 ],
                 'bookingPoint' => [
                     'id' => $booking->bookingPoint->id ?? null,
                     'name' => $booking->bookingPoint->name ?? null,
                 ],
                 'invoiceDate' => $booking->invoiceDate,

             ];
         });

         return response()->json([
             'data' => $bookList
         ], 200);
     }

    //  public function getProductChicksDailyPrice(Request $request)
    //  {
    //      $pId = $request->input('pId');

    //      if (!$pId) {
    //          return response()->json(['error' => 'Product ID is required'], 400);
    //      }

    //      $dailyPrice = ChicksDailyPrice::where('pId', $pId)
    //          ->where('status', 'approved')
    //          ->orderBy('updated_at', 'desc')
    //          ->first();

    //      if (!$dailyPrice) {
    //          return response()->json(['error' => 'Price not found for the selected product'], 404);
    //      }

    //      return response()->json([
    //          'basePrice' => $dailyPrice->salePrice,
    //          'mrp' => $dailyPrice->mrp
    //      ], 200);
    //  }

    public function getProductChicksDailyPrice(Request $request)
    {
        $pId = $request->input('pId');
        $cZoneId = $request->input('cZoneId');

        // Validate that both pId and cZoneId are present
        if (!$pId || !$cZoneId) {
            return response()->json(['error' => 'Product ID and cZoneId are required'], 400);
        }

        // Find the latest approved daily price for the given product and zone
        $dailyPrice = ChicksDailyPrice::where('pId', $pId)
            ->where('cZoneId', $cZoneId)
            ->where('status', 'approved')
            ->orderBy('updated_at', 'desc')
            ->first();

        // If no price found, return 404 error
        if (!$dailyPrice) {
            return response()->json(['error' => 'Price not found for the selected product and zone'], 404);
        }

        // Get zone name from czones table
        $zoneName = null;
        if ($dailyPrice->cZoneId) {
            $zone = DB::table('chicks_zones')->where('id', $dailyPrice->cZoneId)->first();
            $zoneName = $zone ? $zone->zoneName : null;
        }

        // Return the price data with zone info
        return response()->json([
            'basePrice' => $dailyPrice->salePrice,
            'mrp'       => $dailyPrice->mrp,
            'cZoneId'   => $dailyPrice->cZoneId,
            'zoneName'  => $zoneName,
        ], 200);
    }


    // only sector product qty
    // public function getChicksBookingSummary()
    // {
    //     $baseQuery = DB::table('view_chicks_bookings_summary');

    //     // Sector wise total qty
    //     $sectorWise = $baseQuery
    //         ->select(
    //             'bookingpointname as sectorName',
    //             DB::raw('SUM("bQty") as "sectorTotalQty"')
    //         )
    //         ->groupBy('bookingpointname')
    //         ->get()
    //         ->map(function ($item) {
    //             $item->sectorTotalQty = (float) $item->sectorTotalQty;
    //             return $item;
    //         });

    //     // Product wise total qty
    //     $productWise = $baseQuery
    //         ->select(
    //             'productname',
    //             DB::raw('SUM("bQty") as "productTotalQty"')
    //         )
    //         ->groupBy('productname')
    //         ->get()
    //         ->map(function ($item) {
    //             $item->productTotalQty = (float) $item->productTotalQty;
    //             return $item;
    //         });

    //     // Overall grand total
    //     $grandTotal = (float) $baseQuery->sum('bQty');

    //     return response()->json([
    //         'sectorSummary'  => [
    //             'data'  => $sectorWise,
    //             'total' => $sectorWise->sum('sectorTotalQty')
    //         ],
    //         'productSummary' => [
    //             'data'  => $productWise,
    //             'total' => $productWise->sum('productTotalQty')
    //         ],
    //         'grandTotal'     => $grandTotal
    //     ]);
    // }

    public function getChicksBookingSummary22()
    {
        $baseQuery = DB::table('view_chicks_bookings_summary');

        // Sector wise total qty
        $sectorWise = $baseQuery
            ->select(
                'bookingpointname as sectorName',
                DB::raw('SUM("bQty") as "sectorTotalQty"')
            )
            ->groupBy('bookingpointname')
            ->get()
            ->map(function ($item) {
                $item->sectorTotalQty = (float) $item->sectorTotalQty;
                return $item;
            });

        // Product wise total qty
        $productWise = $baseQuery
            ->select(
                'productname',
                DB::raw('SUM("bQty") as "productTotalQty"')
            )
            ->groupBy('productname')
            ->get()
            ->map(function ($item) {
                $item->productTotalQty = (float) $item->productTotalQty;
                return $item;
            });

        // Overall grand total
        $grandTotal = (float) $baseQuery->sum('bQty');

        // All booking details (other columns from view)
        $allData = $baseQuery
            ->select(
                'id',
                'cbookingid',
                'dealerId',
                'dealername',
                'categoryId',
                'categoryname',
                // 'subCategoryId',
                // 'subcategoryname',
                // 'childCategoryId',
                // 'childcategoryname',
                'commissionId',
                'commissionno',
                'bookingPointId',
                'bookingpointname',
                'chicksPriceId',
                'cZoneId',
                'zonename',
                'bookingPerson',
                'bookingType',
                'isBookingMoney',
                'isMultiDelivery',
                'deliveryDetails',
                'discount',
                'discountType',
                'advanceAmount',
                'totalAmount',
                'bookingDate',
                'invoiceDate',
                'note',
                'crBy',
                'createdbyname',
                'appBy',
                'appbyname',
                'status',
                'detail_id',
                'cbid',
                'productid',
                'productname',
                'sizeOrWeight',
                'shortName',
                'basePrice',
                'cdPriceId',
                'unitId',
                'unitname',
                'settingid',
                'flockid',
                'bQty',
                'salePrice',
                'mrp',
                'detail_note'
            )
            ->get();

        return response()->json([
            'sectorSummary'  => [
                'data'  => $sectorWise,
                'total' => $sectorWise->sum('sectorTotalQty')
            ],
            'productSummary' => [
                'data'  => $productWise,
                'total' => $productWise->sum('productTotalQty')
            ],
            'grandTotal'     => $grandTotal,
            'allData'        => $allData
        ]);
    }

    public function getChicksBookingSummary()
    {
        // fresh query for sector wise
        $sectorWise = DB::table('view_chicks_bookings_summary')
            ->select(
                'bookingpointname as sectorName',
                DB::raw('SUM("bQty") as "sectorTotalQty"')
            )
            ->groupBy('bookingpointname')
            ->get()
            ->map(function ($item) {
                $item->sectorTotalQty = (float) $item->sectorTotalQty;
                return $item;
            });

        // fresh query for product wise
        $productWise = DB::table('view_chicks_bookings_summary')
            ->select(
                'productname',
                DB::raw('SUM("bQty") as "productTotalQty"')
            )
            ->groupBy('productname')
            ->get()
            ->map(function ($item) {
                $item->productTotalQty = (float) $item->productTotalQty;
                return $item;
            });

        // fresh query for grand total
        $grandTotal = (float) DB::table('view_chicks_bookings_summary')->sum('bQty');

        // fresh query for allData
        $allData = DB::table('view_chicks_bookings_summary')
            ->select(
                'id',
                'cbookingid',
                'dealerId',
                'dealername',
                'categoryId',
                'categoryname',
                'commissionId',
                'commissionno',
                'bookingPointId',
                'bookingpointname',
                'chicksPriceId',
                'cZoneId',
                'zonename',
                'bookingPerson',
                'bookingType',
                'isBookingMoney',
                'isMultiDelivery',
                'deliveryDetails',
                'discount',
                'discountType',
                'advanceAmount',
                'totalAmount',
                'bookingDate',
                'invoiceDate',
                'note',
                'crBy',
                'createdbyname',
                'appBy',
                'appbyname',
                'status',
                'detail_id',
                'cbid',
                'productid',
                'productname',
                'sizeOrWeight',
                'shortName',
                'basePrice',
                'cdPriceId',
                'unitId',
                'unitname',
                'settingid',
                'flockid',
                'bQty',
                'salePrice',
                'mrp',
                'detail_note'
            )
            ->get();

        return response()->json([
            'sectorSummary'  => [
                'data'  => $sectorWise,
                'total' => $sectorWise->sum('sectorTotalQty')
            ],
            'productSummary' => [
                'data'  => $productWise,
                'total' => $productWise->sum('productTotalQty')
            ],
            'grandTotal'     => $grandTotal,
            'allData'        => $allData
        ]);
    }

    public function getChicksBookingShortSummary()
    {
        $rows = DB::table('view_chicks_bookings_summary')
            ->select(
                'bookingPointId',
                'bookingpointname',
                'productid',
                'productname',
                DB::raw('SUM("bQty") as "qty"')
            )
            ->groupBy('bookingPointId', 'bookingpointname', 'productid', 'productname')
            ->orderBy('bookingpointname')
            ->orderBy('productname')
            ->get();

        $sectors = [];
        $grandTotal = 0.0;

        foreach ($rows as $r) {
            $sectorId    = (int) $r->bookingPointId;
            $sectorName  = (string) $r->bookingpointname;
            $productId   = (int) $r->productid;
            $productName = (string) $r->productname;
            $qty         = (float) $r->qty;

            if (!isset($sectors[$sectorId])) {
                $sectors[$sectorId] = [
                    'sectorId'       => $sectorId,
                    'sectorName'     => $sectorName,
                    'totalQty'       => 0.0,
                    'productSummary' => [
                        'data'  => [],
                        'total' => 0.0,
                    ],
                ];
            }
            $sectors[$sectorId]['productSummary']['data'][] = [
                'productId'   => $productId,
                'productName' => $productName,
                'totalQty'    => $qty,
            ];

            $sectors[$sectorId]['totalQty'] += $qty;
            $sectors[$sectorId]['productSummary']['total'] += $qty;
            $grandTotal += $qty;
        }


        foreach ($sectors as &$s) {
            usort($s['productSummary']['data'], fn ($a, $b) => strcmp($a['productName'], $b['productName']));
        }
        unset($s);


        $sectorTotal = array_reduce($sectors, fn ($t, $s) => $t + (float) $s['totalQty'], 0.0);

        return response()->json([
            'sectorSummary' => [
                'data'  => array_values($sectors),
                'total' => $sectorTotal,
            ],
            'grandTotal' => $grandTotal,
        ]);
    }



}