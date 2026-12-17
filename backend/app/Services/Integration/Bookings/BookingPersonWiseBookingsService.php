<?php

namespace App\Services\Integration\Bookings;

use App\Models\ChicksBooking;
use App\Models\ChicksBookingDetail;
use App\Models\FeedBooking;
use App\Models\FeedBookingDetails;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use App\Models\Category;
use App\Models\ChildCategory;
use App\Models\DailyPrice;
use App\Models\Product;
use App\Models\Sector;
use App\Models\SubCategory;
use App\Models\UserManagesSectors;
use App\Models\SalesEmployeeFlat;
use App\Models\User;
use App\Models\Commission;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;

class BookingPersonWiseBookingsService
{

    public function store(
        array $data,
        ?int $creatorId = null
    ): array {
        $data['bookingPerson'] =
            $this->resolveBookingPerson($data);

        return DB::transaction(
            function () use (
                $data,
                $creatorId
            ) {
                return match ($data['module']) {
                    'feed' =>
                        $this->storeFeedBooking(
                            $data,
                            $creatorId
                        ),

                    'chicks' =>
                        $this->storeChicksBooking(
                            $data,
                            $creatorId
                        ),

                    default =>
                        throw new InvalidArgumentException(
                            'Invalid booking module.'
                        ),
                };
            },
            3
        );
    }

    /**
     * The Sales id to store as the booking's person.
     *
     * Feed stores users.id, chicks stores sales_employees_flat.id. Mobile sends
     * the HRM employee id for every officer — including ones with no sales
     * account — so when the client could not resolve the Sales id, resolve it
     * here through the employeeId both tables carry. Null when the employee is
     * in neither table: the booking is still created, with the employee id kept
     * in bookingPersonEmployeeId.
     */
    private function resolveBookingPerson(
        array $data
    ): ?int {
        $provided = $data['bookingPerson'] ?? null;
        if (is_numeric($provided) && (int) $provided > 0) {
            return (int) $provided;
        }

        $employeeId = $data['bookingPersonEmployeeId'] ?? null;
        if (! is_numeric($employeeId) || (int) $employeeId <= 0) {
            return null;
        }
        $employeeId = (int) $employeeId;

        if (($data['module'] ?? null) === 'chicks') {
            return SalesEmployeeFlat::where('employeeId', $employeeId)
                ->value('id');
        }

        return User::where('employeeId', $employeeId)
            ->value('id');
    }

    /**
     * Booking Person-wise booking list.
     */
    public function getBookings(
        array $filters
    ): array {
        $module = $filters['module'] ?? 'all';

        $fromDate = $filters['fromDate'];
        $toDate = $filters['toDate'];

        $status = $filters['status'] ?? null;

        $bookings = collect();

        /*
         |--------------------------------------------------------------------------
         | Feed bookings
         |--------------------------------------------------------------------------
         */

        if (
            in_array(
                $module,
                [
                    'all',
                    'feed',
                ],
                true
            )
        ) {
            $feedBookings = FeedBooking::query()
                ->with([
                    'dealer.zone',
                    'saleCategory',
                    'subCategory',
                    'childCategory',
                    'commission',
                    'bookingPoint',
                    'feedBookingDetails.product',
                ])
                ->where(
                    'bookingPerson',
                    $filters['feedBookingPerson']
                )
                ->whereBetween(
                    'bookingDate',
                    [
                        $fromDate,
                        $toDate,
                    ]
                )
                ->when(
                    $status,
                    function ($query) use ($status) {
                        $query->where(
                            'status',
                            $status
                        );
                    }
                )
                ->latest('bookingDate')
                ->latest('id')
                ->get()
                ->map(
                    fn (FeedBooking $booking) =>
                        $this->formatFeedBooking(
                            $booking
                        )
                );

            $bookings = $bookings->concat(
                $feedBookings
            );
        }

        /*
         |--------------------------------------------------------------------------
         | Chicks bookings
         |--------------------------------------------------------------------------
         */

        if (
            in_array(
                $module,
                [
                    'all',
                    'chicks',
                ],
                true
            )
        ) {
            $chicksBookings =
                ChicksBooking::query()
                    ->with([
                        'dealer.zone',
                        'category',
                        'subCategory',
                        'childCategory',
                        'commission',
                        'bookingPoint',
                        'cPrice',
                        'cZone',
                        'employee',
                        'chicksBookingDetails.product',
                    ])
                    ->where(
                        'bookingPerson',
                        $filters[
                            'chicksBookingPerson'
                        ]
                    )
                    ->whereBetween(
                        'bookingDate',
                        [
                            $fromDate,
                            $toDate,
                        ]
                    )
                    ->when(
                        $status,
                        function ($query) use ($status) {
                            $query->where(
                                'status',
                                $status
                            );
                        }
                    )
                    ->latest('bookingDate')
                    ->latest('id')
                    ->get()
                    ->map(
                        fn (ChicksBooking $booking) =>
                            $this->formatChicksBooking(
                                $booking
                            )
                    );

            $bookings = $bookings->concat(
                $chicksBookings
            );
        }

        /*
         * Feed + Chicks  bookingDate descending।
         */
        $bookings = $bookings
            ->sort(
                function (
                    array $first,
                    array $second
                ): int {
                    $dateCompare = strcmp(
                        (string) $second['bookingDate'],
                        (string) $first['bookingDate']
                    );

                    if ($dateCompare !== 0) {
                        return $dateCompare;
                    }

                    return $second['id']
                        <=>
                        $first['id'];
                }
            )
            ->values();

        /*
         |--------------------------------------------------------------------------
         | Pagination
         |--------------------------------------------------------------------------
         */

        $page = max(
            (int) ($filters['page'] ?? 1),
            1
        );

        $perPage = min(
            max(
                (int) (
                    $filters['perPage'] ?? 25
                ),
                1
            ),
            100
        );

        $total = $bookings->count();

        $offset = ($page - 1) * $perPage;

        $paginatedBookings = $bookings
            ->slice(
                $offset,
                $perPage
            )
            ->values();

        return [
            'module' => $module,

            'bookingPersons' => [
                'feed' =>
                    $filters[
                        'feedBookingPerson'
                    ] ?? null,

                'chicks' =>
                    $filters[
                        'chicksBookingPerson'
                    ] ?? null,
            ],

            'fromDate' => $fromDate,
            'toDate' => $toDate,

            'bookings' =>
                $paginatedBookings->all(),

            'meta' => [
                'currentPage' => $page,
                'perPage' => $perPage,
                'total' => $total,

                'from' => $total > 0
                    ? $offset + 1
                    : 0,

                'to' => min(
                    $offset + $perPage,
                    $total
                ),

                'lastPage' => max(
                    (int) ceil(
                        $total / $perPage
                    ),
                    1
                ),
            ],
        ];
    }

