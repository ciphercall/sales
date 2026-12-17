<?php

use App\Http\Controllers\Api\Accounts\BalanceSheetController;
use App\Http\Controllers\Api\Accounts\TrialBalanceController;
use App\Http\Controllers\Api\Chicks\ChicksSaleController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\UserEmployeeSyncController;
use App\Http\Controllers\SalesEmployeeFlatController;
use App\Http\Controllers\Api\EggTender\EggTenderController;
use App\Http\Controllers\Api\EggTender\EggBidController;
use App\Http\Controllers\Api\EggTender\EggMessageController;



use App\Http\Controllers\Api\{
    AccountClassController,
    AccountDashboardController,
    AccountGroupController,
    AccountLedgerNameController,
    AccountSubGroupController,
    AllViewController,
    BankListController,
    CategoryController,
    ChildCategoryController,
    CompanyController,
    DailyPriceController,
    DailyPriceHistoryController,
    DepartmentController,
    DesignationController,
    EmployeeController,
    LocationController,
    RegisterController,
    SectorController,
    UserController,
    UserActivityController,
    LogActivityController,
    QuantityTypeController,
    DealerController,
    DiscountLedgerController,
    FarmEggStockController,
    PaymentTypeController,
    ProductController,
    SalesAddressMapController,
    SalesBookingController,
    SalesDraftController,
    SalesHasPaymentsController,
    SalesOrderController,
    SpEggStockController,
    SubCategoryController,
    UnitController,
    ZoneController,
    StockAdjustmentController,
    AuditLogController,
    BankLedgerController,
    BankTransferInfoController,
    CompanyLedgerController,
    EggTransferController,
    EpLedgerController,
    FarmEggProductionController,
    NotificationController,
    LedgerController,
    InventoryController,
    SalesLogController,
    TransportLogController,
    ProductTypeController,
    SalesEndpointController,
    // Added new controllers
    ReturnLogController,
    SalesReturnController,
    TransportOrderController,
    EggReceiveController,
    EggStockAdjustmentController,
    EggStockController,
    FlockController,
    JournalEntryController,
    LedgerReportController,
    PaymentReceiveInfoController,
    SendSmsController,
    JournalEntry\DebitVoucherController,
    PaymentPayableController,
    CommissionController,
    DealerOverviewController,
    DealerViewController,
    EmpManageGroupController,
    EmpSalesGroupController,
    SmsController,
    PaymentReceiveReportController,
    TrImageController,
    WeightTransactionController,
    WCustomerController,
    WMaterialController,
    WVendorController
};
use App\Http\Controllers\Api\Chicks\BreedController;
use App\Http\Controllers\Api\Chicks\ChicksBookingController;
use App\Http\Controllers\Api\Chicks\ChicksDailyPriceController;
use App\Http\Controllers\Api\Chicks\ChicksDailyPriceHistoryController;
use App\Http\Controllers\Api\Chicks\ChicksFarmProductionController;
use App\Http\Controllers\Api\Chicks\ChicksPriceController;
use App\Http\Controllers\Api\Chicks\ChicksProductionLedgerController;
use App\Http\Controllers\Api\Chicks\ChicksSaleReturnController;
use App\Http\Controllers\Api\Chicks\ChicksStockAdjustmentController;
use App\Http\Controllers\Api\Chicks\ChicksStockController;
use App\Http\Controllers\Api\Chicks\ChicksZoneController;
use App\Http\Controllers\Api\Chicks\DeliveryController;
use App\Http\Controllers\Api\Chicks\DriverController;
use App\Http\Controllers\Api\Chicks\RouteController;
use App\Http\Controllers\Api\Chicks\SettingProductionController;
use App\Http\Controllers\Api\Chicks\VehicleController;
use App\Http\Controllers\Api\DashboardReports\AccountDashboardReportController;
use App\Http\Controllers\Api\DashboardReports\ChicksSalesDashboardReportController;
use App\Http\Controllers\Api\DashboardReports\CullBirdSalesDashboardReportController;
use App\Http\Controllers\Api\DashboardReports\EggSalesDashboardReportController;
use App\Http\Controllers\Api\DashboardReports\FeedSalesDashboardReportController;
use App\Http\Controllers\Api\DashboardReports\FertilizerSalesDashboardReportController;
use App\Http\Controllers\Api\DashboardReports\LiveBirdSalesDashboardReportController;
use App\Http\Controllers\Api\Feed\FeedBookingController;
use App\Http\Controllers\Api\Feed\FeedDeliveryController;
use App\Http\Controllers\Api\Feed\FeedDraftController;
use App\Http\Controllers\Api\Feed\FeedFarmProductionController;
use App\Http\Controllers\Api\Feed\FeedOrderController;
use App\Http\Controllers\Api\Feed\FeedProductionLedgerController;
use App\Http\Controllers\Api\Feed\FeedReceiveController;
use App\Http\Controllers\Api\Feed\FeedSalesReturnController;
use App\Http\Controllers\Api\Feed\FeedStockAdjustmentController;
use App\Http\Controllers\Api\Feed\FeedStockController;
use App\Http\Controllers\Api\Feed\FeedTransferController;
use App\Http\Controllers\Api\Feed\LabourInfoController;
use App\Http\Controllers\Api\Feed\LabourDetailController;
use App\Http\Controllers\Api\Feed\LabourPaymentController;
use App\Http\Controllers\Api\Feed\FeedReportController;
use App\Http\Controllers\Api\Feed\FeedSalesSummeryController;
use App\Http\Controllers\Api\Integration\Bookings\BookingPersonWiseBookingsController;
use App\Http\Controllers\Api\Integration\Labours\LabourDataController;
use App\Http\Controllers\Api\Integration\Payments\AuthWisePaymentController;
use App\Http\Controllers\Api\Integration\Pos\IntegrationFeedPosController;
use App\Http\Controllers\Api\Integration\Sales\SalesPersonWiseSalesController;
use App\Http\Controllers\Api\Integration\Transactions\TransactionController;
use App\Http\Controllers\Api\Integration\WeightTransactions\NewWeightTransactionController;
use App\Http\Controllers\Api\Integration\WeightTransactions\TransactionImageController;
use App\Http\Controllers\Api\LiveBird\LbFarmProductionController;
use App\Http\Controllers\Api\LiveBird\LbOrderController;
use App\Http\Controllers\Api\LiveBird\LbProductionLedgerController;
use App\Http\Controllers\Api\LiveBird\LbReceiveController;
use App\Http\Controllers\Api\LiveBird\LbSalesReturnController;
use App\Http\Controllers\Api\LiveBird\LbStockController;
use App\Http\Controllers\Api\LiveBird\LbTransferController;
use App\Http\Controllers\Api\OrderDeliveryController;
use App\Http\Controllers\Api\Report\ChicksDealerRunningBalanceSyncController;
use App\Http\Controllers\Api\Report\ChicksDealerSaleReportController;
use App\Http\Controllers\Api\Report\CullBirdDealerSaleReportController;
use App\Http\Controllers\Api\Report\EggDealerRunningBalanceSyncController;
use App\Http\Controllers\Api\Report\EggDealerSaleReportController;
use App\Http\Controllers\Api\Report\EmployeeSalesDashboardController;
use App\Http\Controllers\Api\Report\FeedDealerCommissionSummaryController;
use App\Http\Controllers\Api\Report\FeedDealerRunningBalanceSyncController;
use App\Http\Controllers\Api\Report\FertilizerDealerRunningBalanceSyncController;
use App\Http\Controllers\Api\Report\FertilizerDealerSaleReportController;
use App\Http\Controllers\Api\Report\LiveBirdDealerSaleReportController;
use App\Http\Controllers\Api\Report\SalesPerformanceReportController;
use App\Http\Controllers\Api\Report\SalesSummaryReportController;
use App\Http\Controllers\Api\Report\SalesTargetPlanController;
use App\Http\Controllers\Api\SCM\PublicLabourDetailController;
use App\Http\Controllers\Api\SCM\SalesToScmController;
use App\Http\Controllers\Api\SCM\SalesToScmReportController;
use App\Http\Controllers\Api\Tally\TallyAccountsHeadController;
use App\Http\Controllers\Api\Tally\TallyChicksSalesController;
use App\Http\Controllers\Api\Tally\TallyCullBirdSalesController;
use App\Http\Controllers\Api\Tally\TallyEggSalesController;
use App\Http\Controllers\Api\Tally\TallyFeedSalesController;
use App\Http\Controllers\Api\Tally\TallyFertilizerSalesController;
use App\Http\Controllers\Api\Tally\TallyLiveBirdSalesController;
use App\Http\Controllers\Api\Tally\TallyTransactionController;
use App\Http\Controllers\Api\ExpenditureVoucherController;
use App\Http\Controllers\Api\Report\FeedZoneWiseReportController;
use App\Http\Controllers\Api\SuspenseSettlement\SuspenseIssueController;
use App\Http\Controllers\Api\SuspenseSettlement\SuspenseSettlementController;
use App\Services\SalesEmployeeSyncService;
use Illuminate\Http\Request;
use App\Services\SettingsProductionSyncService;
use App\Http\Controllers\Api\Report\OfficerWiseFeedTargetController;
use App\Http\Controllers\Api\Report\OfficerWiseFeedSalesController;
use App\Http\Controllers\Api\Public\PublicFeedPosController;
use App\Http\Controllers\Api\LiveBird\LbStockAdjustmentController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/
/*
|--------------------------------------------------------------------------
| Fleet health probe
|--------------------------------------------------------------------------
|
| Unauthenticated and database-free: the on-demand fleet registry polls
| http://127.0.0.1:8104/api/health (nginx -> php-fpm) and expects exactly 200.
| Keep it outside the jwt.verify group and free of queries so it stays a
| liveness signal and never becomes a readiness failure.
|
*/
Route::get('/health', fn () => response()->json(['ok' => true]));

/////////////////////////////////////Integration Sales Route /////////////////////////////////

Route::get('/sales-person-sales/{salesPersonId}', [SalesPersonWiseSalesController::class, 'show'])->name('sales-person-sales.show');
Route::post('/sales-person-sales', [SalesPersonWiseSalesController::class, 'store']);

Route::get('/auth-wise-payments/{employeeId}', [AuthWisePaymentController::class, 'show',])->name('authWisePayments.show');
Route::post('/auth-wise-payments', [AuthWisePaymentController::class, 'store']);

Route::get('/booking-person-books', [BookingPersonWiseBookingsController::class, 'index',]);
Route::post('/booking-person-books', [BookingPersonWiseBookingsController::class, 'store']);
Route::get('/booking-person-books/form-data', [BookingPersonWiseBookingsController::class, 'getBookingFormMultiData',]);

Route::get('/payment-setup-data', [AuthWisePaymentController::class, 'getPaymentSetupData',])->name('paymentSetupData');
Route::get('/all-dealer-lists', [AuthWisePaymentController::class, 'getAllDealerLists',])->name('allDealerLists');

Route::get('/get-labour-info-data', [LabourDataController::class, 'getLabourInfoData'])->name('getLabourInfoData');

