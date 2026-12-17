<?php

namespace App\Services\Feed;

use App\Models\Category;
use App\Models\ChildCategory;
use App\Models\FeedOrder;
use App\Models\SalesEmployeeFlat;
use App\Models\Sector;
use App\Models\SubCategory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Guard-free data source for the attendance mobile app's POS Invoice / POS Challan
 * receipts.
 *
 * The mobile POS deliberately carries no money: prices, rates, line amounts and
 * every invoice total (subtotal, discount, VAT, transport, advance, due, net) are
 * withheld here rather than hidden in the app, so the figures never leave the
 * server. Only quantities travel — `qty` and `bagQty` per line, `totalQuantity`
 * and `totalBagQuantity` in the totals — because the printed document still has
 * to say how much is being delivered.
 */
class PublicFeedPosService
{
    private const FEED_SALE_CATEGORY_ID = 5;

    private const DEFAULT_RANGE_DAYS = 30;

    private const DEFAULT_LIMIT = 20;

    private const MAX_LIMIT = 100;

    public function orders(array $filters): array
    {
        $startDate = $filters['startDate'] ?? null;
        $endDate = $filters['endDate'] ?? null;

        if (empty($startDate) && empty($endDate)) {
            $startDate = now()->subDays(self::DEFAULT_RANGE_DAYS - 1)->toDateString();
            $endDate = now()->toDateString();
        } else {
            $startDate = $startDate ?: now()->subDays(self::DEFAULT_RANGE_DAYS - 1)->toDateString();
            $endDate = $endDate ?: now()->toDateString();
        }

        $limit = (int) ($filters['limit'] ?? self::DEFAULT_LIMIT);
        $limit = max(1, min($limit, self::MAX_LIMIT));
        $page = max(1, (int) ($filters['page'] ?? 1));

        $query = FeedOrder::query()
            ->where('saleCategoryId', self::FEED_SALE_CATEGORY_ID)
            ->where('status', 'approved')
            ->whereDate('invoiceDate', '>=', $startDate)
            ->whereDate('invoiceDate', '<=', $endDate);

        $this->applySectorFilter($query, $filters['sector'] ?? null);
        $this->applyCategoryFilter($query, $filters);

        $total = (clone $query)->count();
        $uniqueDealers = (clone $query)->distinct()->count('dealerId');

        $orders = $query
            ->with([
                'sector',
                'dealer.zone',
                'company',
                'feedDetails.product',
                'feedDetails.unit',
            ])
            ->orderByDesc('invoiceDate')
            ->orderByDesc('id')
            ->forPage($page, $limit)
            ->get();

        $employeeNames = $this->employeeNames($orders);

        return [
            'data' => $orders->map(fn (FeedOrder $order) => $this->summary($order, $employeeNames))->values(),
            'meta' => [
                'current_page' => $page,
                'last_page' => $total > 0 ? (int) ceil($total / $limit) : 1,
                'per_page' => $limit,
                'total' => $total,
                'approved_orders_count' => $total,
                'unique_selling_dealers' => $uniqueDealers,
                'start_date' => $startDate,
                'end_date' => $endDate,
            ],
        ];
    }

    public function order(int $id): ?array
    {
        $order = FeedOrder::query()
            ->where('id', $id)
            ->where('saleCategoryId', self::FEED_SALE_CATEGORY_ID)
            ->where('status', 'approved')
            ->with([
                'sector',
                'dealer.zone',
                'company',
                'feedDetails.product',
                'feedDetails.unit',
                'labInfo.depot',
                'returnDetails',
            ])
            ->first();

        if (! $order) {
            return null;
        }

        return $this->detail($order);
    }

    public function sectors(): Collection
    {
        $sectors = Sector::query()
            ->where('isSalesPoint', 1)
            ->whereRaw('LOWER("status") = ?', ['approved'])
            ->orderBy('name')
            ->get(['id', 'name', 'description', 'salesPointName', 'sectorCode']);

        if ($sectors->isEmpty()) {
            $sectorIds = FeedOrder::query()
                ->where('saleCategoryId', self::FEED_SALE_CATEGORY_ID)
                ->where('status', 'approved')
                ->distinct()
                ->pluck('salesPointId');

            $sectors = Sector::query()
                ->whereIn('id', $sectorIds)
                ->orderBy('name')
                ->get(['id', 'name', 'description', 'salesPointName', 'sectorCode']);
        }

        return $sectors->map(fn (Sector $sector) => [
            'id' => $sector->id,
            'name' => $sector->name,
            'description' => $sector->description,
            'salesPointName' => $sector->salesPointName,
            'sectorCode' => $sector->sectorCode,
        ]);
    }