    /**
     * Feed booking create.
     */
    private function storeFeedBooking(
        array $data,
        ?int $creatorId
    ): array {
        $booking = new FeedBooking();

        /*
         * bookingId Model boot method
         */

        $booking->dealerId =
            $data['dealerId'];

        $booking->saleCategoryId =
            $data['categoryId'];

        $booking->subCategoryId =
            $data['subCategoryId'];

        $booking->childCategoryId =
            $data['childCategoryId'];

        $booking->commissionId =
            $data['commissionId'] ?? null;

        $booking->bookingPointId =
            $data['bookingPointId'];

        $booking->bookingPerson =
            $data['bookingPerson'] ?? null;

        $booking->bookingPersonEmployeeId =
            $data['bookingPersonEmployeeId'] ?? null;

        $booking->bookingType =
            $data['bookingType'];

        $booking->isBookingMoney =
            (bool) $data['isBookingMoney'];

        $booking->discount =
            $data['discount'] ?? 0;

        $booking->discountType =
            $data['discountType'] ?? null;

        $booking->advanceAmount =
            $data['advanceAmount'] ?? 0;

        $booking->totalAmount =
            $data['totalAmount'];

        $booking->bookingDate =
            $data['bookingDate'];

        $booking->invoiceDate =
            $data['invoiceDate'];

        $booking->note =
            $data['note'] ?? null;


        if ($creatorId !== null) {
            $booking->crBy = $creatorId;
        }

        $booking->status = 'pending';

        $booking->save();

        foreach (
            $data['details'] as $detail
        ) {
            $bookingDetail =
                new FeedBookingDetails();

            $bookingDetail->bookingId =
                $booking->id;

            $bookingDetail->productId =
                $detail['productId'];

            $bookingDetail->unitId =
                $detail['unitId'];

            $bookingDetail->bookingQty =
                $detail['qty'];

            $bookingDetail->bookingPrice =
                $detail['price'];

            $bookingDetail->noteDetails =
                $detail['note'] ?? null;

            $bookingDetail->save();
        }

        $booking->load([
            'dealer.zone',
            'saleCategory',
            'subCategory',
            'childCategory',
            'commission',
            'bookingPoint',
            'feedBookingDetails.product',
        ]);

        return $this->formatFeedBooking(
            $booking
        );
    }

    /**
     * Chicks booking create.
     */
    private function storeChicksBooking(
        array $data,
        ?int $creatorId
    ): array {
        $booking = new ChicksBooking();

        /*
         * cBookingId Model boot method
         */

        $booking->dealerId =
            $data['dealerId'];

        $booking->categoryId =
            $data['categoryId'];

        $booking->subCategoryId =
            $data['subCategoryId'];

        $booking->childCategoryId =
            $data['childCategoryId'];

        $booking->commissionId =
            $data['commissionId'] ?? null;

        $booking->bookingPointId =
            $data['bookingPointId'];

        $booking->chicksPriceId =
            $data['chicksPriceId'] ?? null;

        $booking->cZoneId =
            $data['cZoneId'];

        $booking->bookingPerson =
            $data['bookingPerson'] ?? null;

        $booking->bookingPersonEmployeeId =
            $data['bookingPersonEmployeeId'] ?? null;

        $booking->bookingType =
            $data['bookingType'];

        $booking->isBookingMoney =
            (bool) $data['isBookingMoney'];

        $booking->isMultiDelivery =
            (bool) (
                $data['isMultiDelivery']
                ?? false
            );

        $booking->deliveryDetails =
            json_encode(
                $data['deliveryDetails'] ?? [],
                JSON_UNESCAPED_UNICODE
            );

        $booking->discount =
            $data['discount'] ?? 0;

        $booking->discountType =
            $data['discountType'] ?? null;

        $booking->advanceAmount =
            $data['advanceAmount'] ?? 0;

        $booking->totalAmount =
            $data['totalAmount'];

        $booking->bookingDate =
            $data['bookingDate'];

        $booking->invoiceDate =
            $data['invoiceDate'];

        $booking->note =
            $data['note'] ?? null;

        if ($creatorId !== null) {
            $booking->crBy = $creatorId;
        }

        $booking->status = 'pending';

        $booking->save();

        foreach (
            $data['details'] as $detail
        ) {
            $bookingDetail =
                new ChicksBookingDetail();

            $bookingDetail->cbId =
                $booking->id;

            $bookingDetail->pId =
                $detail['productId'];

            $bookingDetail->cdPriceId =
                $detail['cdPriceId'] ?? null;

            $bookingDetail->unitId =
                $detail['unitId'];

            $bookingDetail->bQty =
                $detail['qty'];

            $bookingDetail->salePrice =
                $detail['price'];

            $bookingDetail->mrp =
                $detail['mrp'];

            $bookingDetail->note =
                $detail['note'] ?? null;

            $bookingDetail->settingId =
                json_encode(
                    $detail['settingIds'] ?? [],
                    JSON_UNESCAPED_UNICODE
                );

            $bookingDetail->flockId =
                json_encode(
                    $detail['flockIds'] ?? [],
                    JSON_UNESCAPED_UNICODE
                );

            $bookingDetail->save();
        }

        $booking->load([
            'dealer.zone',
            'category',
            'subCategory',
            'childCategory',
            'commission',
            'bookingPoint',
            'cPrice',
            'cZone',
            'employee',
            'chicksBookingDetails.product',
        ]);

        return $this->formatChicksBooking(
            $booking
        );
    }