Route::get('/get-zone', [ZoneController::class, 'getZone']);
Route::get('/get-c-zone', [ChicksZoneController::class, 'getCZones']);
Route::get('/get-wastage-dealer-list', [DealerController::class, 'getWastageDealerList'])->name('getWastageDealerList');


/////////////////////////////////////Weight Scale Route //////////////
// ðŸ“ Create (store)
Route::post('/storeweight-transactions', [WeightTransactionController::class, 'store']);

// ðŸ“‹ Read all (index)
Route::get('/getweight-transactions', [WeightTransactionController::class, 'index']);

// ðŸ” Read one (show)
Route::get('/weight-transactions/{id}', [WeightTransactionController::class, 'show']);

// âœï¸ Update one
Route::put('/updateweight-transactions/{id}', [WeightTransactionController::class, 'update']);

// ðŸ—‘ï¸ Delete one
Route::delete('/weight-transactions/{id}', [WeightTransactionController::class, 'destroy']);
Route::apiResource('w-customer', WCustomerController::class);
Route::apiResource('w-material', WMaterialController::class);
Route::apiResource('w-vendor', WVendorController::class);
Route::get('/dealer-view-all', [AllViewController::class, 'dealerAllView']);
Route::get('/sector-view-all', [AllViewController::class, 'sectorAllView']);
Route::get('/productType', [AllViewController::class, 'productType']);

Route::get('/get-live-cull-b-deal-list', [DealerController::class, 'getLiveCullBirdDealList'])->name('getLiveCullBirdDealList');
Route::get('/get-material-product-list', [ProductController::class, 'getMaterialProductList']);
Route::get('/get-vendor-list', [ProductController::class, 'getVendorList']);
Route::get('/get-farm-sectors', [SectorController::class, 'getFarmSectorList']);
Route::get('/get-payment-list', [PaymentTypeController::class, 'getPaymentProductType']);
Route::get('/get-weight-transaction-list', [NewWeightTransactionController::class, 'getWeightTransactionList']);
Route::get('/public/sectors', [SectorController::class, 'publicIndex']);
Route::get('/public/dealers', [DealerController::class, 'publicIndex']);

// Public POS (invoice/challan) data for the attendance mobile app â€” no auth by design.
Route::prefix('public')->group(function () {
    Route::get('/feed-order-sectors', [PublicFeedPosController::class, 'sectors']);
    Route::get('/feed-order-categories', [PublicFeedPosController::class, 'categories']);
    Route::get('/feed-orders/pos', [PublicFeedPosController::class, 'orders']);
    Route::get('/feed-orders/pos/{id}', [PublicFeedPosController::class, 'show']);
});

///
// Scoped POS data for the attendance mobile app. Called only by HRM with a
// shared token: HRM derives the caller's sales scope from the mobile user's HR
// record and forwards it. See docs/INTEGRATION_POS_API.md.
Route::prefix('integration')->middleware('sales.integration')->group(function () {
    Route::get('/feed-order-sectors', [IntegrationFeedPosController::class, 'sectors']);
    Route::get('/feed-order-categories', [IntegrationFeedPosController::class, 'categories']);
    Route::get('/feed-orders/persons', [IntegrationFeedPosController::class, 'persons']);
    Route::get('/feed-orders/person/{employeeId}/sales', [IntegrationFeedPosController::class, 'personSales']);
    Route::get('/feed-orders/pos', [IntegrationFeedPosController::class, 'orders']);
    Route::get('/feed-orders/pos/{id}', [IntegrationFeedPosController::class, 'show']);
});

// List + Filters
Route::get(
    '/new-weight-transactions',
    [NewWeightTransactionController::class, 'publicIndex']
);
// Single
Route::get(
    '/new-weight-transactions/{id}',
    [NewWeightTransactionController::class, 'publicShow']
);
// Create
Route::post(
    '/new-weight-transactions',
    [NewWeightTransactionController::class, 'publicStore']
);
// Update
Route::post(
    '/new-weight-transactions/{id}',
    [NewWeightTransactionController::class, 'publicUpdate']
);
Route::post(
    '/new-weight-transactions/{id}/status',
    [NewWeightTransactionController::class, 'updateStatus']
);
// Delete
Route::delete(
    '/new-weight-transactions/{id}',
    [NewWeightTransactionController::class, 'publicDestroy']
);
//////////////////////////////////
// List
Route::get(
    '/transaction-images',
    [TransactionImageController::class, 'index']
);

// Store
Route::post(
    '/transaction-images',
    [TransactionImageController::class, 'store']
);

// Single
Route::get(
    '/transaction-images/{id}',
    [TransactionImageController::class, 'show']
);

// Update
Route::post(
    '/transaction-images/{id}',
    [TransactionImageController::class, 'update']
);

Route::post(
    '/transaction-images/{id}/status',
    [TransactionImageController::class, 'updateStatus']
);

// Delete
Route::delete(
    '/transaction-images/{id}',
    [TransactionImageController::class, 'destroy']
);

/////////////////////////////////////Weight Scale Route //////////////

/////////////////////////////////////Tally Sales Route /////////////////////////////////
Route::get('/tally/all-transactions', [TallyTransactionController::class, 'index']);
Route::get('/tally/egg-sales', [TallyEggSalesController::class, 'index']);
Route::get('/tally/feed-sales', [TallyFeedSalesController::class, 'index']);
Route::get('/tally/chicks-sales', [TallyChicksSalesController::class, 'index']);
Route::get('/tally/fertilizer-sales', [TallyFertilizerSalesController::class, 'index']);
Route::get('/tally/live-bird-sales', [TallyLiveBirdSalesController::class, 'index']);
Route::get('/tally/cull-bird-sales', [TallyCullBirdSalesController::class, 'index']);
Route::get('/tally/accounts-heads', [TallyAccountsHeadController::class, 'index']);
/////////////////////////////////////Tally Sales Route /////////////////////////////////

/////////////////////////////////////SCM Sales Route /////////////////////////////////
Route::post(
    '/sales-to-scm/vendor-ledger',
    [SalesToScmController::class, 'store']
);

Route::post(
    '/sales-to-scm/vendor-ledger/{vendorId}',
    [SalesToScmController::class, 'update']
);

Route::post(
    '/sales-to-scm/labour-detail',
    [SalesToScmController::class, 'addLabourDetail']
);

Route::post(
    '/sales-to-scm/payment-invoice',
    [SalesToScmController::class, 'setPaymentInvoice']
);

Route::post(
    '/sales-to-scm/purchase-accounts',
    [
        SalesToScmController::class,
        'postPurchaseAccounts',
    ]
);

Route::get(
    '/accounts-heads',
    [AccountLedgerNameController::class, 'publicIndex']
);

Route::post(
    '/accounts-heads',
    [AccountLedgerNameController::class, 'publicStore']
);

Route::get(
    '/sales/transactions',
    [TransactionController::class, 'publicIndex']
);

Route::post(
    '/sales/transactions',
    [TransactionController::class, 'publicStore']
);

Route::post(
    '/sales/labour-details',
    [PublicLabourDetailController::class, 'store']
);

Route::get('/scm/vendor-ledger-report/{id}', [SalesToScmReportController::class, 'publicVendorLedgerReport',]);

Route::delete('/public/account-ledger-names/{id}', [AccountLedgerNameController::class, 'publicDestroy']);

/////////////////////////////////////SCM Sales Route /////////////////////////////////


Route::group(['prefix' => 'v2'], function () {
    Route::post('register', [UserController::class, 'storeAdminUser']);
    Route::post('/a/login', [RegisterController::class, 'login']);
    Route::get('/send-sms', [SendSmsController::class, 'sendSmsNotification']);
    Route::get('/check-sms-balance', [SendSmsController::class, 'checkBalance']);
});

