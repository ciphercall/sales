<?php

namespace App\Http\Controllers\Api\Integration\Bookings;

use App\Http\Controllers\Controller;
use App\Services\Integration\Bookings\BookingPersonWiseBookingsService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use App\Models\Category;
use App\Models\SubCategory;
use App\Models\ChildCategory;
use App\Models\Sector;
use App\Models\Product;
use App\Models\DailyPrice;
use App\Models\UserManagesSectors;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;
class BookingPersonWiseBookingsController extends Controller
{
    public function __construct(
        private readonly BookingPersonWiseBookingsService $service
    ) {
    }

    /*
     |--------------------------------------------------------------------------
     | GET booking-person-books
     |--------------------------------------------------------------------------
     |
     | Booking Person এবং Date wise Feed/Chicks booking find out
     |
     */

    public function index(Request $request)
    {
        $request->merge([
            'module' => strtolower(
                trim(
                    (string) $request->input(
                        'module',
                        'all'
                    )
                )
            ),

            'fromDate' => $request->input(
                'fromDate',
                Carbon::now()
                    ->startOfMonth()
                    ->format('Y-m-d')
            ),

            'toDate' => $request->input(
                'toDate',
                Carbon::now()->format('Y-m-d')
            ),
        ]);

        $validator = Validator::make(
            $request->all(),
            [
                'module' => [
                    'required',
                    'string',
                    Rule::in([
                        'all',
                        'feed',
                        'chicks',
                    ]),
                ],


                'bookingPerson' => [
                    'nullable',
                    'integer',
                    'min:1',
                ],


                'feedBookingPerson' => [
                    'nullable',
                    'integer',
                    Rule::exists('users', 'id'),
                ],

                'chicksBookingPerson' => [
                    'nullable',
                    'integer',
                    Rule::exists(
                        'sales_employees_flat',
                        'id'
                    ),
                ],

                'fromDate' => [
                    'required',
                    'date_format:Y-m-d',
                ],

                'toDate' => [
                    'required',
                    'date_format:Y-m-d',
                    'after_or_equal:fromDate',
                ],

                'status' => [
                    'nullable',
                    'string',
                    Rule::in([
                        'pending',
                        'approved',
                        'declined',
                    ]),
                ],

                'page' => [
                    'nullable',
                    'integer',
                    'min:1',
                ],

                'perPage' => [
                    'nullable',
                    'integer',
                    'min:1',
                    'max:100',
                ],
            ]
        );

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();

        $module = $validated['module'];

        $feedBookingPerson =
            $validated['feedBookingPerson']
            ?? $validated['bookingPerson']
            ?? null;

        $chicksBookingPerson =
            $validated['chicksBookingPerson']
            ?? $validated['bookingPerson']
            ?? null;

        if (
            $module === 'feed' &&
            !$feedBookingPerson
        ) {
            return response()->json([
                'success' => false,
                'message' =>
                    'Feed booking person is required.',
                'errors' => [
                    'bookingPerson' => [
                        'bookingPerson is required for Feed.',
                    ],
                ],
            ], 422);
        }

        if (
            $module === 'chicks' &&
            !$chicksBookingPerson
        ) {
            return response()->json([
                'success' => false,
                'message' =>
                    'Chicks booking person is required.',
                'errors' => [
                    'bookingPerson' => [
                        'bookingPerson is required for Chicks.',
                    ],
                ],
            ], 422);
        }

        if (
            $module === 'all' &&
            (
                !$feedBookingPerson ||
                !$chicksBookingPerson
            )
        ) {
            return response()->json([
                'success' => false,
                'message' =>
                    'Both booking person IDs are required.',
                'errors' => [
                    'feedBookingPerson' => [
                        'Feed booking person is required.',
                    ],

                    'chicksBookingPerson' => [
                        'Chicks booking person is required.',
                    ],
                ],
            ], 422);
        }

        $validated['feedBookingPerson'] =
            $feedBookingPerson;

        $validated['chicksBookingPerson'] =
            $chicksBookingPerson;

        $validated['page'] = (int) (
            $validated['page'] ?? 1
        );

        $validated['perPage'] = (int) (
            $validated['perPage'] ?? 25
        );

        try {
            return response()->json([
                'success' => true,
                'message' =>
                    'Booking list retrieved successfully.',

                'data' => $this->service->getBookings(
                    $validated
                ),
            ], 200);
        } catch (Throwable $exception) {
            report($exception);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Booking list could not be retrieved.', 500);
        }
    }

    /*
     |--------------------------------------------------------------------------
     | POST booking-person-books
     |--------------------------------------------------------------------------
     */