    /**
     * Common Feed response format.
     */
    private function formatFeedBooking(
        FeedBooking $booking
    ): array {
        return [
            'module' => 'feed',

            'id' =>
                (int) $booking->id,

            'bookingNo' =>
                $booking->bookingId,

            'dealer' => [
                'id' =>
                    $booking->dealer?->id,

                'name' =>
                    $booking->dealer?->tradeName,

                'code' =>
                    $booking->dealer?->dealerCode,

                'phone' =>
                    $booking->dealer?->phone,

                'zoneName' =>
                    $booking
                        ->dealer
                        ?->zone
                        ?->zoneName,
            ],

            'category' => [
                'id' =>
                    $booking->saleCategory?->id,

                'name' =>
                    $booking->saleCategory?->name,
            ],

            'subCategory' => [
                'id' =>
                    $booking->subCategory?->id,

                'name' =>
                    $booking
                        ->subCategory
                        ?->subCategoryName,
            ],

            'childCategory' => [
                'id' =>
                    $booking->childCategory?->id,

                'name' =>
                    $booking
                        ->childCategory
                        ?->childCategoryName,
            ],

            'commission' => [
                'id' =>
                    $booking->commission?->id,

                'commissionNo' =>
                    $booking
                        ->commission
                        ?->commissionNo,
            ],

            'bookingPoint' => [
                'id' =>
                    $booking->bookingPoint?->id,

                'name' =>
                    $booking->bookingPoint?->name,
            ],

            'bookingPerson' => [
                'id' =>
                    $booking->bookingPerson,

                'idType' =>
                    'users.id',

                'employeeId' =>
                    $booking->bookingPersonEmployeeId,
            ],

            'bookingType' =>
                $booking->bookingType,

            'isBookingMoney' =>
                (bool) $booking->isBookingMoney,

            'discount' =>
                (float) (
                    $booking->discount ?? 0
                ),

            'discountType' =>
                $booking->discountType,

            'advanceAmount' =>
                (float) (
                    $booking->advanceAmount ?? 0
                ),

            'totalAmount' =>
                (float) (
                    $booking->totalAmount ?? 0
                ),

            'bookingDate' =>
                $booking->bookingDate,

            'invoiceDate' =>
                $booking->invoiceDate,

            'note' =>
                $booking->note,

            'status' =>
                $booking->status,

            'details' =>
                $booking
                    ->feedBookingDetails
                    ->map(
                        function ($detail) {
                            return [
                                'id' =>
                                    (int) $detail->id,

                                'productId' =>
                                    (int) $detail->productId,

                                'productName' =>
                                    $detail
                                        ->product
                                        ?->productName,

                                'unitId' =>
                                    (int) $detail->unitId,

                                'qty' =>
                                    (float) (
                                        $detail->bookingQty
                                        ?? 0
                                    ),

                                'price' =>
                                    (float) (
                                        $detail->bookingPrice
                                        ?? 0
                                    ),

                                'total' =>
                                    round(
                                        (
                                            (float)
                                            $detail->bookingQty
                                        ) *
                                        (
                                            (float)
                                            $detail->bookingPrice
                                        ),
                                        2
                                    ),

                                'note' =>
                                    $detail->noteDetails,
                            ];
                        }
                    )
                    ->values()
                    ->all(),
        ];
    }