    public function categories(): Collection
    {
        $feed = Category::query()
            ->whereRaw('LOWER("name") = ?', ['feed'])
            ->with(['subCategories' => function ($query) {
                $query->orderBy('subCategoryName');
            }, 'subCategories.childCategories' => function ($query) {
                $query->orderBy('childCategoryName');
            }])
            ->first();

        if (! $feed) {
            return collect();
        }

        return collect([[
            'id' => $feed->id,
            'name' => $feed->name,
            'subCategories' => collect($feed->subCategories)->map(fn (SubCategory $sub) => [
                'id' => $sub->id,
                'name' => $sub->subCategoryName,
                'childCategories' => collect($sub->childCategories)->map(fn (ChildCategory $child) => [
                    'id' => $child->id,
                    'name' => $child->childCategoryName,
                ])->values(),
            ])->values(),
        ]]);
    }

    private function summary(FeedOrder $order, Collection $employeeNames): array
    {
        $details = $this->items($order);

        return [
            'id' => $order->id,
            'feedId' => $order->feedId,
            'status' => $order->status,
            'invoiceDate' => $this->dateString($order->invoiceDate),
            'dueDate' => $this->dateString($order->dueDate),
            'salesPersonName' => $employeeNames->get($order->salesPerson) ?? $order->salesPerson,
            'sector' => $this->sectorData($order),
            'dealer' => $this->dealerData($order),
            'items' => $details,
            'totalQuantity' => $this->sum($details, 'qty'),
            'totalBagQuantity' => round($this->sum($details, 'bagQty'), 2),
        ];
    }

    private function detail(FeedOrder $order): array
    {
        $items = $this->items($order);

        return [
            'company' => $this->companyData($order),
            'order' => [
                'id' => $order->id,
                'feedId' => $order->feedId,
                'invoiceDate' => $this->dateString($order->invoiceDate),
                'dueDate' => $this->dateString($order->dueDate),
                'status' => $order->status,
                'saleType' => $order->saleType,
                'transportType' => $order->transportType,
                'paymentStatus' => $order->paymentStatus,
                'deliveryAddress' => $order->deliveryAddress,
                'billingAddress' => $order->billingAddress,
                'note' => $order->note,
            ],
            'sector' => $this->sectorData($order),
            'dealer' => $this->dealerData($order),
            'salesPersonName' => $this->employeeNames(collect([$order]))->get($order->salesPerson) ?? $order->salesPerson,
            'driver' => $this->driverData($order),
            'items' => $items,
            'totals' => [
                'totalBagQuantity' => round($this->sum($items, 'bagQty'), 2),
                'totalQuantity' => $this->sum($items, 'qty'),
            ],
        ];
    }

    private function items(FeedOrder $order): Collection
    {
        return collect($order->feedDetails)->values()->map(function ($detail, $index) {
            $sizeOrWeight = (float) (optional($detail->product)->sizeOrWeight ?? 0);
            $qty = (float) ($detail->qty ?? 0);
            $bagQty = $sizeOrWeight > 0 ? round($qty / $sizeOrWeight, 2) : 0;

            return [
                'sn' => $index + 1,
                'productName' => optional($detail->product)->productName,
                'shortName' => optional($detail->product)->shortName,
                'unit' => optional($detail->unit)->name,
                'bagQty' => $bagQty,
                'qty' => $qty,
            ];
        });
    }

    private function sectorData(FeedOrder $order): array
    {
        return [
            'id' => optional($order->sector)->id,
            'name' => optional($order->sector)->name,
            'description' => optional($order->sector)->description,
            'salesPointName' => optional($order->sector)->salesPointName,
            'sectorCode' => optional($order->sector)->sectorCode,
        ];
    }

    private function dealerData(FeedOrder $order): array
    {
        return [
            'id' => optional($order->dealer)->id,
            'tradeName' => optional($order->dealer)->tradeName,
            'dealerCode' => optional($order->dealer)->dealerCode,
            'zoneName' => optional(optional($order->dealer)->zone)->zoneName,
            'phone' => optional($order->dealer)->phone,
        ];
    }