    public function store(Request $request)
    {
        $module = strtolower(
            trim(
                (string) $request->input('module')
            )
        );

        $request->merge([
            'module' => $module,
        ]);

        /*
         * Feed:
         * bookingPerson = users.id
         *
         * Chicks:
         * bookingPerson = sales_employees_flat.id
         *
         * Both are optional now. The mobile app sends a Sales id only when it
         * could resolve one; when it is absent the service resolves it from
         * bookingPersonEmployeeId, so an officer without a sales account can
         * still post. An id that *is* provided must still exist.
         */
        $bookingPersonExistsRule =
            $module === 'chicks'
                ? Rule::exists(
                    'sales_employees_flat',
                    'id'
                )
                : Rule::exists(
                    'users',
                    'id'
                );

        $rules = [
            'module' => [
                'required',
                'string',
                Rule::in([
                    'feed',
                    'chicks',
                ]),
            ],

            'dealerId' => [
                'required',
                'integer',
                Rule::exists('dealers', 'id'),
            ],

            /*
             * Feed:
             * categoryId -> saleCategoryId
             *
             * Chicks:
             * categoryId -> categoryId
             */
            'categoryId' => [
                'required',
                'integer',
                Rule::exists('categories', 'id'),
            ],

            'subCategoryId' => [
                'required',
                'integer',
                Rule::exists(
                    'sub_categories',
                    'id'
                ),
            ],

            'childCategoryId' => [
                'required',
                'integer',
                Rule::exists(
                    'child_categories',
                    'id'
                ),
            ],

            'commissionId' => [
                'nullable',
                'integer',
                Rule::exists('commissions', 'id'),
            ],

            'bookingPointId' => [
                'required',
                'integer',
                Rule::exists('sectors', 'id'),
            ],

            'bookingPerson' => [
                'nullable',
                'integer',
                $bookingPersonExistsRule,
            ],

            /*
             * The HRM employees.id of the officer posting the booking. Always
             * accepted; used to resolve bookingPerson and to attribute the
             * booking when the officer has no sales account.
             */
            'bookingPersonEmployeeId' => [
                'nullable',
                'integer',
                'min:1',
            ],


            'createdBy' => [
                'nullable',
                'integer',
                Rule::exists('users', 'id'),
            ],

            'bookingType' => [
                'required',
                'string',
                'max:100',
            ],

            'isBookingMoney' => [
                'required',
                'boolean',
            ],

            'discount' => [
                'nullable',
                'numeric',
                'min:0',
            ],

            'discountType' => [
                'nullable',
                'string',
                'max:50',
            ],

            'advanceAmount' => [
                'nullable',
                'numeric',
                'min:0',
            ],

            'totalAmount' => [
                'required',
                'numeric',
                'min:0',
            ],

            'bookingDate' => [
                'required',
                'date_format:Y-m-d',
            ],

            'invoiceDate' => [
                'required',
                'date_format:Y-m-d',
            ],

            'note' => [
                'nullable',
                'string',
            ],

            /*
             |--------------------------------------------------------------------------
             | Chicks header fields
             |--------------------------------------------------------------------------
             */


            'chicksPriceId' => [
                'nullable',
                'integer',
                'min:1',
            ],

            'cZoneId' => [
                Rule::requiredIf(
                    $module === 'chicks'
                ),
                'nullable',
                'integer',
                Rule::exists(
                    'chicks_zones',
                    'id'
                ),
            ],

            'isMultiDelivery' => [
                Rule::requiredIf(
                    $module === 'chicks'
                ),
                'nullable',
                'boolean',
            ],

            'deliveryDetails' => [
                'nullable',
                'array',
            ],

            /*
             |--------------------------------------------------------------------------
             | Booking details
             |--------------------------------------------------------------------------
             */

            'details' => [
                'required',
                'array',
                'min:1',
            ],

            'details.*.productId' => [
                'required',
                'integer',
                Rule::exists('products', 'id'),
            ],

            'details.*.unitId' => [
                'required',
                'integer',
                Rule::exists('units', 'id'),
            ],

            'details.*.qty' => [
                'required',
                'numeric',
                'gt:0',
            ],

            'details.*.price' => [
                'required',
                'numeric',
                'min:0',
            ],

            'details.*.note' => [
                'nullable',
                'string',
            ],

            /*
             |--------------------------------------------------------------------------
             | Chicks detail fields
             |--------------------------------------------------------------------------
             */


            'details.*.cdPriceId' => [
                'nullable',
                'integer',
                'min:1',
            ],

            'details.*.mrp' => [
                Rule::requiredIf(
                    $module === 'chicks'
                ),
                'nullable',
                'numeric',
                'min:0',
            ],

            'details.*.settingIds' => [
                'nullable',
                'array',
            ],

            'details.*.settingIds.*' => [
                'nullable',
                'integer',
            ],

            'details.*.flockIds' => [
                'nullable',
                'array',
            ],

            'details.*.flockIds.*' => [
                'nullable',
                'integer',
            ],
        ];

        $validator = Validator::make(
            $request->all(),
            $rules,
            [
                'module.required' =>
                    'Booking module is required.',

                'module.in' =>
                    'Module must be feed or chicks.',

                'dealerId.required' =>
                    'Dealer is required.',

                'categoryId.required' =>
                    'Category is required.',

                'bookingPointId.required' =>
                    'Booking point is required.',

                'details.required' =>
                    'At least one booking detail is required.',

                'details.min' =>
                    'At least one booking detail is required.',

                'details.*.productId.required' =>
                    'Product is required.',

                'details.*.unitId.required' =>
                    'Unit is required.',

                'details.*.qty.required' =>
                    'Booking quantity is required.',

                'details.*.qty.gt' =>
                    'Booking quantity must be greater than zero.',

                'details.*.price.required' =>
                    'Booking price is required.',

                'cZoneId.required' =>
                    'Chicks zone is required for Chicks booking.',

                'isMultiDelivery.required' =>
                    'Multi-delivery status is required for Chicks booking.',

                'details.*.mrp.required' =>
                    'MRP is required for Chicks booking.',
            ]
        );


        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();


        $creatorId = auth()->id()
            ?? ($validated['createdBy'] ?? null);

        try {
            $booking = $this->service->store(
                $validated,
                $creatorId
                    ? (int) $creatorId
                    : null
            );

            return response()->json([
                'success' => true,

                'message' =>
                    ucfirst($module) .
                    ' booking created successfully.',

                'data' => $booking,
            ], 201);
        } catch (Throwable $exception) {
            report($exception);

            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Booking could not be created.', 500);
        }
    }