    /**
     * Common Chicks response format.
     */
    private function formatChicksBooking(
        ChicksBooking $booking
    ): array {
        return [
            'module' => 'chicks',

            'id' =>
                (int) $booking->id,

            'bookingNo' =>
                $booking->cBookingId,

            'dealer' => [
                'id' =>
                    $booking->dealer?->id,

                'name' =>
                    $booking->dealer?->tradeName,

                'code' =>
                    $booking->dealer?->dealerCode,

                'phone' =>
                    $booking->dealer?->phone,

                'zoneName' =>
                    $booking
                        ->dealer
                        ?->zone
                        ?->zoneName,
            ],

            'category' => [
                'id' =>
                    $booking->category?->id,

                'name' =>
                    $booking->category?->name,
            ],

            'subCategory' => [
                'id' =>
                    $booking->subCategory?->id,

                'name' =>
                    $booking
                        ->subCategory
                        ?->subCategoryName,
            ],

            'childCategory' => [
                'id' =>
                    $booking->childCategory?->id,

                'name' =>
                    $booking
                        ->childCategory
                        ?->childCategoryName,
            ],

            'commission' => [
                'id' =>
                    $booking->commission?->id,

                'commissionNo' =>
                    $booking
                        ->commission
                        ?->commissionNo,
            ],

            'bookingPoint' => [
                'id' =>
                    $booking->bookingPoint?->id,

                'name' =>
                    $booking->bookingPoint?->name,
            ],

            'zone' => [
                'id' =>
                    $booking->cZone?->id,

                'name' =>
                    $booking->cZone?->zoneName,
            ],

            'bookingPerson' => [
                'id' =>
                    $booking->bookingPerson,

                'idType' =>
                    'sales_employees_flat.id',

                'employeeId' =>
                    $booking
                        ->employee
                        ?->employeeId
                        ?? $booking->bookingPersonEmployeeId,

                'employeeName' =>
                    $booking
                        ->employee
                        ?->employeeName,
            ],

            'bookingType' =>
                $booking->bookingType,

            'isBookingMoney' =>
                (bool) $booking->isBookingMoney,

            'isMultiDelivery' =>
                (bool) $booking->isMultiDelivery,

            'deliveryDetails' =>
                $this->decodeJson(
                    $booking->deliveryDetails
                ),

            'discount' =>
                (float) (
                    $booking->discount ?? 0
                ),

            'discountType' =>
                $booking->discountType,

            'advanceAmount' =>
                (float) (
                    $booking->advanceAmount ?? 0
                ),

            'totalAmount' =>
                (float) (
                    $booking->totalAmount ?? 0
                ),

            'bookingDate' =>
                $booking->bookingDate,

            'invoiceDate' =>
                $booking->invoiceDate,

            'note' =>
                $booking->note,

            'status' =>
                $booking->status,

            'details' =>
                $booking
                    ->chicksBookingDetails
                    ->map(
                        function ($detail) {
                            return [
                                'id' =>
                                    (int) $detail->id,

                                'productId' =>
                                    (int) $detail->pId,

                                'productName' =>
                                    $detail
                                        ->product
                                        ?->productName,

                                'cdPriceId' =>
                                    $detail->cdPriceId
                                        ? (int)
                                            $detail->cdPriceId
                                        : null,

                                'unitId' =>
                                    (int) $detail->unitId,

                                'qty' =>
                                    (float) (
                                        $detail->bQty ?? 0
                                    ),

                                'price' =>
                                    (float) (
                                        $detail->salePrice
                                        ?? 0
                                    ),

                                'mrp' =>
                                    (float) (
                                        $detail->mrp ?? 0
                                    ),

                                'total' =>
                                    round(
                                        (
                                            (float)
                                            $detail->bQty
                                        ) *
                                        (
                                            (float)
                                            $detail->salePrice
                                        ),
                                        2
                                    ),

                                'settingIds' =>
                                    $this->decodeJson(
                                        $detail->settingId
                                    ),

                                'flockIds' =>
                                    $this->decodeJson(
                                        $detail->flockId
                                    ),

                                'note' =>
                                    $detail->note,
                            ];
                        }
                    )
                    ->values()
                    ->all(),
        ];
    }

    /**
     * Safely decode JSON data.
     */
    private function decodeJson(
        mixed $value
    ): array {
        if (is_array($value)) {
            return $value;
        }

        if (
            $value === null ||
            $value === ''
        ) {
            return [];
        }

        $decoded = json_decode(
            (string) $value,
            true
        );

        return is_array($decoded)
            ? $decoded
            : [];
    }