    private function companyData(FeedOrder $order): array
    {
        $company = $order->company;
        $image = $company->image ?? null;

        return [
            'id' => $company->id ?? null,
            'nameEn' => $company->nameEn ?? null,
            'nameBn' => $company->nameBn ?? null,
            'mobile' => $company->mobile ?? null,
            'phone' => $company->phone ?? null,
            'addressEn' => $company->addressEn ?? null,
            'imageUrl' => $image ? config('app.url') . '/' . config('imagepath.company') . $image : null,
        ];
    }

    private function driverData(FeedOrder $order): array
    {
        $transport = $this->jsonValue($order->outTransportInfo);

        if (is_string($transport)) {
            $parts = array_map('trim', explode(',', $transport));

            return [
                'name' => $parts[0] ?? null,
                'phone' => $parts[1] ?? null,
                'address' => $parts[2] ?? null,
            ];
        }

        if (is_array($transport)) {
            return [
                'name' => $transport['driverName'] ?? ($transport[0] ?? null),
                'phone' => $transport['driverPhone'] ?? ($transport[1] ?? null),
                'address' => $transport['driverPlace'] ?? ($transport[2] ?? null),
            ];
        }

        return ['name' => null, 'phone' => null, 'address' => null];
    }

    private function employeeNames(Collection $orders): Collection
    {
        $employeeIds = $orders->pluck('salesPerson')->filter()->unique()->values();

        if ($employeeIds->isEmpty()) {
            return collect();
        }

        return SalesEmployeeFlat::query()
            ->whereIn('employeeId', $employeeIds)
            ->pluck('employeeName', 'employeeId');
    }

    /*
    |--------------------------------------------------------------------------
    | Integration surface (HRM → sales)
    |--------------------------------------------------------------------------
    |
    | Same payloads as the public POS endpoints, but every query is narrowed to
    | an explicit scope. HRM decides the scope from the mobile user's HR record
    | and forwards it; this service never widens it.
    |
    | Scope is applied to the ORDER's depot (`feed_orders.salesPointId`) and the
    | order's `salesPerson`, never to the sales person's current posting. That
    | is what lets a depot in-charge see the sales an ex-sales-person made in
    | his depot while excluding the same person's other-depot sales.
    |
    */

    /**
     * Resolve HRM's depot identity to this database's `sectors.id` values.
     *
     * Sector codes are the documented join key (`docs/SECTOR_SYNC_FROM_HRM.md`),
     * but the code column is populated by a sync command and is still null on
     * every row of a database that has never run it. Matching only on codes
     * would therefore make a depot in-charge see nothing at all, which fails
     * silently and looks like "no sales" rather than "not configured".
     *
     * So both are tried: codes first, then sector names, which are mirrored
     * from the same HRM row and are what the public sector filter already
     * matches on. A code-less deployment keeps working; a fully synced one
     * matches on the stable key.
     *
     * @param  array<int, int|string>  $sectorCodes
     * @param  array<int, string>  $sectorNames
     * @return array<int, int>
     */
    public function resolveSectorIds(array $sectorCodes, array $sectorNames = []): array
    {
        $codes = collect($sectorCodes)
            ->filter(fn ($code) => $code !== null && $code !== '')
            ->map(fn ($code) => (int) $code)
            ->unique()
            ->values();

        $names = collect($sectorNames)
            ->filter(fn ($name) => is_string($name) && trim($name) !== '')
            ->map(fn ($name) => mb_strtolower(trim($name)))
            ->unique()
            ->values();

        if ($codes->isEmpty() && $names->isEmpty()) {
            return [];
        }

        $query = Sector::query();
        $column = (string) config('integration.sector_code_column', 'sectorCode');

        $query->where(function (Builder $inner) use ($codes, $names, $column) {
            $applied = false;

            if ($codes->isNotEmpty()) {
                $inner->whereIn($column, $codes->all());
                $applied = true;
            }

            if ($names->isNotEmpty()) {
                $method = $applied ? 'orWhereIn' : 'whereIn';
                $inner->{$method}(DB::raw('LOWER("name")'), $names->all());
            }
        });

        return $query
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();
    }