Route::group(['prefix' => 'v2', 'middleware' => 'jwt.verify'], function () {

    // Finder credentials stay in Laravel; all GPS requests require the existing JWT login.
    Route::prefix('finder')->controller(\App\Http\Controllers\Api\FinderController::class)->group(function () {
        Route::get('vehicles', 'vehicles');
        Route::post('vehicles/location', 'locations');
        Route::post('vehicles/data', 'history');
    });


    Route::post('/sms/send', [SmsController::class, 'sendToClient']);
    Route::apiResource('sms', SmsController::class);


    Route::get('/sync-sales-employees', function (SalesEmployeeSyncService $syncService) {
        $result = $syncService->sync();

        return response()->json([
            'success' => $result['status'],
            'new_records_added' => $result['new'],
            'message' => $result['status']
                ? "{$result['new']}à¦Ÿà¦¿ à¦¨à¦¤à§à¦¨ à¦°à§‡à¦•à¦°à§à¦¡ à¦¸à¦‚à¦¯à§à¦•à§à¦¤ à¦¹à¦¯à¦¼à§‡à¦›à§‡à¥¤"
                : "à¦¡à§‡à¦Ÿà¦¾ à¦¸à¦¿à¦™à§à¦• à¦¬à§à¦¯à¦°à§à¦¥ à¦¹à¦¯à¦¼à§‡à¦›à§‡à¥¤"
        ]);
    });

    Route::get('/suspense-emp-ledgers', [SalesEmployeeFlatController::class, 'employeeeSuspenseLedgers']);
    Route::get('/sales-employees-flat', [SalesEmployeeFlatController::class, 'index']);
    Route::post('/sales-employees-flat', [SalesEmployeeFlatController::class, 'store']);
    Route::get('/sales-employees-flat-without-transport', [SalesEmployeeFlatController::class, 'withoutProductionFarm']);
    Route::post('/sales-employees-flat/{id}', [SalesEmployeeFlatController::class, 'update']);

    // Location Management
    Route::get('get-countries', [LocationController::class, 'getAllCountries'])->name('get-countries');
    Route::get('get-divisions', [LocationController::class, 'getAllDivisions'])->name('get-divisions');
    Route::get('get-only-divisions', [LocationController::class, 'getOnlyDivisions'])->name('get-only-divisions');
    Route::get('get-districts', [LocationController::class, 'getDistricts'])->name('getDistrict');
    Route::get('get-districts/{division_id}', [LocationController::class, 'getAllDistricts'])->name('get-districts');
    Route::get('get-upazilas/{district_id}', [LocationController::class, 'getAllUpazilas'])->name('get-upazilas');
    Route::get('get-upazilas', [LocationController::class, 'getUpazilas'])->name('getUpazila');

    // User Management
    Route::get('get/data', [RegisterController::class, 'data']);
    Route::get('logout', [RegisterController::class, 'logout']);
    Route::get('/user/list', [UserController::class, 'allUser']);
    Route::get('/get-my-info', [UserController::class, 'getSelf']);
    Route::get('/user-single/{id}', [UserController::class, 'getAdminUser']);
    Route::post('/user/store', [UserController::class, 'storeAdminUser']);
    Route::get('/get-my-information/{userId}', [UserController::class, 'getAdminUser']);
    Route::put('/user/update/{userId}', [UserController::class, 'updateAdminUser']);
    Route::delete('/user/delete/{userId}', [UserController::class, 'deleteUser']);
    Route::post('/users/status/update/{id}', [UserController::class, 'statusUpdate'])->name('Status-update');
    Route::get('/user/listByValue', [UserController::class, 'userFilter']);

    // Admin Roles and Permissions
    Route::get('/get_roles', [\App\Http\Controllers\Api\RoleController::class, 'index']);
    Route::post('/add/role', [\App\Http\Controllers\Api\RoleController::class, 'storeRole']);
    Route::get('/single_role/{id}', [\App\Http\Controllers\Api\RoleController::class, 'search_by_role']);
    Route::post('/update_role/{id}', [\App\Http\Controllers\Api\RoleController::class, 'update_role_By_RoleId']);
    Route::delete('/delete_role/{id}', [\App\Http\Controllers\Api\RoleController::class, 'delete_role_By_RoleId']);
    Route::get('/get_permissions', [\App\Http\Controllers\Api\RoleController::class, 'permission']);
    Route::post('/store/permission', [\App\Http\Controllers\Api\RoleController::class, 'store']);
    Route::post('/update_permission/{id}', [\App\Http\Controllers\Api\RoleController::class, 'updatePermission']);
    Route::delete('/delete_permission/{id}', [\App\Http\Controllers\Api\RoleController::class, 'deletePermission']);
    Route::get('/role/permission/list', [\App\Http\Controllers\Api\RoleController::class, 'getRolePermission']);
    Route::post('/role/permission/store', [\App\Http\Controllers\Api\RoleController::class, 'storeRolePermission']);
    Route::post('/role/permission/update', [\App\Http\Controllers\Api\RoleController::class, 'updateRolePermission']);
    Route::get('/getPermissionByRole', [\App\Http\Controllers\Api\RoleController::class, 'getPermissionByRole']);

    // Sector, Department, Designation Management
    Route::apiResource('sectors', SectorController::class);
    Route::get('/getsectorlisturl', [SectorController::class, 'getSectorList'])->name('getSectorList');
    Route::get('/getSectorFilterList', [SectorController::class, 'getSectorFilterList'])->name('getSectorFilterList');
    Route::get('/get-sales-point', [SectorController::class, 'getSalesPointList'])->name('getSalesPointList');
    Route::get('/get-farm-list', [SectorController::class, 'getFarmList'])->name('getFarmList');
    Route::get('/get-sales-point-filter', [SectorController::class, 'getSalesPointFilterList'])->name('getSalesPointFilterList');
    Route::get('/get-farm-filter', [SectorController::class, 'getFarmFilterList'])->name('getFarmFilterList');
    Route::get('/get-sec-type-filter', [SectorController::class, 'getSectorTypeFilterList'])->name('getSectorTypeFilterList');

    Route::apiResource('departments', DepartmentController::class);
    Route::apiResource('designations', DesignationController::class);

    // Company Management
    Route::apiResource('companies', CompanyController::class); // Manage companies
    Route::get('/get-com-list', [CompanyController::class, 'getComList'])->name('getComList');

    // BankList, PaymentType Management
    Route::apiResource('bank-lists', BankListController::class);
    Route::get('/get-bank-list', [BankListController::class, 'getBankList'])->name('getBankList');
    Route::get('/bankListForAccounts', [AccountLedgerNameController::class, 'getBankDropdown']);
    Route::get('/dealerListForAccounts', [AccountLedgerNameController::class, 'getDealerDropdown']);

    Route::apiResource('p-types', PaymentTypeController::class);
    Route::get('/get-payment-type', [PaymentTypeController::class, 'getPaymentType']);

    // Zone Management
    Route::apiResource('zones', ZoneController::class);
    Route::get('/zone-list', [ZoneController::class, 'getZoneList']);


    // DailyPrice, DailyPriceHistory Management
    Route::apiResource('d-prices', DailyPriceController::class);
    Route::apiResource('daily-p-h', DailyPriceHistoryController::class);

    // SalesOrder, SalesDraft, SalesBooking, SalesReturn, DiscountLedger Management
    Route::apiResource('sales-orders', SalesOrderController::class);
    Route::get('/get-order-list', [SalesOrderController::class, 'getOrderList'])->name('getOrderList');
    Route::get('/get-re-order-list', [SalesOrderController::class, 'getReOrderList'])->name('getReOrderList');
    Route::get('/get-sales-data', [SalesOrderController::class, 'getSalesOrdersData']);
    Route::post('/get-product-price', [SalesOrderController::class, 'getProductDailyPrice']);

    //Order delivery system routes
    Route::post('/order-delivery/store', [OrderDeliveryController::class, 'store'])->name('order-delivery.store');
    Route::get('/order-delivery/list', [OrderDeliveryController::class, 'index'])->name('order-delivery.index');
    Route::get('/order-delivery/{id}', [OrderDeliveryController::class, 'show'])->name('order-delivery.show');
    Route::put('/order-delivery/status/update/{id}', [OrderDeliveryController::class, 'updateStatus'])->name('order-delivery.status.update');
    Route::delete('/order-delivery/delete/{id}', [OrderDeliveryController::class, 'destroy'])->name('order-delivery.delete');

    Route::apiResource('sales-drafts', SalesDraftController::class);
    Route::apiResource('s-bookings', SalesBookingController::class);
    Route::apiResource('s-returns', SalesReturnController::class);
    Route::get('/get-book-list', [SalesBookingController::class, 'getBookList'])->name('getBookList');
    Route::apiResource('dis-ledgers', DiscountLedgerController::class);

    // FarmEggProduction, EpLedger, EggTransfer Management
    Route::apiResource('ep-ledgers', EpLedgerController::class);
    // Product Type Management
    Route::apiResource('product-types', ProductTypeController::class); // Manage product types

    // Product Management
    Route::get('products/service-products',[ProductController::class, 'serviceProducts']);

    Route::apiResource('products', ProductController::class); // Manage products
    Route::get('/get-pro-list', [ProductController::class, 'getProList'])->name('getProList');
    Route::get('/get-cate-pro-list', [ProductController::class, 'getProCateList'])->name('getProCateList');
    Route::get('products/child-category/{id}', [ProductController::class, 'getProductsByChildCategory']);
    Route::get('pro/c-category/{id}', [ProductController::class, 'getProductStockByFilters']);
    Route::get('/getChildCateProList', [ProductController::class, 'getChildCateProductApproveList'])->name('getChildCateProductApproveList');
    Route::get('/get-egg-pro-list', [ProductController::class, 'getProListEgg'])->name('getProListEgg');


    //feed
    Route::get('pro/fc-category/{id}', [ProductController::class, 'getFeedProductStockByFilters']);
    Route::get('pro/f-cate-category/{id}', [ProductController::class, 'getFeedCateProductStockByFilters']);
    Route::get('feed-products/child-category/{id}', [ProductController::class, 'getFeedProductsByChildCategory']);
    Route::get('feed-products/category/{id}', [ProductController::class, 'getFeedProductsByCategory']);
    Route::get('/approved-feed-products', [ProductController::class, 'getApprovedFeedProducts']);
    Route::get('/approved-fz-products', [ProductController::class, 'getApprovedFzProducts']);
    Route::get('/approved-lb-products', [ProductController::class, 'getApprovedLbProducts']);
    Route::get('/approved-ws-products', [ProductController::class, 'getApprovedWsProducts']);

    Route::get('/approved-chicks-products', [ProductController::class, 'getApproveChicksProducts']);
    Route::get('/all-chicks-products', [ProductController::class, 'getProductsWithCategory']);

    //lb bird
    Route::get('pro/lc-category/{id}', [ProductController::class, 'getlbProductStockByFilters']);
    Route::get('/lb-adjustment-products', [ProductController::class, 'getLbAdjustmentProducts']);
    // Category Management
    Route::apiResource('categories', CategoryController::class); // Manage categories
    Route::get('/get-cate-list', [CategoryController::class, 'getCateList'])->name('getCateList');

    // SubCategory Management
    Route::apiResource('sub-categories', SubCategoryController::class); // Manage subcategories
    Route::get('/get-sub-active-list', [SubCategoryController::class, 'getSubActiveList'])->name('getSubActiveList');

    // ChildCategory Management
    Route::apiResource('child-categories', ChildCategoryController::class); // Manage child categories
    Route::get('/get-child-cate-list', [ChildCategoryController::class, 'getChildCateList'])->name('getChildCateList');
    Route::get('/get-child-active-list', [ChildCategoryController::class, 'getChildActiveList'])->name('getChildActiveList');
    Route::get('/get-feed-child-cate-list', [ChildCategoryController::class, 'getFeedChildCateList'])->name('getFeedChildCateList');
    Route::get('/get-chicks-child-cate-list', [ChildCategoryController::class, 'getChicksChildCateList'])->name('getChicksChildCateList');
    Route::get('/get-lb-child-cate-list', [ChildCategoryController::class, 'getLBChildCateList'])->name('getLBChildCateList');
    Route::get('/get-ws-child-cate-list', [ChildCategoryController::class, 'getWSChildCateList'])->name('getWSChildCateList');
    Route::get('/get-fz-child-cate-list', [ChildCategoryController::class, 'getFZChildCateList'])->name('getFZChildCateList');
    Route::get('/get-flw-child-cate-list', [ChildCategoryController::class, 'getFLWChildCateList'])->name('getFLWChildCateList');

    // Unit, QuantityType Management
    Route::apiResource('units', UnitController::class); // Manage production units
    Route::apiResource('q-types', QuantityTypeController::class);
    // Sales Endpoint Management
    Route::apiResource('sales-endpoints', SalesEndpointController::class); // Manage sales endpoints

    // Inventory Management
    Route::apiResource('inventories', InventoryController::class); // Manage inventories
    Route::get('/inventories/current-stock', [InventoryController::class, 'getCurrentStock'])->name('getCurrentStock');
    Route::get('/inventories/category-wise-stock', [InventoryController::class, 'getCategoryWiseStock'])->name('getCategoryWiseStock');
    Route::get('/inventories/{unit_id}/track-supply', [InventoryController::class, 'trackSupplyByUnit'])->name('trackSupplyByUnit');

    // Transport Management
    Route::apiResource('transport-logs', TransportLogController::class); // Manage transport logs
    Route::get('/transport-logs/track-transport/{transport_id}', [TransportLogController::class, 'trackTransport'])->name('trackTransport');

    // Transport Order Management
    Route::apiResource('transport-orders', TransportOrderController::class); // Manage transport orders
    Route::post('/transport-orders/{id}/confirm-delivery', [TransportOrderController::class, 'confirmDelivery'])->name('transportOrders.confirmDelivery');

    // Sales and Market Authority Management
    Route::apiResource('sales-logs', SalesLogController::class); // Manage sales logs
    Route::get('/sales-logs/by-market/{market_id}', [SalesLogController::class, 'getSalesLogsByMarket'])->name('getSalesLogsByMarket');
    Route::get('/sales-logs/unsold-items', [SalesLogController::class, 'getUnsoldItems'])->name('getUnsoldItems');

    // Return Management
    Route::apiResource('return-logs', ReturnLogController::class); // Manage return logs

    // Ledger and Journal Management
    Route::apiResource('ledgers', LedgerController::class); // Manage ledgers
    Route::get('/ledgers/journal', [LedgerController::class, 'getJournal'])->name('getJournal');
    Route::get('/ledgers/unit-journal/{unit_id}', [LedgerController::class, 'getUnitJournal'])->name('getUnitJournal');
    Route::get('/ledgers/transport-journal/{transport_id}', [LedgerController::class, 'getTransportJournal'])->name('getTransportJournal');

    // Stock Adjustment Management
    Route::apiResource('stock-adjustments', StockAdjustmentController::class); // Manage stock adjustments
    Route::get('/stock-adjustments/inventory/{inventory_id}', [StockAdjustmentController::class, 'getStockAdjustmentsByInventory'])->name('getStockAdjustmentsByInventory');

    // Audit Logs
    Route::apiResource('audit-logs', AuditLogController::class); // View audit logs
    Route::get('/audit-logs/{model_type}/{model_id}', [AuditLogController::class, 'getAuditLogsByModel'])->name('getAuditLogsByModel');

    // Notifications
    Route::apiResource('notifications', NotificationController::class); // Manage notifications
    Route::put('/notifications/{id}/mark-as-read', [NotificationController::class, 'markAsRead'])->name('markNotificationAsRead');
    Route::get('/notifications/unread', [NotificationController::class, 'getUnreadNotifications'])->name('getUnreadNotifications');

    // Status Updates for Different Modules
    Route::post('/sec/status/update/{id}', [SectorController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/dep/status/update/{id}', [DepartmentController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/com/status/update/{id}', [CompanyController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/deg/status/update/{id}', [DesignationController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/emp/status/update/{id}', [EmployeeController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/del/status/update/{id}', [DealerController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/pro/status/update/{id}', [ProductController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/cat/status/update/{id}', [CategoryController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/sub/status/update/{id}', [SubCategoryController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/chi/status/update/{id}', [ChildCategoryController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/uni/status/update/{id}', [UnitController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/bnk/status/update/{id}', [BankListController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/dpr/status/update/{id}', [DailyPriceController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/sor/status/update/{id}', [SalesOrderController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/draft/status/update/{id}', [SalesDraftController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/sbo/status/update/{id}', [SalesBookingController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/sr/status/update/{id}', [SalesReturnController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/fsg/status/update/{id}', [FarmEggStockController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/fep/status/update/{id}', [FarmEggProductionController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/epl/status/update/{id}', [EpLedgerController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/bti/status/update/{id}', [BankTransferInfoController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/flc/status/update/{id}', [FlockController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/esg/status/update/{id}', [EmpSalesGroupController::class, 'statusUpdate'])->name('Status-update');

    // UserActivity & LogActivity
    Route::get('/get/list', [UserActivityController::class, 'index'])->name('get_list');
    Route::get('/get/useracti_list', [UserActivityController::class, 'useracti_list'])->name('useracti_list');
    Route::get('/export/useractivity/csv', [UserActivityController::class, 'exportExcel']);
    Route::delete('/delete/user/list', [UserActivityController::class, 'destroy'])->name('delete_activity_list');
    Route::get('/get/log/list', [LogActivityController::class, 'index'])->name('get-list');
    Route::delete('/delete/log/list', [LogActivityController::class, 'destroy'])->name('delete_list');

    Route::apiResource('farm-egg-productions', FarmEggProductionController::class);
    Route::prefix('farm-egg-productions')->group(function () {
        Route::post('/multiStatus', [FarmEggProductionController::class, 'updateMultiStatus']); // Update multiple statuses
        Route::get('/', [FarmEggProductionController::class, 'index']); // Fetch all records
        Route::get('/{id}', [FarmEggProductionController::class, 'show']); // Fetch single record
        Route::post('/', [FarmEggProductionController::class, 'store']); // Create a new record
        Route::post('/{id}/status', [FarmEggProductionController::class, 'updateStatus']); // Update status
        Route::delete('/{id}', [FarmEggProductionController::class, 'destroy']); // Delete a record
        Route::post('/{id}', [FarmEggProductionController::class, 'update']); // Update a record
    });
    Route::get('farmEggStock-balance', [FarmEggProductionController::class, 'getTotalStockAndClosingBalance']);


    Route::apiResource('egg-transfers', EggTransferController::class);

    Route::prefix('egg-transfers')->group(function () {
        Route::get('/', [EggTransferController::class, 'index']); // List all egg transfers
        Route::post('/', [EggTransferController::class, 'store']); // Create new egg transfer
        Route::get('/{id}', [EggTransferController::class, 'show']); // Show single egg transfer details
        Route::post('/{id}', [EggTransferController::class, 'update']); // Update egg transfer
        Route::post('/{id}/status', [EggTransferController::class, 'updateStatus']); // Update status of egg transfer
        Route::post('/{id}/decline', [EggTransferController::class, 'declineTransfer']);
    });
    Route::get('/get-tr-list', [EggTransferController::class, 'getTransferList'])->name('getTransferList');
    Route::get('/get-tr-sec-list', [EggTransferController::class, 'getTransferSecList'])->name('getTransferSecList');

    Route::apiResource('egg-receives', EggReceiveController::class);
    Route::prefix('egg-receives')->group(function () {
        Route::get('/', [EggReceiveController::class, 'index']); // List all egg receives
        Route::post('/', [EggReceiveController::class, 'store']); // Create new egg receive
        Route::get('/{id}', [EggReceiveController::class, 'show']); // Show single egg receive details
        Route::post('/{id}', [EggReceiveController::class, 'update']); // Update egg receive
        Route::post('/{id}/status', [EggReceiveController::class, 'updateStatus']); // Update status of egg receive
        Route::delete('/{id}', [EggReceiveController::class, 'destroy']); // Delete egg receive
    });

    // StockAdjustment Management
    Route::apiResource('egg-adjustments', EggStockAdjustmentController::class);
    Route::prefix('egg-adjustments')->group(function () {
        Route::get('/', [EggStockAdjustmentController::class, 'index']); // List all egg adjustments
        Route::get('/details/{id}', [EggStockAdjustmentController::class, 'getAdjustmentDetails']); // List all egg adjustments
        Route::post('/', [EggStockAdjustmentController::class, 'store']); // Create new egg adjustments
        Route::get('/{adjId}', [EggStockAdjustmentController::class, 'show']); // Show single egg adjustments details
        //Route::post('/{id}', [EggStockAdjustmentController::class, 'update']); // Update egg adjustments
        Route::post('/{adjId}', [EggStockAdjustmentController::class, 'update']);
        Route::post('/{id}/status', [EggStockAdjustmentController::class, 'updateStatus']); // Update status of egg adjustments

        Route::delete('/{id}', [EggStockAdjustmentController::class, 'destroy']); // Delete egg adjustments
    });

    // Flock, EggStock Management
    Route::apiResource('egg-stocks', EggStockController::class);
    Route::get('/get-EggStock', [EggStockController::class, 'getEggStock']);
    Route::get('/get-production-EggStock', [EggStockController::class, 'getProductStocksByChildCategory']);

    Route::apiResource('flocks', FlockController::class);
    // CompanyLedger Management
    Route::apiResource('com-ledgers', CompanyLedgerController::class);

    // PaymentReceiveInfo Management
    Route::apiResource('pr-infos', PaymentReceiveInfoController::class);
    Route::get('/auto-gen-next-vou-no', [PaymentReceiveInfoController::class, 'autoGenerateNextVouNo']);
    Route::post('/update-payment-receive-status/{id}', [PaymentReceiveInfoController::class, 'updateStatus']);
    Route::post('/multiStatus', [PaymentReceiveInfoController::class, 'updateMultiStatus']);
    //
    Route::get('/payment-receive/last-10', [PaymentReceiveInfoController::class, 'getLast10ByForAndHead']);
    //
    Route::get('payment-receive/dealer-status-summary/{dealerId}',[PaymentReceiveInfoController::class, 'dealerPaymentStatusSummary']);

    // BankLedger, BankTransferInfo Management
    Route::apiResource('bank-ledgers', BankLedgerController::class);
    Route::apiResource('bt-infos', BankTransferInfoController::class);
    Route::get('/auto-gen-next-btr-id', [BankTransferInfoController::class, 'autoGenerateNextBtrId']);

    // Account Class, Group, SubGroup, ledgerName Management
    Route::apiResource('acc-class', AccountClassController::class);
    Route::apiResource('acc-group', AccountGroupController::class);
    Route::get('/groups-subgroups', [AccountClassController::class, 'getGroupsAndSubGroupsBy']);
    Route::post('/get-auto-code', [AccountLedgerNameController::class, 'getAutoCode']);

    Route::apiResource('acc-sub-group', AccountSubGroupController::class);
    Route::apiResource('acc-ledger-name', AccountLedgerNameController::class);
    Route::get('/ledger-names/d', [AccountLedgerNameController::class, 'getDLedgerNames']);
    Route::get('/ledger-names/fd', [AccountLedgerNameController::class, 'getFeedDLedgerNames']);
    Route::get('/ledger-names/ed', [AccountLedgerNameController::class, 'getEggDLedgerNames']);
    Route::get('/ledger-names/cd', [AccountLedgerNameController::class, 'getChicksDLedgerNames']);
    Route::get('/ledger-names/fz', [AccountLedgerNameController::class, 'getFzDLedgerNames']);
    Route::get('/ledger-names/lb', [AccountLedgerNameController::class, 'getLbDLedgerNames']);
    Route::get('/ledger-names/ws', [AccountLedgerNameController::class, 'getWsDLedgerNames']);
    Route::get('/ledger-names/others', [AccountLedgerNameController::class, 'getOthersDLedgerNames']);


    // Dealer Management
    Route::apiResource('dealers', DealerController::class);
    Route::get('/get-deal-list', [DealerController::class, 'getDealList'])->name('getDealList');
    Route::post('/dealersstore', [DealerController::class, 'store']);
    Route::get('/get-egg-deal-list', [DealerController::class, 'getEggDealList'])->name('getEggDealList');
    Route::get('/get-feed-deal-list', [DealerController::class, 'getFeedDealList'])->name('getFeedDealList');
    Route::get('/get-feed-deal-report', [DealerController::class, 'getFeedDealReport'])->name('getFeedDealReport');
    Route::get('/get-chicks-deal-report', [DealerController::class, 'getChicksDealReport'])->name('getChicksDealReport');
    // Route::get('/get-chicks-deal-list', [DealerController::class, 'getChicksDealList'])->name('getChicksDealList');
    Route::get('/get-live-b-deal-list', [DealerController::class, 'getLiveBirdDealList'])->name('getLiveBirdDealList');
    Route::get('/get-wastage-deal-list', [DealerController::class, 'getWastageDealList'])->name('getWastageDealList');
    Route::get('/get-fertilizer-deal-list', [DealerController::class, 'getFertilizerDealList'])->name('getFertilizerDealList');
    Route::get('/get-hatching-deal-list', [DealerController::class, 'getHatchingDealList'])->name('getHatchingDealList');
    Route::get('/get-others-deal-list', [DealerController::class, 'getOthersDealList'])->name('getOthersDealList');

    Route::get('/dealer-cs-summary', [DealerController::class, 'dealerCategoryWiseSalesSummery']);

    // Dealer profile
    Route::get('dealers/{dealerId}/overview', [DealerOverviewController::class, 'show']);

    // cash clear
    Route::get('clear', [UserController::class, 'clear']);

    //sales revenue heads company wise
    Route::post('/get-sales-revenue-heads', [AccountLedgerNameController::class, 'getSalesRevenueHeads']);

    //Dealer CurrentBalance
    Route::get('/get-dealer-current-balance/{id}', [DealerController::class, 'getDealerBalance']);
    Route::get('/get-dealer-fc-current-balance/{id}', [DealerController::class, 'getDealerFeedChicksBalance']);
    Route::post('/company-wise-dealer-ledger-report/{id}', [LedgerReportController::class, 'companyWiseDealerLedgerReport']);
    Route::post('/dealer-ledger-report/{id}', [LedgerReportController::class, 'dealerLedgerReport']);
    Route::post('/f-dealer-ledger-report/{id}', [LedgerReportController::class, 'feedDealerLedgerReport']);
    Route::post('/ch-dealer-ledger-report/{id}', [LedgerReportController::class, 'chicksDealerLedgerReport']);
    Route::post('/fz-dealer-ledger-report/{id}', [LedgerReportController::class, 'fzDealerLedgerReport']);
    Route::post('/lb-dealer-ledger-report/{id}', [LedgerReportController::class, 'liveBirdDealerLedgerReport']);
    Route::post('/ws-dealer-ledger-report/{id}', [LedgerReportController::class, 'wsDealerLedgerReport']);

    //vendor
    Route::get('/scm/vendor-ledger-report/{id}', [SalesToScmReportController::class, 'vendorLedgerReport',]);
    Route::get('/scm/vendor-closing-balance-report', [SalesToScmReportController::class, 'vendorClosingBalanceReport',]);
    Route::get('/scm/vendor-workflow/{vendorId}', [SalesToScmReportController::class, 'vendorWorkflow']);

    Route::post('/bank-ledger-report/{id}', [LedgerReportController::class, 'bankLedgerReport']);
    Route::post('/dealer-closing-balance-report', [LedgerReportController::class, 'getDealerClosingBalanceReport']);
    //
    Route::post('/chart-of-head-ledger-report/{id}', [LedgerReportController::class, 'chartOfHeadLedgerReport']);

    // DealerGroup wise Egg,Feed,Chicks ClosingBalance
    Route::get('/getFeedDealerClosingBalance', [LedgerReportController::class, 'getFeedDealerClosingBalanceReport']);
    Route::get('/getEggDealerClosingBalance', [LedgerReportController::class, 'getEggDealerClosingBalanceReport']);
    Route::get('/getChicksDealerClosingBalance', [LedgerReportController::class, 'getChicksDealerClosingBalanceReport']);
    Route::get('/getFzDealerClosingBalance', [LedgerReportController::class, 'getFzDealerClosingBalanceReport']);
    Route::get('/getLbDealerClosingBalance', [LedgerReportController::class, 'getLbDealerClosingBalanceReport']);
    Route::get('/getWsDealerClosingBalance', [LedgerReportController::class, 'getWsDealerClosingBalanceReport']);

    Route::get('/get-dealer-payment-statement', [LedgerReportController::class, 'getDealerPaymentStatementReport']);
    Route::get('/get-dealer-payment-statements-bulk', [LedgerReportController::class, 'getDealerPaymentStatementsBulk']);
    Route::get('/bank-closing-balance-report', [LedgerReportController::class, 'getBankClosingBalanceReport']);

    //Payment Receive Info Update
    Route::post('/payment-receive-info-update/{id}', [PaymentReceiveInfoController::class, 'update']);

    //Journal Entry Debit Voucher
    Route::prefix('journal')->group(function () {
        Route::get('/debit-vouchers', [DebitVoucherController::class, 'index']);
        Route::get('/debit-vouchers/{id}', [DebitVoucherController::class, 'show']);
        Route::post('/debit-vouchers/store', [DebitVoucherController::class, 'store']);
        Route::post('/debit-vouchers/{id}/update', [DebitVoucherController::class, 'update']);
        Route::delete('/debit-vouchers/{id}', [DebitVoucherController::class, 'destroy']);
        Route::post('/debit-vouchers/{id}/status', [DebitVoucherController::class, 'updateStatus']);
    });


    //Payment Payable Info Update
    Route::post('/pp-infos/multi-status', [PaymentPayableController::class, 'multiStatus']);
    Route::apiResource('pp-infos', PaymentPayableController::class);
    Route::post('/pp-infos/{id}/update', [PaymentPayableController::class, 'update']);
    Route::post('/pp-infos/{id}/update-status', [PaymentPayableController::class, 'updateStatus']);
    Route::delete('/pp-infos/{id}/delete', [PaymentPayableController::class, 'delete']);
    Route::get('/auto-gen-pay-vou-no', [PaymentPayableController::class, 'autoGeneratePayVouNo']);
    Route::get('/payment-payable/last-10', [PaymentPayableController::class, 'getLast10ByPayAndHead']);
    Route::get('/payment-payable/vendor-ledgers', [PaymentPayableController::class, 'getVendorLedgers']);

    // JournalEntry Management
    Route::apiResource('journal-entries', JournalEntryController::class);

    Route::post('/journal-entries/{id}/update', [JournalEntryController::class, 'update']);

    Route::post('/journal-entries/update-status', [JournalEntryController::class, 'updateStatus']);
    Route::get('/auto-gen-jre-vou-no', [JournalEntryController::class, 'autoGenerateJournalVouNo']);

    // Feed Section
    // Feed Farm Production Management
    Route::apiResource('feed-farm-productions', FeedFarmProductionController::class);
    // Route::get('/ws-productions', [FeedFarmProductionController::class, 'indexWSProduction']);
    Route::get('/fz-productions', [FeedFarmProductionController::class, 'indexFZProduction']);

    Route::prefix('feed-farm-productions')->group(function () {
        Route::post('/multiStatus', [FeedFarmProductionController::class, 'updateMultiStatus']);
        Route::get('/', [FeedFarmProductionController::class, 'index']);
        Route::get('/{id}', [FeedFarmProductionController::class, 'show']);
        Route::post('/', [FeedFarmProductionController::class, 'store']);
        Route::post('/{id}/status', [FeedFarmProductionController::class, 'updateStatus']);
        Route::delete('/{id}', [FeedFarmProductionController::class, 'destroy']);
        Route::post('/{id}', [FeedFarmProductionController::class, 'update']);
    });
    Route::get('farmFeedStock-balance', [FeedFarmProductionController::class, 'getFeedTotalStockAndClosingBalance']);

    //live-bird Farm Production
    Route::apiResource('lb-productions', LbFarmProductionController::class);
    Route::get('/ws-productions', [LbFarmProductionController::class, 'indexWSProduction']);

    Route::prefix('lb-productions')->group(function () {
        Route::post('/multiStatus', [LbFarmProductionController::class, 'updateMultiStatus']);
        Route::get('/', [LbFarmProductionController::class, 'index']);
        Route::get('/{id}', [LbFarmProductionController::class, 'show']);
        Route::post('/', [LbFarmProductionController::class, 'store']);
        Route::post('/{id}/status', [LbFarmProductionController::class, 'updateStatus']);
        Route::delete('/{id}', [LbFarmProductionController::class, 'destroy']);
        Route::post('/{id}', [LbFarmProductionController::class, 'update']);
    });
    Route::get('farmFeedStock-balance', [LbFarmProductionController::class, 'getFeedTotalStockAndClosingBalance']);

    //live-bird

    //  Feed Stock Management
    Route::apiResource('feed-stocks', controller: FeedStockController::class);
    // Route::get('/ws-stocks', [FeedStockController::class, 'indexWSStock']);
    Route::get('/fz-stocks', [FeedStockController::class, 'indexFZStock']);

    Route::get('/get-feedStock', [FeedStockController::class, 'getFeedStock']);
    Route::get('/get-production-FeedStock', [FeedStockController::class, 'getFeedProductStocksByChildCategory']);


    //  live bird Stock Management
    Route::apiResource('lb-stocks', LbStockController::class);
    Route::get('/ws-stocks', [LbStockController::class, 'indexWSStock']);
    Route::get('/get-lbStock', [LbStockController::class, 'getLbStock']);
    Route::get('/get-production-lbStock', [LbStockController::class, 'getLbProductStocksByChildCategory']);

    // Feed StockAdjustment Management
    Route::apiResource('feed-adjustments', FeedStockAdjustmentController::class);
    Route::prefix('feed-adjustments')->group(function () {
        Route::get('/', [FeedStockAdjustmentController::class, 'index']);
        Route::get('/details/{id}', [FeedStockAdjustmentController::class, 'getFeedAdjustmentDetails']);
        Route::post('/', [FeedStockAdjustmentController::class, 'store']);
        Route::get('/{adjId}', [FeedStockAdjustmentController::class, 'show']);
        Route::post('/{adjId}', [FeedStockAdjustmentController::class, 'update']);
        Route::post('/{id}/status', [FeedStockAdjustmentController::class, 'updateStatus']);
        Route::delete('/{id}', [FeedStockAdjustmentController::class, 'destroy']);
    });

    // Feed Production Ledger Management
    Route::apiResource('fp-ledgers', FeedProductionLedgerController::class);
    Route::post('/fpl/status/update/{id}', [FeedProductionLedgerController::class, 'statusUpdate'])->name('Status-update');

    // live bird Production Ledger Management
    Route::apiResource('lb-ledgers', LbProductionLedgerController::class);
    Route::get('/ws-ledgers', [LbProductionLedgerController::class, 'indexWsLedger']);

    // Feed Transfer Management
    Route::apiResource('feed-transfers', FeedTransferController::class);
    Route::prefix('feed-transfers')->group(function () {
        Route::get('/', [FeedTransferController::class, 'index']);
        Route::post('/', [FeedTransferController::class, 'store']);
        Route::get('/{id}', [FeedTransferController::class, 'show']);
        Route::post('/{id}', [FeedTransferController::class, 'update']);
        Route::post('/{id}/status', [FeedTransferController::class, 'updateStatus']);
        Route::post('/{id}/decline', [FeedTransferController::class, 'declineFeedTransfer']);
    });
    Route::get('/get-feed-tr-list', [FeedTransferController::class, 'getTransferList'])->name('getFeedTransferList');
    Route::get('/get-feed-tr-sec-list', [FeedTransferController::class, 'getFeedTransferSecList'])->name('getTransferSecList');
    Route::get('/fz-transfers', [FeedTransferController::class, 'indexFzTransfer']);
    Route::get('/get-fz-tr-sec-list', [FeedTransferController::class, 'getFzTransferSecList'])->name('getFzTransferSecList');

    // Feed Receive Management
    Route::apiResource('feed-receives', FeedReceiveController::class);
    Route::prefix('feed-receives')->group(function () {
        Route::get('/', [FeedReceiveController::class, 'index']);
        Route::post('/', [FeedReceiveController::class, 'store']);
        Route::get('/{id}', [FeedReceiveController::class, 'show']);
        Route::post('/{id}', [FeedReceiveController::class, 'update']);
        Route::post('/{id}/status', [FeedReceiveController::class, 'updateStatus']);
        Route::delete('/{id}', [FeedReceiveController::class, 'destroy']);
    });
    Route::get('/fz-receives', [FeedReceiveController::class, 'indexFzReceive']);

    // Feed Commission Management

    Route::apiResource('commission', CommissionController::class);
    Route::post('/commission/status/update/{id}', [CommissionController::class, 'changeStatus'])->name('Status-update');
    Route::get('/get-commis-list', action: [CommissionController::class, 'getCommissionList'])->name('getCommissionList');
    Route::get('/dealer-commissions/{dealerId}', [CommissionController::class, 'getDealerCommissions']);
    Route::get('/dealer-commissions-amount/{dealerId}', [CommissionController::class, 'getDealerCommissionsAmount']);


    // Feed Sales Return
    Route::apiResource('fs-returns', FeedSalesReturnController::class);
    Route::get('/fzs-returns', [FeedSalesReturnController::class, 'indexFzReturn']);
    Route::post('/fsr/status/update/{id}', [FeedSalesReturnController::class, 'statusUpdate'])->name('Status-update');

    // lb & ws Sales Return
    Route::apiResource('lbs-returns', LbSalesReturnController::class);
    Route::get('/wss-returns', [LbSalesReturnController::class, 'indexFzReturn']);
    Route::post('/lwsr/status/update/{id}', [LbSalesReturnController::class, 'statusUpdate'])->name('Status-update');

    //Feed Booking
    Route::apiResource('f-bookings', FeedBookingController::class);
    Route::get('/get-feed-book-list', [FeedBookingController::class, 'getFeedBookList'])->name('getFeedBookList');
    Route::post('/fbo/status/update/{id}', [FeedBookingController::class, 'statusUpdate'])->name('Status-update');

    // Feed Order
    Route::apiResource('feed-orders', FeedOrderController::class);
    Route::get('/get-feed-order-list', [FeedOrderController::class, 'getFeedOrderList'])->name('getFeedOrderList');
    Route::get('/get-re-feed-order-list', [FeedOrderController::class, 'getFReOrderList'])->name('getFReOrderList');
    Route::get('/get-feed-data', [FeedOrderController::class, 'getFeedOrdersData']);
    Route::post('/get-feed-product-price', [FeedOrderController::class, 'getFeedProductDailyPrice']);
    Route::post('/feo/status/update/{id}', [FeedOrderController::class, 'statusUpdate'])->name('Status-update');
    // Route::get('/wastages', [FeedOrderController::class, 'indexWastage']);
    Route::get('/fertilizers', [FeedOrderController::class, 'indexFertilizer']);
    Route::get('/get-fz-order-list', [FeedOrderController::class, 'getFzOrderList'])->name('getFzOrderList');
    Route::get('/get-re-fz-order-list', [FeedOrderController::class, 'getFZReOrderList'])->name('getFZReOrderList');

    // live bird Order
    Route::post('lb-orders/{id}/others-status',[LbOrderController::class, 'statusUpdateOthers'])->whereNumber('id'); //others sale

    Route::apiResource('live-birds', LbOrderController::class);
    Route::get('/get-lb-order-list', [LbOrderController::class, 'getLbOrderList'])->name('getLbOrderList');
    Route::get('/get-re-lb-order-list', [LbOrderController::class, 'getLReOrderList'])->name('getLReOrderList');
    Route::get('/get-lb-data', [LbOrderController::class, 'getLbOrdersData']);
    Route::post('/get-lb-product-price', [LbOrderController::class, 'getLbProductDailyPrice']);
    Route::post('/lbo/status/update/{id}', [LbOrderController::class, 'statusUpdate'])->name('Status-update');
    Route::get('/wastages', [LbOrderController::class, 'indexWastage']);
    Route::get('/get-ws-order-list', [FeedOrderController::class, 'getWsOrderList'])->name('getWsOrderList');
    Route::get('/get-re-ws-order-list', [LbOrderController::class, 'getWsReOrderList'])->name('getWsReOrderList');


    //Feed Draft
    Route::apiResource('feed-drafts', FeedDraftController::class);
    Route::post('/feed-draft/status/update/{id}', [FeedDraftController::class, 'statusUpdate'])->name('Status-update');

    // Feed Delivery
    Route::apiResource('feed-deliveries', FeedDeliveryController::class);

    //feed report
    Route::get('/feed-report/all-dealers-target-vs-achievement', [FeedReportController::class, 'allDealersTargetVsAchievement']);
    Route::get('/feed-report/dealer-target-vs-achievement', [FeedReportController::class, 'dealerTargetVsAchievement']);
    Route::get('feed-report/return-qty', [FeedReportController::class, 'allDealersReturnQty']);

    // Labour info
    Route::apiResource('lab-infos', LabourInfoController::class);
    Route::post('/lbi/status/update/{id}', [LabourInfoController::class, 'statusUpdate'])->name('Status-update');
    Route::get('/get-lab-info-list', [LabourInfoController::class, 'getLabInfoList'])->name('getLabInfoList');

    // Labour details
    Route::apiResource('lab-details', LabourDetailController::class);
    Route::post('/lbd/status/update/{id}', [LabourDetailController::class, 'statusUpdate'])->name('Status-update');

    // Labour payment
    Route::apiResource('lab-payments', LabourPaymentController::class);
    Route::post('/lbp/status/update/{id}', [LabourPaymentController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/labour-payment-generate', [LabourPaymentController::class, 'generatePayment'])->name('generatePayment');

    //paymentReciveReport
    Route::get('payment-receive-reports/dealer-options', [PaymentReceiveReportController::class, 'dealerOptions']);
    Route::get('payment-receive-reports', [PaymentReceiveReportController::class, 'index']);
    Route::get('/filtered-bank-summary', [PaymentReceiveReportController::class, 'getFilteredCollectionSummary']);
    Route::get('/company-bank-summary', [PaymentReceiveReportController::class, 'getCompanyWiseBankSummary']);
    Route::get('/get-egg-bank-total', [PaymentReceiveReportController::class, 'getEggBankTotal']);
    Route::get('/get-feed-bank-total', [PaymentReceiveReportController::class, 'getFeedBankTotal']);

    //
    Route::get('get-feed-sales-total', [FeedSalesSummeryController::class, 'getFeedSalesSummary']);
    Route::get('get-egg-sales-total', [FeedSalesSummeryController::class, 'getEggSalesSummary']);
    Route::get('/sector-wise-sales-total', [FeedSalesSummeryController::class, 'getSectorWiseSalesTotal']);
    Route::get('/feed-sale-summary', [FeedSalesSummeryController::class, 'getFeedSaleSummary']);
    Route::get('/feed-order-summary-report', [FeedSalesSummeryController::class, 'getFeedOrderSummary']);
    Route::get('/fz-order-summary-report', [FeedSalesSummeryController::class, 'getFertilizerOrderSummary']);
    Route::get('/feed-depot-summary-report', [FeedSalesSummeryController::class, 'getFeedDepotSummary']);
    Route::get('/fz-depot-summary-report', [FeedSalesSummeryController::class, 'getFzDepotSummary']);
    Route::get('/lb-depot-summary-report', [FeedSalesSummeryController::class, 'getLbDepotSummary']);
    Route::get('/ws-depot-summary-report', [FeedSalesSummeryController::class, 'getWsDepotSummary']);
    //lb & ws
    Route::get('/lb-order-summary-report', [FeedSalesSummeryController::class, 'getLiveBirdOrderSummary']);
    Route::get('/ws-order-summary-report', [FeedSalesSummeryController::class, 'getWastageOrderSummary']);

    Route::get('/feed-return-report', [FeedReportController::class, 'getFeedReturnReport']);
    Route::get('/feed-return-sum', [FeedReportController::class, 'getFeedReturnSum']);
    Route::get('/egg-return-report', [FeedReportController::class, 'getEggReturnReport']);
    Route::get('/egg-return-sum', [FeedReportController::class, 'getEggReturnSum']);
    // chicks report
    Route::get('/chicks-order-summary-report', [FeedSalesSummeryController::class, 'getChicksOrderSummary']);
    Route::get('/chicks-hatch-summary-report', [FeedSalesSummeryController::class, 'getChicksHatchSummary']);
    // Eggs report
    Route::get('/eggs-total-sale-summary-report', [FeedSalesSummeryController::class, 'getEggTotalSalesSummary']);
    Route::get('/eggs-period-sale-summary-report', [FeedSalesSummeryController::class, 'getEggPeriodSalesSummary']);

    //
    Route::apiResource('emp-sales-group', EmpSalesGroupController::class);
    Route::apiResource('emp-manage-group', EmpManageGroupController::class);


    // Chicks Section////////////////////////////////////////////////////////////////

    // Chicks Farm Production Management
    Route::apiResource('chicks-farm-productions', ChicksFarmProductionController::class);
    Route::prefix('chicks-farm-productions')->group(function () {
        Route::post('/multiStatus', [ChicksFarmProductionController::class, 'updateMultiStatus']);
        Route::get('/', [ChicksFarmProductionController::class, 'index']);
        Route::get('/{id}', [ChicksFarmProductionController::class, 'show']);
        Route::post('/', [ChicksFarmProductionController::class, 'store']);
        Route::post('/{id}/status', [ChicksFarmProductionController::class, 'updateStatus']);
        Route::delete('/{id}', [ChicksFarmProductionController::class, 'destroy']);
        Route::post('/{id}', [ChicksFarmProductionController::class, 'update']);
    });
    Route::get('/egg-settings-proxy', [ChicksFarmProductionController::class, 'getEggSettings']);
    Route::get('/check-setting-id/{settingId}', [ChicksFarmProductionController::class, 'checkSettingId']);

    //Breed management
    Route::apiResource('breeds', BreedController::class);

    // Chicks Production Ledger Management
    Route::apiResource('cp-ledgers', ChicksProductionLedgerController::class);

    //  chicks Stock Management
    Route::apiResource('chicks-stocks', controller: ChicksStockController::class);
    Route::get('/get-chicks-stock', [ChicksStockController::class, 'getChicksStock']);
    //Route::get('/get-production-ChicksStock', [ChicksStockController::class, 'getChicksProductStocksByChildCategory']);
    Route::get('/chicks-products-stock', [ChicksStockController::class, 'getAvailableChicksStocks']);
    // routes/api.php
    Route::get('/get-sector-wise-stock', [ChicksStockController::class, 'getSectorWiseStock']);
    Route::get('/get-sector-product-batches', [ChicksStockController::class, 'getSectorProductBatches']);

    // Chicks StockAdjustment Management
    Route::apiResource('chicks-adjustments', ChicksStockAdjustmentController::class);
    Route::prefix('chicks-adjustments')->group(function () {
        Route::get('/', [ChicksStockAdjustmentController::class, 'index']);
        Route::get('/details/{id}', [ChicksStockAdjustmentController::class, 'getChicksAdjustmentDetails']);
        Route::post('/', [ChicksStockAdjustmentController::class, 'store']);
        Route::get('/{adjId}', [ChicksStockAdjustmentController::class, 'show']);
        Route::post('/{adjId}', [ChicksStockAdjustmentController::class, 'update']);
        Route::post('/{id}/status', [ChicksStockAdjustmentController::class, 'updateStatus']);
        Route::delete('/{id}', [ChicksStockAdjustmentController::class, 'destroy']);
    });
    Route::get('chicks-products/child-category/{id}', [ProductController::class, 'getChicksProductsByChildCategory']);
    Route::get('pro/chc-category/{id}', [ProductController::class, 'getChicksProductStockByFilters']);

    // Chicks Price Management
    Route::apiResource('chicks-price', controller: ChicksPriceController::class);
    Route::post('/chip/status/update/{id}', [ChicksPriceController::class, 'statusUpdate'])->name('Status-update');
    Route::get('/cp-details', [ChicksPriceController::class, 'getCDetails']);
    Route::post('/c-prices/multi-status', [ChicksPriceController::class, 'multiStatusUpdate']);

    // Chicks Daily Price Management
    Route::apiResource('d-c-price', ChicksDailyPriceController::class);
    Route::post('/cdpr/status/update/{id}', [ChicksDailyPriceController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/cd-prices/multi-status', [ChicksDailyPriceController::class, 'multiStatusUpdate']);

    Route::apiResource('d-cp-history', ChicksDailyPriceHistoryController::class);
    //Route::get('/chicks-daily-prices/by-date/{date}', [ChicksDailyPriceController::class, 'getPricesByDate']);
    Route::get('/chicks-daily-prices/latest', [ChicksDailyPriceController::class, 'getLatestPrices']);
    Route::get('/get-dp-zone-list', [ChicksDailyPriceController::class, 'getDPZoneList'])->name('getDPZoneList');
    Route::get('/cdp/latest', [ChicksDailyPriceController::class, 'getLatestApprovedPrices']);
    //Chicks Booking
    Route::apiResource('c-bookings', ChicksBookingController::class);
    Route::post('/chbo/status/update/{id}', [ChicksBookingController::class, 'statusUpdate'])->name('Status-update');
    Route::post('/get-cd-product-price', [ChicksBookingController::class, 'getProductChicksDailyPrice']);
    Route::get('/get-chicks-book-list', [ChicksBookingController::class, 'getChicksBookList'])->name('getChicksBookList');
    Route::get('/chicks-booking-summary', [ChicksBookingController::class, 'getChicksBookingSummary']);
    Route::get('/chicks-booking-short-summary', [ChicksBookingController::class, 'getChicksBookingShortSummary']);
    Route::post('/c-bookings/multi-status', [ChicksBookingController::class, 'multiStatusUpdate']);

    //Chicks Order
    Route::get(
    'chicks-batch-group-list',
    [ChicksSaleController::class, 'getBatchGroupList']
);
    Route::apiResource('chicks-orders', ChicksSaleController::class);
    Route::post('/cho/status/update/{id}', [ChicksSaleController::class, 'statusUpdate'])->name('Status-update');
    Route::get('/chicks-sale-short-summary', [ChicksSaleController::class, 'getChicksSaleShortSummary']);
    Route::get('/get-re-chicks-order-list', [ChicksSaleController::class, 'getCReOrderList'])->name('getCReOrderList');
    Route::get(
        '/chicks-sales/sector/{sectorId}/pending-all-fast',
        [ChicksSaleController::class, 'listAllPendingBySectorFast']
    )->whereNumber('sectorId');

    // Chicks Sales Return
    Route::apiResource('cs-returns', ChicksSaleReturnController::class);
    Route::post('/csr/status/update/{id}', [ChicksSaleReturnController::class, 'statusUpdate'])->name('Status-update');
    Route::get('/get-chicks-order-list', [ChicksSaleController::class, 'getChicksOrderList'])->name('getChicksOrderList');

    //Chicks Zone
    Route::apiResource('c-zones', ChicksZoneController::class);

    // Vehicle,Driver,Route,Delivery
    Route::apiResource('vehicles', VehicleController::class);
    Route::post('/veh/status/update/{id}', [VehicleController::class, 'statusUpdate'])->name('Status-update');
    Route::apiResource('drivers', DriverController::class);
    Route::post('/dri/status/update/{id}', [DriverController::class, 'statusUpdate'])->name('Status-update');
    Route::apiResource('routes', RouteController::class);
    Route::post('/rut/status/update/{id}', [RouteController::class, 'statusUpdate'])->name('Status-update');
    Route::get('/get-rut-active-list', [RouteController::class, 'getRouteActiveList'])->name('getRouteActiveList');

    Route::get('chicks-distribution-report',[DeliveryController::class, 'chicksDistributionReport']);
    Route::apiResource('deliveries', controller: DeliveryController::class);
    Route::get('/deliveries/by-sale/{saleId}', [DeliveryController::class, 'getDeliveries']);
    Route::post('/update-delivery-info-bulk', [DeliveryController::class, 'updateDeliveryInfoBulk']);
    Route::post('/c-deliveries/multi-status', [DeliveryController::class, 'multiStatusUpdate']);

    Route::post('/dlv/status/update/{id}', [DeliveryController::class, 'statusUpdate'])->name('Status-update');
    Route::get('/get-deliveries', [DeliveryController::class, 'getFilteredDeliveries']);
    Route::get('/get-routesale', [DeliveryController::class, 'routesaleQty']);
    Route::get('/deliveries/by-sale/{saleId}', [DeliveryController::class, 'getDeliveries']);
    //   Route::put('/update-single-or-multi', [DeliveryController::class, 'updateSingleOrMultiDelivery']);
    Route::match(['post', 'put'], '/update-single-or-multi', [DeliveryController::class, 'updateSingleOrMultiDelivery'])
        ->name('deliveries.split-merge');
    // api.php or web.php (depending on where your API lives)
    Route::post('/dlv/mark-delivered/{id}', [DeliveryController::class, 'markDeliveryDelivered'])
        ->name('delivery.markDelivered');

    // Production Settings...
    // Route::get('/sync-pro-settings', function (Request $r, SettingsProductionSyncService $syncService) {
    //     $result = $syncService->sync(
    //         $r->query('hatchery'),
    //         $r->query('hatchDate'),
    //         $r->query('settingID'),
    //         $r->query('settingDate')
    //     );

    //     return response()->json($result);
    // }); //filter wise

    Route::get('/sync-pro-settings', function (Request $r, SettingsProductionSyncService $svc) {
        $result = $svc->sync(
            $r->query('hatchery'),
            $r->query('hatchDate'),
            $r->query('settingID'),
            $r->query('settingDate')
        );
        return response()->json($result);
    });

    Route::get('/pro-settings-list', [SettingProductionController::class, 'index']);
    Route::post('/pro-settings-list', [SettingProductionController::class, 'store']);
    Route::get('/filter-settings-list', [SettingProductionController::class, 'getFilterSettingIds']);

    //employee sales report
    Route::get('/employee-sales-report', [EmployeeSalesDashboardController::class, 'index']);
    // feedDealerCommissionSummary
    Route::get('/feed-dealer-commission-summary/{dealerId}', [LedgerReportController::class, 'feedDealerCommissionSummary']);

    //

    // Route::get('/reports/sales/monthly-summary', [SalesSummaryReportController::class, 'monthlySummary']);
    Route::get('/reports/sales-performance', [SalesPerformanceReportController::class, 'summary']);
    Route::get('/reports/dealer-sale-commission', [FeedDealerCommissionSummaryController::class, 'index']);
    Route::get('/reports/dealer-sale-commission/commission-details', [FeedDealerCommissionSummaryController::class, 'commissionDetails']);
    Route::post('feed-dealer-sale-report/sync-balance', [FeedDealerCommissionSummaryController::class, 'syncBalances']);
    Route::get('reports/dealer-sale-commission/sale-details', [FeedDealerCommissionSummaryController::class, 'productWiseSaleDetails']);
    Route::get('reports/feed-zone-wise',[FeedZoneWiseReportController::class, 'index']);

    Route::get('/reports/egg-dealer-sale-report', [EggDealerSaleReportController::class, 'index']);
    Route::post('reports/egg-dealer-sale-report/sync-balance', [EggDealerSaleReportController::class, 'syncBalances']);
    Route::get('/reports/chicks-dealer-sale-report', [ChicksDealerSaleReportController::class, 'index']);
    Route::post('chicks-dealer-sale-report/sync-balance', [ChicksDealerSaleReportController::class, 'syncBalances']);
    Route::get('/reports/fertilizer-dealer-sale-report', [FertilizerDealerSaleReportController::class, 'index']);
    Route::post('reports/fertilizer-dealer-sale-report/sync-balance', [FertilizerDealerSaleReportController::class, 'syncBalances']);
    Route::get('/reports/live-bird-dealer-sale-report', [LiveBirdDealerSaleReportController::class, 'index']);
    Route::post('reports/live-bird-dealer-sale-report/sync-balance', [LiveBirdDealerSaleReportController::class, 'syncBalances']);
    Route::get('/reports/cull-bird-dealer-sale-report', [CullBirdDealerSaleReportController::class, 'index']);
    Route::post('reports/cull-bird-dealer-sale-report/sync-balance', [CullBirdDealerSaleReportController::class, 'syncBalances']);

    Route::post('/reports/chicks-dealer-running-balance-sync', [ChicksDealerRunningBalanceSyncController::class, 'sync']);
    Route::post('/reports/feed-dealer-running-balance-sync', [FeedDealerRunningBalanceSyncController::class, 'sync']);
    Route::post('/reports/fz-dealer-running-balance-sync', [FertilizerDealerRunningBalanceSyncController::class, 'sync']);
    Route::post('/reports/egg-dealer-running-balance-sync', [EggDealerRunningBalanceSyncController::class, 'sync']);


    // Route::prefix('reports')->group(function () {
    //     Route::post('/sales-performance', [SalesPerformanceReportController::class, 'summary']);
    //     Route::post('/sales-performance/egg', [SalesPerformanceReportController::class, 'egg']);
    //     Route::post('/sales-performance/feed', [SalesPerformanceReportController::class, 'feed']);
    //     Route::post('/sales-performance/chicks', [SalesPerformanceReportController::class, 'chicks']);
    // });

    // Route::prefix('reports')->group(function () {
    //     Route::get('/sales-performance', [SalesPerformanceReportController::class, 'summary']);
    // });


    // Dashboard report controller
    Route::get('/reports/egg-sales-dashboard-report', [EggSalesDashboardReportController::class, 'index']);
    Route::get('/reports/feed-sales-dashboard-report', [FeedSalesDashboardReportController::class, 'index']);
    Route::get('/reports/fertilizer-sales-dashboard-report', [FertilizerSalesDashboardReportController::class, 'index']);
    Route::get('/reports/chicks-sales-dashboard-report', [ChicksSalesDashboardReportController::class, 'index']);
    Route::get('/reports/lb-sales-dashboard-report', [LiveBirdSalesDashboardReportController::class, 'index']);
    Route::get('/reports/clb-sales-dashboard-report', [CullBirdSalesDashboardReportController::class, 'index']);
    Route::get('/reports/acc-sales-dashboard-report', [AccountDashboardReportController::class, 'index']);

    //Trial Balance
    Route::get('/trial-balance', [TrialBalanceController::class, 'index'])->name('trial-balance.index');

    //Balance Sheet
    Route::get('/balance-sheet', [BalanceSheetController::class, 'index'])->name('balance-sheet.index');

    // Bird Transfer Management
    Route::apiResource('lb-transfers', LbTransferController::class);
    Route::prefix('lb-transfers')->group(function () {
        Route::get('/', [LbTransferController::class, 'index']);
        Route::post('/', [LbTransferController::class, 'store']);
        Route::get('/{id}', [LbTransferController::class, 'show']);
        Route::post('/{id}', [LbTransferController::class, 'update']);
        Route::post('/{id}/status', [LbTransferController::class, 'updateStatus']);
        Route::post('/{id}/decline', [LbTransferController::class, 'declineLbTransfer']);
    });
    Route::get('/get-lb-tr-list', [LbTransferController::class, 'getLbTransferList'])->name('getLbTransferList');
    Route::get('/get-lb-tr-sec-list', [LbTransferController::class, 'getLbTransferSecList'])->name('getLbTransferSecList');
    //Route::get('/cb-transfers', [LbTransferController::class, 'indexCbTransfer']);
    Route::get('/get-cb-tr-sec-list', [LbTransferController::class, 'getCbTransferSecList'])->name('getCbTransferSecList');

    // Bird Receive Management
    Route::apiResource('lb-receives', LbReceiveController::class);
    Route::prefix('lb-receives')->group(function () {
        Route::get('/', [LbReceiveController::class, 'index']);
        Route::post('/', [LbReceiveController::class, 'store']);
        Route::get('/{id}', [LbReceiveController::class, 'show']);
        Route::post('/{id}', [LbReceiveController::class, 'update']);
        Route::post('/{id}/status', [LbReceiveController::class, 'updateStatus']);
        Route::delete('/{id}', [LbReceiveController::class, 'destroy']);
    });

    //Target Plans


    Route::get(
        'sales-target-plans',
        [SalesTargetPlanController::class, 'index']
    );

    Route::post(
        'sales-target-plans',
        [SalesTargetPlanController::class, 'store']
    );

    Route::get(
        'sales-target-plans/achievement-report',
        [SalesTargetPlanController::class, 'achievementReport']
    );

    Route::get(
        'sales-target-plans/{id}',
        [SalesTargetPlanController::class, 'show']
    );

    Route::post(
        'sales-target-plans/{id}',
        [SalesTargetPlanController::class, 'update']
    );

    Route::post(
        'sales-target-plans/{id}/status',
        [SalesTargetPlanController::class, 'updateStatus']
    );

    Route::delete(
        'sales-target-plans/{id}',
        [SalesTargetPlanController::class, 'destroy']
    );

    // Tr Image

    Route::prefix('tr-images')->group(function () {

        Route::get('/', [
            TrImageController::class,
            'index'
        ]);

        Route::post('/', [
            TrImageController::class,
            'store'
        ]);

        Route::get('/transaction/{trType}/{trId}', [
            TrImageController::class,
            'transactionImages'
        ]);

        Route::get('/{id}', [
            TrImageController::class,
            'show'
        ]);

        Route::post('/{id}', [
            TrImageController::class,
            'update'
        ]);

        Route::delete('/{id}', [
            TrImageController::class,
            'destroy'
        ]);
    });

    // SCM
    Route::get(
        'scm/vendors',
        [SalesToScmController::class, 'getScmVendors']
    );

    Route::get(
        'scm/vendors/report',
        [SalesToScmController::class, 'getScmVendorsReport']
    );

    /// Weight Scale
    Route::get(
        '/new-weight-transactions/dropdowns',
        [NewWeightTransactionController::class, 'getFormDropdowns']
    );
    Route::get(
        '/new-weight-transactions',
        [NewWeightTransactionController::class, 'publicIndex']
    );
    // Single
    Route::get(
        '/new-weight-transactions/{id}',
        [NewWeightTransactionController::class, 'publicShow']
    );
    // Create
    Route::post(
        '/new-weight-transactions',
        [NewWeightTransactionController::class, 'publicStore']
    );
    // Update
    Route::post(
        '/new-weight-transactions/{id}',
        [NewWeightTransactionController::class, 'publicUpdate']
    );
    Route::post(
        '/new-weight-transactions/{id}/status',
        [NewWeightTransactionController::class, 'updateStatus']
    );
    // Delete
    Route::delete(
        '/new-weight-transactions/{id}',
        [NewWeightTransactionController::class, 'publicDestroy']
    );
    ////
    // List
    Route::get(
        '/transaction-images',
        [TransactionImageController::class, 'index']
    );

    // Store
    Route::post(
        '/transaction-images',
        [TransactionImageController::class, 'store']
    );

    // Single
    Route::get(
        '/transaction-images/{id}',
        [TransactionImageController::class, 'show']
    );

    // Update
    Route::post(
        '/transaction-images/{id}',
        [TransactionImageController::class, 'update']
    );

    Route::post(
        '/transaction-images/{id}/status',
        [TransactionImageController::class, 'updateStatus']
    );

    // Delete
    Route::delete(
        '/transaction-images/{id}',
        [TransactionImageController::class, 'destroy']
    );

    //
    Route::get('/get-feed-sales-data', [FeedOrderController::class, 'getFeedSalesOrdersData']);
    Route::get('/get-chicks-sales-data', [ChicksSaleController::class, 'getChicksSalesOrdersData']);
    Route::get('reports/officer-wise-feed-target',[OfficerWiseFeedTargetController::class, 'index']);
    Route::get('reports/officer-wise-feed-sales',[OfficerWiseFeedSalesController::class, 'index']);
    //expenditure report

    Route::apiResource(
        'expenditure-vouchers',
        ExpenditureVoucherController::class
    )->parameters([
        'expenditure-vouchers' => 'expenditureVoucher'
    ]);

    Route::post(
        'expenditure-vouchers/{expenditureVoucher}/approve',
        [ExpenditureVoucherController::class, 'approve']
    );

    Route::patch(
        'expenditure-vouchers/{expenditureVoucher}/status',
        [ExpenditureVoucherController::class, 'updateStatus']
    );

    ////
    Route::get('employee-bank-head',[SuspenseIssueController::class, 'getEmployeeBankHead']);
    Route::get('suspense-issues/search', [SuspenseIssueController::class, 'search']);
    Route::prefix('suspense-issues')->group(function () {
        Route::get('/', [SuspenseIssueController::class, 'index']);
        Route::post('/', [SuspenseIssueController::class, 'store']);
        Route::get('/{id}', [SuspenseIssueController::class, 'show']);
        Route::post('/{id}', [SuspenseIssueController::class, 'update']);
        Route::post('/{id}/status', [SuspenseIssueController::class, 'updateStatus']);
        Route::delete('/{id}', [SuspenseIssueController::class, 'destroy']);
    });

     Route::prefix('suspense-settlements')->group(function () {
        Route::get('/', [SuspenseSettlementController::class, 'index']);
        Route::post('/', [SuspenseSettlementController::class, 'store']);
        Route::get('/{id}', [SuspenseSettlementController::class, 'show']);
        Route::post('/{id}', [SuspenseSettlementController::class, 'update']);
        Route::post('/{id}/status', [SuspenseSettlementController::class, 'updateStatus']);
        Route::delete('/{id}', [SuspenseSettlementController::class, 'destroy']);
    });

    ////
   Route::get('journal-entry-company-ledgers', [AccountLedgerNameController::class, 'getJournalCompanyLedgers']);
   Route::get('/get-all-expense-names', [AccountLedgerNameController::class, 'getAllExpenseNames']);
   Route::get('/get-all-income-names', [AccountLedgerNameController::class, 'getAllIncomeNames']);
   Route::get('/accounts/sync-employee-ledgers', [SalesEmployeeFlatController::class, 'syncEmployeeLedgers']);

    // Egg tenders / bids / SMS messages
    Route::get('/tender-options', [EggTenderController::class, 'options']);

    Route::prefix('egg-tenders')->group(function () {
        Route::get('/', [EggTenderController::class, 'index']);
        Route::get('/next-code', [EggTenderController::class, 'nextCode']);
        Route::post('/sms-preview', [EggTenderController::class, 'previewSms']);
        Route::post('/', [EggTenderController::class, 'store']);
        Route::get('/{id}', [EggTenderController::class, 'show'])->whereNumber('id');
        Route::post('/{id}', [EggTenderController::class, 'update'])->whereNumber('id');
        Route::delete('/{id}', [EggTenderController::class, 'destroy'])->whereNumber('id');
        Route::get('/{id}/sms-preview', [EggTenderController::class, 'smsPreview'])->whereNumber('id');
        Route::post('/{id}/send-sms', [EggTenderController::class, 'sendSms'])->whereNumber('id');
        Route::get('/{id}/bids', [EggTenderController::class, 'bidBoard'])->whereNumber('id');
        Route::get('/{id}/sms-history', [EggTenderController::class, 'smsHistory'])->whereNumber('id');
        Route::post('/{id}/select-price', [EggTenderController::class, 'selectPrice'])->whereNumber('id');
        Route::post('/{id}/status', [EggTenderController::class, 'status'])->whereNumber('id');
        Route::post('/{id}/close', [EggTenderController::class, 'close'])->whereNumber('id');
        Route::post('/{id}/finish', [EggTenderController::class, 'finish'])->whereNumber('id');
    });

    Route::prefix('egg-bids')->group(function () {
        Route::get('/', [EggBidController::class, 'index']);
        Route::post('/{id}', [EggBidController::class, 'update'])->whereNumber('id');
        Route::post('/{id}/sale', [EggBidController::class, 'sale'])->whereNumber('id');
        Route::delete('/{id}', [EggBidController::class, 'destroy'])->whereNumber('id');
    });

    Route::prefix('egg-sms-messages')->group(function () {
        Route::get('/', [EggMessageController::class, 'index']);
        Route::get('/sms-history', [EggMessageController::class, 'smsHistory']);
        Route::post('/fetch-now', [EggMessageController::class, 'fetchNow']);
        Route::get('/{id}', [EggMessageController::class, 'show'])->whereNumber('id');
        Route::post('/{id}/resolve-bid', [EggMessageController::class, 'resolveBid'])->whereNumber('id');
    });

    Route::get('/egg-sms-histories', [EggMessageController::class, 'smsHistory']);

    //
     // Lb StockAdjustment Management
    Route::apiResource('lb-adjustments', LbStockAdjustmentController::class);
    Route::prefix('lb-adjustments')->group(function () {
        Route::get('/', [LbStockAdjustmentController::class, 'index']);
        Route::get('/details/{id}', [LbStockAdjustmentController::class, 'getLbAdjustmentDetails']);
        Route::post('/', [LbStockAdjustmentController::class, 'store']);
        Route::get('/{adjId}', [LbStockAdjustmentController::class, 'show']);
        Route::post('/{adjId}', [LbStockAdjustmentController::class, 'update']);
        Route::post('/{id}/status', [LbStockAdjustmentController::class, 'updateStatus']);
        Route::delete('/{id}', [LbStockAdjustmentController::class, 'destroy']);
    });


});