    ///////

public function getBookingFormMultiData000(Request $request)
{
    try {
        /*
        |--------------------------------------------------------------------------
        | 1. Category List
        |--------------------------------------------------------------------------
        */

        $categories = Category::query()
            ->where('status', 'active')
            ->select(
                'id',
                'name'
            )
            ->orderBy('name', 'asc')
            ->get();

        /*
        |--------------------------------------------------------------------------
        | 2. Subcategory List
        |--------------------------------------------------------------------------
        */

        $subCategories = SubCategory::query()
            ->where('status', 'active')
            ->select(
                'id',
                'subCategoryName'
            )
            ->orderBy('subCategoryName', 'asc')
            ->get();

        /*
        |--------------------------------------------------------------------------
        | 3. Child Category List
        |--------------------------------------------------------------------------
        */

        $childCategories = ChildCategory::query()
            ->where('status', 'active')
            ->with([
                'subCategory:id,subCategoryName',
            ])
            ->select(
                'id',
                'childCategoryName',
                'subCategoryId'
            )
            ->orderBy('childCategoryName', 'asc')
            ->get()
            ->map(function ($childCategory) {
                return [
                    'id' => $childCategory->id,

                    'childCategoryName' =>
                        $childCategory->childCategoryName,

                    'subCategoryId' =>
                        $childCategory->subCategoryId,

                    'subCategoryName' =>
                        $childCategory->subCategory
                            ?->subCategoryName,
                ];
            })
            ->values();

        /*
        |--------------------------------------------------------------------------
        | Category Mapping
        |--------------------------------------------------------------------------
        */

        $categoryMap = $categories->keyBy('id');

        $subCategoryMap = $subCategories->keyBy('id');

        $childCategoryMap = $childCategories->keyBy('id');

        /*
        |--------------------------------------------------------------------------
        | 4. Sales Point List
        |--------------------------------------------------------------------------
        */

        $userId = auth()->id();

        $sectorIds = collect();

        if ($userId) {
            $sectorIds = UserManagesSectors::query()
                ->where('userId', $userId)
                ->pluck('sectorId')
                ->filter()
                ->unique()
                ->values();
        }

        $salesPointQuery = Sector::approved()
            ->where('isSalesPoint', 1);

        /*
         * User-এর managed sector থাকলে শুধু সেই sector আসবে।
         * Managed sector না থাকলে সব approved sales point আসবে।
         */
        if ($sectorIds->isNotEmpty()) {
            $salesPointQuery->whereIn(
                'id',
                $sectorIds->toArray()
            );
        }

        $salesPoints = $salesPointQuery
            ->select(
                'id',
                'name',
                'isSalesPoint',
                'salesPointName',
                'feedDepotCost',
                'storeType',
                'companyId'
            )
            ->orderBy('salesPointName', 'asc')
            ->get();

        /*
        |--------------------------------------------------------------------------
        | 5. Approved Company List
        |--------------------------------------------------------------------------
        */

        $companyList = Cache::rememberForever(
            'approved_company_list',
            function () {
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
                    ->get();
            }
        );

        /*
        |--------------------------------------------------------------------------
        | 6. All Products Latest Approved Daily Price
        |--------------------------------------------------------------------------
        */

        $latestDailyPrices = DailyPrice::query()
            ->where('status', 'approved')
            ->select(
                'id',
                'productId',
                'currentPrice',
                'updated_at'
            )
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->get()

            /*
             * একই product-এর একাধিক approved price থাকলে
             * সর্বশেষ record রাখা হবে।
             */
            ->unique('productId')
            ->values();

        /*
        |--------------------------------------------------------------------------
        | Product Information
        |--------------------------------------------------------------------------
        */

        $productIds = $latestDailyPrices
            ->pluck('productId')
            ->filter()
            ->unique()
            ->values();

        $products = Product::query()
            ->whereIn('id', $productIds)
            ->select(
                'id',
                'productName',
                'shortName',
                'categoryId',
                'subCategoryId',
                'childCategoryId'
            )
            ->get()
            ->keyBy('id');

        /*
        |--------------------------------------------------------------------------
        | Product Price With Category Information
        |--------------------------------------------------------------------------
        */

        $productDailyPrices = $latestDailyPrices
            ->map(function ($dailyPrice) use (
                $products,
                $categoryMap,
                $subCategoryMap,
                $childCategoryMap
            ) {
                $product = $products->get(
                    $dailyPrice->productId
                );

                $categoryId = $product?->categoryId;
                $subCategoryId = $product?->subCategoryId;
                $childCategoryId = $product?->childCategoryId;

                $category = $categoryMap->get($categoryId);
                $subCategory = $subCategoryMap->get($subCategoryId);
                $childCategory = $childCategoryMap->get($childCategoryId);

                return [
                    'priceId' =>
                        $dailyPrice->id,

                    'productId' =>
                        $dailyPrice->productId,

                    'productName' =>
                        $product?->productName,

                    'shortName' =>
                        $product?->shortName,

                    /*
                     |--------------------------------------------------------------------------
                     | Category
                     |--------------------------------------------------------------------------
                     */

                    'categoryId' =>
                        $categoryId,

                    'categoryName' =>
                        $category?->name,

                    /*
                     |--------------------------------------------------------------------------
                     | Subcategory
                     |--------------------------------------------------------------------------
                     */

                    'subCategoryId' =>
                        $subCategoryId,

                    'subCategoryName' =>
                        $subCategory?->subCategoryName,

                    /*
                     |--------------------------------------------------------------------------
                     | Child Category
                     |--------------------------------------------------------------------------
                     */

                    'childCategoryId' =>
                        $childCategoryId,

                    'childCategoryName' =>
                        data_get(
                            $childCategory,
                            'childCategoryName'
                        ),

                    /*
                     |--------------------------------------------------------------------------
                     | Price
                     |--------------------------------------------------------------------------
                     */

                    'tradePrice' =>
                        (float) $dailyPrice->currentPrice,

                    'updatedAt' =>
                        $dailyPrice->updated_at,
                ];
            })
            ->values();

        /*
        |--------------------------------------------------------------------------
        | Final Response
        |--------------------------------------------------------------------------
        */

        return response()->json([
            'success' => true,

            'message' =>
                'Booking form data retrieved successfully.',

            'data' => [
                'categoryList' =>
                    $categories,

                'subCategoryList' =>
                    $subCategories,

                'childCategoryList' =>
                    $childCategories,

                'salesPointList' =>
                    $salesPoints,

                'companyList' =>
                    $companyList,

                'productDailyPriceList' =>
                    $productDailyPrices,
            ],
        ], 200);
    } catch (Throwable $exception) {
        report($exception);

        return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Booking form data could not be retrieved.', 500);
    }
}

public function getBookingFormMultiData(Request $request)
{
    try {
        $data = $this->service->getBookingFormMultiData(
            auth()->id()
        );

        return response()->json([
            'success' => true,
            'message' =>
                'Booking form data retrieved successfully.',
            'data' => $data,
        ], 200);
    } catch (Throwable $exception) {
        report($exception);

        return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Booking form data could not be retrieved.', 500);
    }
}

}