    /**
     * @param  array<int, int>  $sectorIds  already resolved to this database's ids
     * @param  int|null  $salesPerson  employee id of the order's sales person
     */
    public function scopedOrders(
        array $filters,
        array $sectorIds = [],
        ?int $salesPerson = null
    ): array {
        $startDate = $filters['startDate'] ?? null;
        $endDate = $filters['endDate'] ?? null;

        if (empty($startDate) && empty($endDate)) {
            $startDate = now()->subDays(self::DEFAULT_RANGE_DAYS - 1)->toDateString();
            $endDate = now()->toDateString();
        } else {
            $startDate = $startDate ?: now()->subDays(self::DEFAULT_RANGE_DAYS - 1)->toDateString();
            $endDate = $endDate ?: now()->toDateString();
        }

        $limit = (int) ($filters['limit'] ?? self::DEFAULT_LIMIT);
        $limit = max(1, min($limit, self::MAX_LIMIT));
        $page = max(1, (int) ($filters['page'] ?? 1));

        $query = $this->scopeQuery(
            FeedOrder::query()
                ->where('saleCategoryId', self::FEED_SALE_CATEGORY_ID)
                ->where('status', 'approved')
                ->whereDate('invoiceDate', '>=', $startDate)
                ->whereDate('invoiceDate', '<=', $endDate),
            $sectorIds,
            $salesPerson
        );

        $this->applyCategoryFilter($query, $filters);

        $total = (clone $query)->count();
        $uniqueDealers = (clone $query)->distinct()->count('dealerId');

        $orders = $query
            ->with([
                'sector',
                'dealer.zone',
                'company',
                'feedDetails.product',
                'feedDetails.unit',
            ])
            ->orderByDesc('invoiceDate')
            ->orderByDesc('id')
            ->forPage($page, $limit)
            ->get();

        $employeeNames = $this->employeeNames($orders);

        return [
            'data' => $orders->map(fn (FeedOrder $order) => $this->summary($order, $employeeNames))->values(),
            'meta' => [
                'current_page' => $page,
                'last_page' => $total > 0 ? (int) ceil($total / $limit) : 1,
                'per_page' => $limit,
                'total' => $total,
                'approved_orders_count' => $total,
                'unique_selling_dealers' => $uniqueDealers,
                'start_date' => $startDate,
                'end_date' => $endDate,
            ],
        ];
    }

    public function scopedOrder(int $id, array $sectorIds = [], ?int $salesPerson = null): ?array
    {
        $query = $this->scopeQuery(
            FeedOrder::query()
                ->where('id', $id)
                ->where('saleCategoryId', self::FEED_SALE_CATEGORY_ID)
                ->where('status', 'approved'),
            $sectorIds,
            $salesPerson
        );

        $order = $query
            ->with([
                'sector',
                'dealer.zone',
                'company',
                'feedDetails.product',
                'feedDetails.unit',
                'labInfo.depot',
                'returnDetails',
            ])
            ->first();

        if (! $order) {
            return null;
        }

        return $this->detail($order);
    }

    /**
     * Sales points the caller may see. Passing an empty scope returns the full
     * list, which is what an admin gets — HRM only calls it that way for one.
     *
     * @param  array<int, int>  $sectorIds
     */
    public function scopedSectors(array $sectorIds = []): Collection
    {
        $query = Sector::query()
            ->where('isSalesPoint', 1)
            ->whereRaw('LOWER("status") = ?', ['approved'])
            ->orderBy('name');

        if ($sectorIds !== []) {
            $query->whereIn('id', $sectorIds);
        }

        $sectors = $query->get(['id', 'name', 'description', 'salesPointName', 'sectorCode']);

        if ($sectors->isEmpty()) {
            $ordersQuery = FeedOrder::query()
                ->where('saleCategoryId', self::FEED_SALE_CATEGORY_ID)
                ->where('status', 'approved');

            if ($sectorIds !== []) {
                $ordersQuery->whereIn('salesPointId', $sectorIds);
            }

            $sectors = Sector::query()
                ->whereIn('id', $ordersQuery->distinct()->pluck('salesPointId'))
                ->orderBy('name')
                ->get(['id', 'name', 'description', 'salesPointName', 'sectorCode']);
        }

        return $sectors->map(fn (Sector $sector) => [
            'id' => $sector->id,
            'name' => $sector->name,
            'description' => $sector->description,
            'salesPointName' => $sector->salesPointName,
            'sectorCode' => $sector->sectorCode,
        ]);
    }