    ///////
   /**
 * Feed + Chicks booking form data.
 */
public function getBookingFormMultiData(
    ?int $userId = null
): array {
    /*
    |--------------------------------------------------------------------------
    | Common data
    |--------------------------------------------------------------------------
    */

    $feedFormLists = $this->getFeedFormLists();

    $companyList = $this->getApprovedCompanyList();

    /*
    |--------------------------------------------------------------------------
    | Feed data
    |--------------------------------------------------------------------------
    */

    $feedSalesPointList =
        $this->getFeedSalesPointList();

    $feedProductDailyPriceList =
        $this->getLatestApprovedProductPrices();



    /*
     * getCommissionList
     * getDealerCommissions
     * getDealerCommissionsAmount
     *
     * এই তিনটির data একটি query থেকে তৈরি হবে।
     */
    $feedCommissionData =
        $this->getFeedCommissionData();

    /*
    |--------------------------------------------------------------------------
    | Chicks data
    |--------------------------------------------------------------------------
    */

    $chicksSectorList =
        $this->getChicksSectorList();

    $chicksSectorIds = collect($chicksSectorList)
        ->pluck('id')
        ->filter()
        ->map(fn ($id) => (int) $id)
        ->unique()
        ->values()
        ->all();

    $chicksProductList =
        $this->getAvailableChicksProducts(
            $chicksSectorIds
        );

    /*
    |--------------------------------------------------------------------------
    | Final response
    |--------------------------------------------------------------------------
    */

    return [
        'feed' => [
            'categoryList' =>
                $feedFormLists['categoryList'],

            'subCategoryList' =>
                $feedFormLists['subCategoryList'],

            'childCategoryList' =>
                $feedFormLists['childCategoryList'],

            'companyList' =>
                $companyList,

            'salesPointList' =>
                $feedSalesPointList,

            'productDailyPriceList' =>
                $feedProductDailyPriceList,

            /*
             * Feed commission data
             */
            'commission' =>
                $feedCommissionData,
        ],

        'chicks' => [
            'categoryList' =>
                $feedFormLists['categoryList'],

            'companyList' =>
                $companyList,

            'sectorList' =>
                $chicksSectorList,

            'productList' =>
                $chicksProductList,
        ],
    ];
}
/**
 * Feed category, subcategory and child-category lists.
 */
private function getFeedFormLists(): array
{
    return Cache::remember(
        'booking_form:feed_form_lists:v5',
        now()->addMinutes(30),
        function (): array {
            $categoryList = Category::query()
                ->where('status', 'active')
                ->select(
                    'id',
                    'name'
                )
                ->orderBy('name')
                ->get()
                ->map(function ($category): array {
                    return [
                        'id' => (int) $category->id,
                        'name' => $category->name,
                    ];
                })
                ->values()
                ->all();

            $subCategoryList = SubCategory::query()
                ->where('status', 'active')
                ->select(
                    'id',
                    'subCategoryName'
                )
                ->orderBy('subCategoryName')
                ->get()
                ->map(function ($subCategory): array {
                    return [
                        'id' => (int) $subCategory->id,

                        'subCategoryName' =>
                            $subCategory->subCategoryName,
                    ];
                })
                ->values()
                ->all();

            $childCategoryList = ChildCategory::query()
                ->where('status', 'active')
                ->with([
                    'subCategory:id,subCategoryName',
                ])
                ->select(
                    'id',
                    'childCategoryName',
                    'subCategoryId'
                )
                ->orderBy('childCategoryName')
                ->get()
                ->map(function ($childCategory): array {
                    return [
                        'id' =>
                            (int) $childCategory->id,

                        'childCategoryName' =>
                            $childCategory->childCategoryName,

                        'subCategoryId' =>
                            $childCategory->subCategoryId
                                ? (int) $childCategory->subCategoryId
                                : null,

                        'subCategoryName' =>
                            $childCategory
                                ->subCategory
                                ?->subCategoryName,
                    ];
                })
                ->values()
                ->all();

            return [
                'categoryList' =>
                    $categoryList,

                'subCategoryList' =>
                    $subCategoryList,

                'childCategoryList' =>
                    $childCategoryList,
            ];
        }
    );
}

/**
 * Approved company list.
 */
private function getApprovedCompanyList(): array
{
    return Cache::remember(
        'booking_form:approved_company_list:v5',
        now()->addMinutes(30),
        function (): array {
            return DB::table('companies')
                ->where('status', 'approved')
                ->select(
                    'id',
                    'nameEn',
                    'nameBn',
                    'phone',
                    'mobile'
                )
                ->orderByDesc('id')
                ->get()
                ->map(function ($company): array {
                    return [
                        'id' =>
                            (int) $company->id,

                        'nameEn' =>
                            $company->nameEn,

                        'nameBn' =>
                            $company->nameBn,

                        'phone' =>
                            $company->phone,

                        'mobile' =>
                            $company->mobile,
                    ];
                })
                ->values()
                ->all();
        }
    );
}

/**
 * Feed sales-point list.
 *
 * Previous getSalesPointFilterList:
 * approved + isSalesPoint = 1
 */
private function getFeedSalesPointList(): array
{
    return Cache::remember(
        'booking_form:feed_sales_point_list:v6',
        now()->addMinutes(10),
        function (): array {
            return Sector::approved()
                ->where('isSalesPoint', 1)
                ->select(
                    'id',
                    'sectorCode',
                    'name',
                    'isSalesPoint',
                    'salesPointName',
                    'feedDepotCost',
                    'storeType',
                    'companyId'
                )
                ->orderBy('salesPointName')
                ->get()
                ->map(function ($sector): array {
                    return [
                        'id' =>
                            (int) $sector->id,

                        'sectorCode' =>
                            $sector->sectorCode !== null
                                ? (int) $sector->sectorCode
                                : null,

                        'name' =>
                            $sector->name,

                        'isSalesPoint' =>
                            (bool) $sector->isSalesPoint,

                        'salesPointName' =>
                            $sector->salesPointName,

                        'feedDepotCost' =>
                            (float) (
                                $sector->feedDepotCost ?? 0
                            ),

                        'storeType' =>
                            $sector->storeType,

                        'companyId' =>
                            $sector->companyId
                                ? (int) $sector->companyId
                                : null,
                    ];
                })
                ->values()
                ->all();
        }
    );
}

/**
 * Chicks sector list.
 *
 * Previous getSectorTypeFilterList:
 * approved + sectorType = Chicks
 */
private function getChicksSectorList(): array
{
    return Cache::remember(
        'booking_form:chicks_sector_list:v6',
        now()->addMinutes(10),
        function (): array {
            return Sector::approved()
                ->where('sectorType', 'Chicks')
                ->select(
                    'id',
                    'sectorCode',
                    'name',
                    'feedDepotCost',
                    'storeType',
                    'companyId'
                )
                ->orderBy('name')
                ->get()
                ->map(function ($sector): array {
                    return [
                        'id' =>
                            (int) $sector->id,

                        'sectorCode' =>
                            $sector->sectorCode !== null
                                ? (int) $sector->sectorCode
                                : null,

                        'name' =>
                            $sector->name,

                        'feedDepotCost' =>
                            (float) (
                                $sector->feedDepotCost ?? 0
                            ),

                        'storeType' =>
                            $sector->storeType,

                        'companyId' =>
                            $sector->companyId
                                ? (int) $sector->companyId
                                : null,
                    ];
                })
                ->values()
                ->all();
        }
    );
}

/**
 * Chicks available products for every Chicks sector.
 */
private function getAvailableChicksProducts(
    array $chicksSectorIds
): array {
    if (empty($chicksSectorIds)) {
        return [];
    }

    sort($chicksSectorIds);

    $ninetyDaysAgo = Carbon::now()
        ->subDays(90)
        ->format('Y-m-d');

    $cacheKey = sprintf(
        'booking_form:chicks_products:v5:%s:%s',
        md5(implode(',', $chicksSectorIds)),
        Carbon::now()->format('Y-m-d')
    );

    return Cache::remember(
        $cacheKey,
        now()->addMinutes(2),
        function () use (
            $chicksSectorIds,
            $ninetyDaysAgo
        ): array {
            return DB::table('view_chicks_stocks')
                ->select(
                    'sectorId',
                    'productId',
                    'productname',
                    'shortname',
                    DB::raw(
                        'SUM(closing) as closing_balance'
                    )
                )
                ->whereIn(
                    'sectorId',
                    $chicksSectorIds
                )
                ->whereDate(
                    'stockDate',
                    '>=',
                    $ninetyDaysAgo
                )
                ->groupBy(
                    'sectorId',
                    'productId',
                    'productname',
                    'shortname'
                )
                ->havingRaw(
                    'SUM(closing) > 0'
                )
                ->orderBy('sectorId')
                ->orderBy('productname')
                ->orderBy('shortname')
                ->get()
                ->map(function ($stock): array {
                    return [
                        'sectorId' =>
                            (int) $stock->sectorId,

                        'productId' =>
                            (int) $stock->productId,

                        'productName' =>
                            $stock->productname,

                        'shortName' =>
                            $stock->shortname,

                        'closingBalance' =>
                            (float) $stock->closing_balance,
                    ];
                })
                ->values()
                ->all();
        }
    );
}

/**
 * Feed products latest approved daily prices.
 *
 * PostgreSQL optimized:
 * every product-এর latest approved price only.
 */
private function getLatestApprovedProductPrices(): array
{
    return Cache::remember(
        'booking_form:latest_daily_prices:v5',
        now()->addMinutes(2),
        function (): array {
            $dailyPriceTable =
                (new DailyPrice())->getTable();

            $productTable =
                (new Product())->getTable();

            $categoryTable =
                (new Category())->getTable();

            $subCategoryTable =
                (new SubCategory())->getTable();

            $childCategoryTable =
                (new ChildCategory())->getTable();

            $latestPriceSubQuery = DB::table(
                $dailyPriceTable . ' as dp'
            )
                ->selectRaw('
                    DISTINCT ON (dp."productId")
                    dp.id AS price_id,
                    dp."productId" AS product_id,
                    dp."currentPrice" AS trade_price,
                    dp.updated_at AS updated_at
                ')
                ->where('dp.status', 'approved')
                ->orderBy('dp.productId')
                ->orderByDesc('dp.updated_at')
                ->orderByDesc('dp.id');

            $rows = DB::query()
                ->fromSub(
                    $latestPriceSubQuery,
                    'latest_price'
                )
                ->join(
                    $productTable . ' as product',
                    'product.id',
                    '=',
                    'latest_price.product_id'
                )
                ->leftJoin(
                    $categoryTable . ' as category',
                    'category.id',
                    '=',
                    'product.categoryId'
                )
                ->leftJoin(
                    $subCategoryTable . ' as sub_category',
                    'sub_category.id',
                    '=',
                    'product.subCategoryId'
                )
                ->leftJoin(
                    $childCategoryTable . ' as child_category',
                    'child_category.id',
                    '=',
                    'product.childCategoryId'
                )
                ->select(
                    'latest_price.price_id',
                    'latest_price.product_id',
                    'latest_price.trade_price',
                    'latest_price.updated_at',

                    'product.productName as product_name',
                    'product.shortName as short_name',

                    'product.categoryId as category_id',
                    'category.name as category_name',

                    'product.subCategoryId as sub_category_id',
                    'sub_category.subCategoryName as sub_category_name',

                    'product.childCategoryId as child_category_id',
                    'child_category.childCategoryName as child_category_name'
                )
                ->orderBy('product.productName')
                ->get();

            return $rows
                ->map(function ($row): array {
                    return [
                        'priceId' =>
                            (int) $row->price_id,

                        'productId' =>
                            (int) $row->product_id,

                        'productName' =>
                            $row->product_name,

                        'shortName' =>
                            $row->short_name,

                        'categoryId' =>
                            $row->category_id !== null
                                ? (int) $row->category_id
                                : null,

                        'categoryName' =>
                            $row->category_name,

                        'subCategoryId' =>
                            $row->sub_category_id !== null
                                ? (int) $row->sub_category_id
                                : null,

                        'subCategoryName' =>
                            $row->sub_category_name,

                        'childCategoryId' =>
                            $row->child_category_id !== null
                                ? (int) $row->child_category_id
                                : null,

                        'childCategoryName' =>
                            $row->child_category_name,

                        'tradePrice' =>
                            (float) $row->trade_price,

                        'updatedAt' =>
                            $row->updated_at,
                    ];
                })
                ->values()
                ->all();
        }
    );
}
/**
 * Feed commission form data.
 *
 * Equivalent data:
 * 1. getCommissionList
 * 2. getDealerCommissions
 * 3. getDealerCommissionsAmount
 *
 * সব data একটি Commission query থেকে তৈরি করা হচ্ছে।
 */
private function getFeedCommissionData(): array
{
    return Cache::remember(
        'booking_form:feed_commission_data:v1',
        now()->addMinutes(10),
        function (): array {
            /*
            |--------------------------------------------------------------------------
            | Single optimized query
            |--------------------------------------------------------------------------
            */

            $commissions = Commission::query()
                ->where('status', 'approved')
                ->select(
                    'id',
                    'commissionNo',
                    'dealerId'
                )
                ->with([
                    'dealer:id,tradeName,dealerCode',

                    /*
                     * commissionProducts-এর সব প্রয়োজনীয় field
                     * এবং product-এর selected fields eager-load হবে।
                     */
                    'commissionProducts.product:id,productName,shortName,basePrice',
                ])
                ->orderBy('dealerId')
                ->orderByDesc('id')
                ->get();

            /*
            |--------------------------------------------------------------------------
            | 1. Commission list
            |--------------------------------------------------------------------------
            */

            $commissionList = $commissions
                ->map(function ($commission): array {
                    return [
                        'id' =>
                            (int) $commission->id,

                        'commissionNo' =>
                            $commission->commissionNo,

                        'dealerId' =>
                            $commission->dealerId
                                ? (int) $commission->dealerId
                                : null,

                        'dealer' => [
                            'id' =>
                                $commission->dealer?->id
                                    ? (int) $commission
                                        ->dealer
                                        ->id
                                    : null,

                            'tradeName' =>
                                $commission
                                    ->dealer
                                    ?->tradeName,

                            'dealerCode' =>
                                $commission
                                    ->dealer
                                    ?->dealerCode,
                        ],
                    ];
                })
                ->values()
                ->all();

            /*
            |--------------------------------------------------------------------------
            | Dealer-wise temporary collections
            |--------------------------------------------------------------------------
            */

            $dealerCommissions = [];

            $dealerCommissionsAmount = [];

            /*
             * Commission orderByDesc(id), তাই একই dealer/product-এর
             * একাধিক record থাকলে latest commission record আগে পাওয়া যাবে।
             */
            foreach ($commissions as $commission) {
                $dealerId = (int) $commission->dealerId;

                if ($dealerId <= 0) {
                    continue;
                }

                /*
                |--------------------------------------------------------------------------
                | Initialize dealer group
                |--------------------------------------------------------------------------
                */

                if (!isset($dealerCommissions[$dealerId])) {
                    $dealerCommissions[$dealerId] = [
                        'dealerId' =>
                            $dealerId,

                        'dealer' => [
                            'id' =>
                                $commission->dealer?->id
                                    ? (int) $commission
                                        ->dealer
                                        ->id
                                    : null,

                            'tradeName' =>
                                $commission
                                    ->dealer
                                    ?->tradeName,

                            'dealerCode' =>
                                $commission
                                    ->dealer
                                    ?->dealerCode,
                        ],

                        /*
                         * Temporary productId keyed array
                         */
                        'products' => [],
                    ];
                }

                if (
                    !isset(
                        $dealerCommissionsAmount[$dealerId]
                    )
                ) {
                    $dealerCommissionsAmount[$dealerId] = [
                        'dealerId' =>
                            $dealerId,

                        'dealer' => [
                            'id' =>
                                $commission->dealer?->id
                                    ? (int) $commission
                                        ->dealer
                                        ->id
                                    : null,

                            'tradeName' =>
                                $commission
                                    ->dealer
                                    ?->tradeName,

                            'dealerCode' =>
                                $commission
                                    ->dealer
                                    ?->dealerCode,
                        ],

                        /*
                         * Temporary productId keyed array
                         */
                        'products' => [],
                    ];
                }

                /*
                |--------------------------------------------------------------------------
                | Commission products
                |--------------------------------------------------------------------------
                */

                foreach (
                    $commission->commissionProducts
                    as $commissionProduct
                ) {
                    $productId =
                        (int) $commissionProduct->productId;

                    if ($productId <= 0) {
                        continue;
                    }

                    /*
                     * Latest commission product আগে নেওয়া হয়েছে।
                     * একই dealer/product আবার পাওয়া গেলে skip।
                     */
                    if (
                        isset(
                            $dealerCommissions[$dealerId]
                                ['products']
                                [$productId]
                        )
                    ) {
                        continue;
                    }

                    /*
                    |--------------------------------------------------------------------------
                    | Numeric values
                    |--------------------------------------------------------------------------
                    */

                    $originalBasePrice = (float) (
                        $commissionProduct
                            ->product
                            ?->basePrice
                        ?? 0
                    );

                    $commissionPercentage = (float) (
                        $commissionProduct
                            ->generalCommissionPercentagePerBag
                        ?? 0
                    );

                    $commissionAmount =
                        (
                            $originalBasePrice *
                            $commissionPercentage
                        ) / 100;

                    $cashIncentivePerBag = (float) (
                        $commissionProduct
                            ->cashIncentivePerBag
                        ?? 0
                    );

                    $monthlyTargetCash = (float) (
                        $commissionProduct
                            ->monthlyTargetPerBagCashAmount
                        ?? 0
                    );

                    $yearlyTargetCash = (float) (
                        $commissionProduct
                            ->yearlyTargetPerBagCashAmount
                        ?? 0
                    );

                    $specialTargetCash = (float) (
                        $commissionProduct
                            ->specialTargetPerBagCashAmount
                        ?? 0
                    );

                    $transportDiscount = (float) (
                        $commissionProduct
                            ->perBagTransportDiscountAmount
                        ?? 0
                    );

                    $incentiveCashBack = (float) (
                        $commissionProduct
                            ->incentiveCashBack
                        ?? 0
                    );

                    /*
                     * Existing formula preserved:
                     *
                     * (basePrice + incentiveCashBack)
                     * -
                     * (
                     *   general commission amount
                     *   + cash incentive
                     *   + monthly target cash
                     *   + yearly target cash
                     *   + special target cash
                     *   + transport discount
                     * )
                     */
                    $calculatedBasePrice =
                        (
                            $originalBasePrice +
                            $incentiveCashBack
                        )
                        -
                        (
                            $commissionAmount +
                            $cashIncentivePerBag +
                            $monthlyTargetCash +
                            $yearlyTargetCash +
                            $specialTargetCash +
                            $transportDiscount
                        );

                    /*
                    |--------------------------------------------------------------------------
                    | Common product data
                    |--------------------------------------------------------------------------
                    */

                    $commonProductData = [
                        'commissionId' =>
                            (int) $commission->id,

                        'commissionNo' =>
                            $commission->commissionNo,

                        'productId' =>
                            $productId,

                        'productName' =>
                            $commissionProduct
                                ->product
                                ?->shortName
                            ?? 'N/A',

                        'fullProductName' =>
                            $commissionProduct
                                ->product
                                ?->productName
                            ?? 'N/A',

                        /*
                         * Formula result
                         */
                        'basePrice' =>
                            round(
                                $calculatedBasePrice,
                                2
                            ),

                        /*
                         * Original product base price
                         */
                        'originalBasePrice' =>
                            round(
                                $originalBasePrice,
                                2
                            ),

                        'generalCommissionPercentagePerBag' =>
                            $commissionPercentage,

                        'commissionAmount' =>
                            round(
                                $commissionAmount,
                                2
                            ),

                        'cashIncentivePerBag' =>
                            $cashIncentivePerBag,

                        'monthlyTargetQuantity' =>
                            (float) (
                                $commissionProduct
                                    ->monthlyTargetQuantity
                                ?? 0
                            ),

                        'monthlyTargetPerBagCashAmount' =>
                            $monthlyTargetCash,

                        'yearlyTargetQuantity' =>
                            (float) (
                                $commissionProduct
                                    ->yearlyTargetQuantity
                                ?? 0
                            ),

                        'yearlyTargetPerBagCashAmount' =>
                            $yearlyTargetCash,

                        'perBagTransportDiscountAmount' =>
                            $transportDiscount,

                        'specialTargetQuantity' =>
                            (float) (
                                $commissionProduct
                                    ->specialTargetQuantity
                                ?? 0
                            ),

                        'specialTargetPerBagCashAmount' =>
                            $specialTargetCash,

                        'incentiveCashBack' =>
                            $incentiveCashBack,

                        'currentProductAmount' =>
                            (float) (
                                $commissionProduct
                                    ->currentProductAmount
                                ?? 0
                            ),
                    ];

                    /*
                    |--------------------------------------------------------------------------
                    | getDealerCommissions equivalent
                    |--------------------------------------------------------------------------
                    */

                    $dealerCommissions[$dealerId]
                        ['products']
                        [$productId] =
                            $commonProductData;

                    /*
                    |--------------------------------------------------------------------------
                    | getDealerCommissionsAmount equivalent
                    |--------------------------------------------------------------------------
                    */

                    $dealerCommissionsAmount[$dealerId]
                        ['products']
                        [$productId] = array_merge(
                            $commonProductData,
                            [
                                'generalCommissionPercentagePerBagA' =>
                                    round(
                                        $commissionAmount,
                                        2
                                    )
                                    . ' ('
                                    . $commissionPercentage
                                    . '%)',
                            ]
                        );
                }
            }

            /*
            |--------------------------------------------------------------------------
            | Sort and format dealerCommissions
            |--------------------------------------------------------------------------
            */

            $formattedDealerCommissions = collect(
                $dealerCommissions
            )
                ->map(function (array $dealerData): array {
                    $products = collect(
                        $dealerData['products']
                    )
                        ->sortBy('productId')
                        ->values()
                        ->map(
                            function (
                                array $product,
                                int $index
                            ): array {
                                /*
                                 * Existing API-এর sequential id।
                                 */
                                return array_merge(
                                    [
                                        'id' =>
                                            $index + 1,
                                    ],
                                    $product
                                );
                            }
                        )
                        ->all();

                    $dealerData['products'] = $products;

                    return $dealerData;
                })
                ->sortBy('dealerId')
                ->values()
                ->all();

            /*
            |--------------------------------------------------------------------------
            | Sort and format dealerCommissionsAmount
            |--------------------------------------------------------------------------
            */

            $formattedDealerCommissionsAmount = collect(
                $dealerCommissionsAmount
            )
                ->map(function (array $dealerData): array {
                    $products = collect(
                        $dealerData['products']
                    )
                        ->sortBy('productId')
                        ->values()
                        ->map(
                            function (
                                array $product,
                                int $index
                            ): array {
                                return array_merge(
                                    [
                                        'id' =>
                                            $index + 1,
                                    ],
                                    $product
                                );
                            }
                        )
                        ->all();

                    $dealerData['products'] = $products;

                    return $dealerData;
                })
                ->sortBy('dealerId')
                ->values()
                ->all();

            /*
            |--------------------------------------------------------------------------
            | Final commission response
            |--------------------------------------------------------------------------
            */

            return [
                /*
                 * getCommissionList equivalent
                 */
                'commissionList' =>
                    $commissionList,

                /*
                 * getDealerCommissions equivalent
                 *
                 * Frontend:
                 * dealerCommissions.find(
                 *   item => item.dealerId === selectedDealerId
                 * )
                 */
                'dealerCommissions' =>
                    $formattedDealerCommissions,

                /*
                 * getDealerCommissionsAmount equivalent
                 */
                'dealerCommissionsAmount' =>
                    $formattedDealerCommissionsAmount,
            ];
        }
    );
}

}