    /**
     * Sales people who booked feed orders in the given depots, taken from the
     * orders themselves rather than from their current HR posting. A person
     * who transferred out of a depot keeps appearing there for as long as that
     * depot holds his orders, which is exactly the depot in-charge's view.
     *
     * @param  array<int, int>  $sectorIds  empty means every depot
     */
    public function salesPersonsIn(array $sectorIds = []): Collection
    {
        $query = FeedOrder::query()
            ->where('saleCategoryId', self::FEED_SALE_CATEGORY_ID)
            ->where('status', 'approved')
            ->whereNotNull('salesPerson')
            ->where('salesPerson', '!=', '');

        if ($sectorIds !== []) {
            $query->whereIn('salesPointId', $sectorIds);
        }

        $ids = $query
            ->distinct()
            ->pluck('salesPerson')
            ->map(fn ($id) => (string) $id)
            ->values();

        if ($ids->isEmpty()) {
            return collect();
        }

        $names = SalesEmployeeFlat::query()
            ->whereIn('employeeId', $ids->all())
            ->pluck('employeeName', 'employeeId');

        return $ids
            ->map(function (string $employeeId) use ($names) {
                $name = $names[$employeeId] ?? null;

                return [
                    'employeeId' => $employeeId,
                    'employeeName' => $name !== null ? $name : $employeeId,
                ];
            })
            ->sortBy('employeeName')
            ->values();
    }

    /**
     * @param  array<int, int>  $sectorIds
     */
    private function scopeQuery(Builder $query, array $sectorIds, ?int $salesPerson): Builder
    {
        if ($sectorIds !== []) {
            $query->whereIn('salesPointId', $sectorIds);
        }

        if ($salesPerson !== null) {
            $query->where('salesPerson', $salesPerson);
        }

        return $query;
    }

    private function applySectorFilter(Builder $query, $sector): void
    {
        if ($sector === null || trim((string) $sector) === '') {
            return;
        }

        $term = trim((string) $sector);
        $name = mb_strtolower($term);

        $query->whereHas('sector', function (Builder $sectorQuery) use ($term, $name) {
            $sectorQuery
                ->whereRaw('LOWER("name") = ?', [$name])
                ->orWhereRaw('LOWER(COALESCE("salesPointName", \'\')) = ?', [$name]);

            if (ctype_digit($term)) {
                $sectorQuery->orWhere('id', (int) $term)->orWhere('sectorCode', (int) $term);
            }
        });
    }

    private function applyCategoryFilter(Builder $query, array $filters): void
    {
        if (! empty($filters['childCategoryId'])) {
            $query->whereIn('childCategoryId', (array) $filters['childCategoryId']);

            return;
        }

        if (! empty($filters['subCategoryId'])) {
            $query->whereIn('subCategoryId', (array) $filters['subCategoryId']);

            return;
        }

        if (! empty($filters['categoryId'])) {
            $query->whereIn('saleCategoryId', (array) $filters['categoryId']);

            return;
        }

        $category = $filters['category'] ?? null;

        if ($category === null || trim((string) $category) === '') {
            return;
        }

        $term = trim((string) $category);
        $name = mb_strtolower($term);

        $childIds = ChildCategory::query()
            ->whereRaw('LOWER("childCategoryName") = ?', [$name])
            ->pluck('id');

        if ($childIds->isNotEmpty()) {
            $query->whereIn('childCategoryId', $childIds);

            return;
        }

        $subIds = SubCategory::query()
            ->whereRaw('LOWER("subCategoryName") = ?', [$name])
            ->pluck('id');

        if ($subIds->isNotEmpty()) {
            $query->whereIn('subCategoryId', $subIds);

            return;
        }

        $categoryIds = Category::query()
            ->whereRaw('LOWER("name") = ?', [$name])
            ->pluck('id');

        if ($categoryIds->isNotEmpty()) {
            $query->whereIn('saleCategoryId', $categoryIds);

            return;
        }

        if (ctype_digit($term)) {
            $id = (int) $term;

            $query->where(function (Builder $inner) use ($id) {
                $inner->where('saleCategoryId', $id)
                    ->orWhere('subCategoryId', $id)
                    ->orWhere('childCategoryId', $id);
            });

            return;
        }

        $query->whereRaw('1 = 0');
    }

    private function sum(Collection $rows, string $key): float
    {
        return (float) $rows->sum(fn (array $row) => (float) ($row[$key] ?? 0));
    }

    private function dateString($value): ?string
    {
        if (empty($value)) {
            return null;
        }

        return substr((string) $value, 0, 10);
    }

    private function jsonValue($value)
    {
        if (is_array($value)) {
            return $value;
        }

        if (is_string($value) && $value !== '') {
            $decoded = json_decode($value, true);

            return $decoded === null ? $value : $decoded;
        }

        return $value;
    }
}
