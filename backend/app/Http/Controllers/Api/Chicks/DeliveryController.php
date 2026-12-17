<?php

namespace App\Http\Controllers\Api\Chicks;

use App\Http\Controllers\Controller;
use App\Http\Requests\Chicks\DeliveryRequest;
use App\Http\Resources\Chicks\DeliveryInfoResource;
use App\Models\DeliveryDetail;
use App\Models\DeliveryInfo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\ChicksSalesDetail;
use App\Models\ChicksSales;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Carbon\Carbon;
use App\Models\User;
use App\Traits\SectorFilter;


class DeliveryController extends Controller
{
    use SectorFilter;
    public function index(Request $request)
    {
        // Defaults
        $oneYearAgo = now()->subYear()->toDateString();
        $today      = today()->toDateString();

        // Inputs
        $dealerId   = $request->input('dealerId');
        $saleIdF    = $request->input('saleId');
        $startDate  = $request->input('startDate', $oneYearAgo);
        $endDate    = $request->input('endDate', $today);
        $limit      = (int) $request->input('limit', 50);
        $search     = trim((string) $request->input('search', ''));
        $pIdRaw     = $request->input('pId');
        $ccIdRaw    = $request->input('childCategoryId');

        // Inclusive day range
        $startDT = Carbon::parse($startDate)->startOfDay();
        $endDT   = Carbon::parse($endDate)->endOfDay();

        // sectorId (supports "__ALL__")
        $sectorParam = $request->input('sectorId');
        $applySector = isset($sectorParam) && $sectorParam !== '' && $sectorParam !== '__ALL__';
        $sectorId    = $applySector && is_numeric($sectorParam) ? (int) $sectorParam : null;

        // status → array (case-insensitive)
        $rawStatus = $request->input('status');
        if (is_string($rawStatus)) {
            $statusIn = array_values(array_filter(array_map('trim', explode(',', $rawStatus))));
        } elseif (is_array($rawStatus)) {
            $statusIn = array_values(array_filter(array_map('trim', $rawStatus)));
        } else {
            $statusIn = [];
        }
        $statusInLower = array_map('strtolower', $statusIn);

        // routeId → array; supports routeId[]=9 or routeId=3,7 or "__ALL__"
        $rawRoute = $request->input('routeId');
        $routeAll = ($rawRoute === '__ALL__');
        if (is_string($rawRoute) && !$routeAll) {
            $routeIds = array_values(array_filter(array_map(
                fn($v) => is_numeric($v) ? (int) $v : null,
                array_map('trim', explode(',', $rawRoute))
            )));
        } elseif (is_array($rawRoute)) {
            $routeIds = array_values(array_map('intval', array_filter($rawRoute, fn($v) => is_numeric($v))));
        } else {
            $routeIds = [];
        }

        // routeId column detection
        $routeCol = Schema::hasColumn('delivery_infos', 'routeId')
            ? 'delivery_infos.routeId'
            : (Schema::hasColumn('delivery_infos', 'route_id') ? 'delivery_infos.route_id' : null);

        // numeric filters
        $pIdF  = is_numeric($pIdRaw)  ? (int) $pIdRaw  : null;
        $ccIdF = is_numeric($ccIdRaw) ? (int) $ccIdRaw : null;

        // 1) BASE — Eloquent (so we can use ->with())
        $base = DeliveryInfo::query()
            ->whereBetween('delivery_infos.invoiceDate', [$startDT, $endDT])
            ->when($applySector, fn($q) => $q->where('delivery_infos.sectorId', $sectorId))
            ->when(!empty($dealerId), fn($q) => $q->where('delivery_infos.dealerId', $dealerId))
            ->when(!empty($saleIdF), fn($q) => $q->where('delivery_infos.saleId', $saleIdF))
            ->when(!empty($statusInLower), fn($q) => $q->whereIn(DB::raw('LOWER(delivery_infos.status)'), $statusInLower))
            ->when(!$routeAll && !empty($routeIds) && $routeCol, fn($q) => $q->whereIn($routeCol, $routeIds));

        // product filter
        if ($pIdF !== null) {
            $base->whereExists(function ($sub) use ($pIdF) {
                $sub->select(DB::raw(1))
                    ->from('delivery_details as dd')
                    ->whereColumn('dd.deliveryId', 'delivery_infos.id')
                    ->where('dd.pId', $pIdF);
            });
        }
        // childCategory filter
        if ($ccIdF !== null) {
            $base->whereExists(function ($sub) use ($ccIdF) {
                $sub->select(DB::raw(1))
                    ->from('delivery_details as dd')
                    ->join('products as p', 'p.id', '=', 'dd.pId')
                    ->whereColumn('dd.deliveryId', 'delivery_infos.id')
                    ->where('p.childCategoryId', $ccIdF);
            });
        }

        // 1.1) GLOBAL SEARCH
        if ($search !== '') {
            $s    = str_replace(['%', '_'], ['\%', '\_'], $search);
            $like = "%{$s}%";
            $base->where(function ($q) use ($like) {
                $q->whereRaw('"delivery_infos"."saleId"::text ILIKE ?', [$like])
                    ->orWhere('delivery_infos.recName', 'ILIKE', $like)
                    ->orWhere('delivery_infos.recPhone', 'ILIKE', $like)
                    ->orWhere('delivery_infos.dAddress', 'ILIKE', $like)
                    ->orWhere('delivery_infos.outDriverInfo', 'ILIKE', $like)
                    ->orWhere('delivery_infos.outSideVehicleInfo', 'ILIKE', $like)
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('dealers as d')
                            ->whereColumn('d.id', 'delivery_infos.dealerId')
                            ->where(function ($w) use ($like) {
                                $w->where('d.tradeName', 'ILIKE', $like)
                                    ->orWhere('d.tradeNameBn', 'ILIKE', $like)
                                    ->orWhere('d.dealerCode', 'ILIKE', $like)
                                    ->orWhere('d.contactPerson', 'ILIKE', $like)
                                    ->orWhere('d.phone', 'ILIKE', $like);
                            });
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('roads as r')
                            ->whereColumn('r.id', 'delivery_infos.routeId')
                            ->where('r.name', 'ILIKE', $like);
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('sales_employees_flat as e')
                            ->whereColumn('e.id', 'delivery_infos.driverId')
                            ->where(function ($w) use ($like) {
                                $w->where('e."employeeName"', 'ILIKE', $like)
                                    ->orWhere('e."phone_number"', 'ILIKE', $like)
                                    ->orWhere('e."officeNumber"', 'ILIKE', $like)
                                    ->orWhere('e."designationName"', 'ILIKE', $like)
                                    ->orWhere('e."departmentName"', 'ILIKE', $like);
                            });
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('sales_employees_flat as e2')
                            ->whereColumn('e2.id', 'delivery_infos.helperId')
                            ->where(function ($w) use ($like) {
                                $w->where('e2."employeeName"', 'ILIKE', $like)
                                    ->orWhere('e2."phone_number"', 'ILIKE', $like)
                                    ->orWhere('e2."officeNumber"', 'ILIKE', $like)
                                    ->orWhere('e2."designationName"', 'ILIKE', $like)
                                    ->orWhere('e2."departmentName"', 'ILIKE', $like);
                            });
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('delivery_details as dd')
                            ->join('products as p', 'p.id', '=', 'dd.pId')
                            ->leftJoin('child_categories as cc', 'cc.id', '=', 'p.childCategoryId')
                            ->whereColumn('dd.deliveryId', 'delivery_infos.id')
                            ->where(function ($w) use ($like) {
                                $w->where('p.productName', 'ILIKE', $like)
                                    ->orWhere('p.shortName',  'ILIKE', $like)
                                    ->orWhere('dd.batchNo',   'ILIKE', $like)
                                    ->orWhere('dd.invoiceName', 'ILIKE', $like)
                                    ->orWhere('cc.childCategoryName', 'ILIKE', $like);
                            });
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('vehicles as v')
                            ->whereColumn('v.id', 'delivery_infos.vehicleId')
                            ->where(function ($w) use ($like) {
                                $w->where('v.vehicleNo',  'ILIKE', $like)
                                    ->orWhere('v.vehicleType', 'ILIKE', $like)
                                    ->orWhere('v.brand',      'ILIKE', $like)
                                    ->orWhere('v.model',      'ILIKE', $like);
                            });
                    });
            });
        }

        // 2) Group page (unique saleIds)
        $groupQuery = (clone $base)
            ->whereNotNull(DB::raw('"delivery_infos"."saleId"'))
            ->select([
                DB::raw('"delivery_infos"."saleId" as "saleId"'),
                DB::raw('MAX("delivery_infos"."invoiceDate") as last_invoice_date'),
                DB::raw('COUNT(*) as deliveries_count'),
            ])
            ->groupBy(DB::raw('"delivery_infos"."saleId"'))
            ->orderByDesc(DB::raw('MAX("delivery_infos"."invoiceDate")'));

        $groupPage = $groupQuery->paginate($limit);

        $saleIds = collect($groupPage->items())->pluck('saleId')->filter()->values()->all();
        if (empty($saleIds)) {
            return response()->json([
                'message' => 'Success!',
                'data'    => [],
                'meta'    => [
                    'current_page' => $groupPage->currentPage(),
                    'last_page'    => $groupPage->lastPage(),
                    'per_page'     => $groupPage->perPage(),
                    'total'        => $groupPage->total(),
                    'filters'      => [
                        'dealerId' => $dealerId ?: null,
                        'saleId'   => $saleIdF ?: null,
                        'status'   => $statusIn,
                        'startDate' => $startDate,
                        'endDate'  => $endDate,
                        'routeId'  => $routeIds,
                        'pId'      => $pIdF,
                        'childCategoryId' => $ccIdF,
                        'search'   => $search,
                    ],
                ],
            ]);
        }

        // 3) Fetch deliveries (Eloquent + eager loads)
        $deliveries = (clone $base)
            ->whereIn('delivery_infos.saleId', $saleIds)
            ->leftJoin('sales_employees_flat as drv', 'drv.id', '=', 'delivery_infos.driverId')
            ->leftJoin('sales_employees_flat as hlp', 'hlp.id', '=', 'delivery_infos.helperId')
            ->select([
                'delivery_infos.*',
                DB::raw('drv.id as driver_emp_id'),
                DB::raw('drv."employeeName" as driver_name'),
                DB::raw('drv."phone_number" as driver_phone'),
                DB::raw('drv."officeNumber" as driver_office_phone'),
                DB::raw('drv."designationName" as driver_designation'),
                DB::raw('drv."departmentName"  as driver_department'),
                DB::raw('hlp.id as helper_emp_id'),
                DB::raw('hlp."employeeName" as helper_name'),
                DB::raw('hlp."phone_number" as helper_phone'),
                DB::raw('hlp."officeNumber" as helper_office_phone'),
                DB::raw('hlp."designationName" as helper_designation'),
                DB::raw('hlp."departmentName"  as helper_department'),
            ])
            ->with([
                'dealer:id,tradeName,tradeNameBn,addressBn,dealerCode,contactPerson,phone',
                'sector:id,name,description',
                'chicks:id,chicksId,dealerId,salesPerson',
                'chicks.employee:id,employeeName,phone_number,officeNumber',
                'chicks.dealer:id,dealerCode,tradeName,tradeNameBn,contactPerson,phone,zoneId',
                'chicks.dealer.zone:id,zoneName',
                'road:id,name',
                'vehicle:id,vehicleNo,vehicleType,brand,model,capacityKg,boxQty',
                'deliveryDetails:id,deliveryId,pId,batchNo,sQty,recQty,invoiceName,dQty,note',
                'deliveryDetails.product:id,childCategoryId,productName,sizeOrWeight,shortName',
                'deliveryDetails.product.childCategory:id,childCategoryName',
            ])
            ->orderBy('delivery_infos.saleId')
            ->orderBy('delivery_infos.invoiceDate')
            ->orderBy('delivery_infos.id')
            ->get()
            ->groupBy('saleId');

        // 4) Row -> payload
        $rowToPayload = function ($row) use ($request) {
            $payload = (new DeliveryInfoResource($row))->toArray($request);

            $empOffice = optional(optional($row->chicks)->employee)->officeNumber;
            $empPhone  = optional(optional($row->chicks)->employee)->phone_number;

            if (isset($payload['chicks'])) {
                $payload['chicks']['employeePhone'] = $empOffice ?: $empPhone;
            }

            $payload['driverInfo'] = [
                'id'          => $row->driver_emp_id ?: $row->driverId,
                'name'        => $row->driver_name,
                'phone'       => $row->driver_office_phone ?: $row->driver_phone,
                //'phone'       => $row->driver_phone,
                'designation' => $row->driver_designation,
                'department'  => $row->driver_department,
            ];
            $payload['helperInfo'] = [
                'id'          => $row->helper_emp_id ?: $row->helperId,
                'name'        => $row->helper_name,
                'phone'       => $row->helper_office_phone ?: $row->helper_phone,
                // 'phone'       => $row->helper_phone,
                'designation' => $row->helper_designation,
                'department'  => $row->helper_department,
            ];
            return $payload;
        };

        // 5) Sale details
        $saleDetailsMap = ChicksSalesDetail::query()
            ->whereIn('chicksId', $saleIds)
            ->select([
                'id',
                'chicksId',
                'categoryId',
                'subCategoryId',
                'childCategoryId',
                'pId',
                'invoiceName',
                'saleQty',
                'dQty',
                'zonePrice',
                'salePrice',
                'batchNo',
                'note'
            ])
            ->with([
                'product:id,productName,sizeOrWeight,shortName,childCategoryId',
                'product.childCategory:id,childCategoryName',
            ])
            ->orderBy('id')
            ->get()
            ->groupBy('chicksId');

        // 6) Response
        $result = [];
        foreach ($groupPage->items() as $grp) {
            $sid        = $grp->saleId;
            $groupItems = $deliveries->get($sid, collect());

            $mains = $groupItems->filter(fn($row) => $row->receiverType === 'main');
            $main  = $mains->first() ?: $groupItems->first();
            $subs  = $groupItems->reject(fn($row) => $row->receiverType === 'main')->values();

            $combined = $groupItems
                ->sortBy([
                    fn($a, $b) => strcmp((string)$a->invoiceDate, (string)$b->invoiceDate),
                    fn($a, $b) => $a->id <=> $b->id,
                ])
                ->sortBy(fn($row) => $row->receiverType === 'main' ? 0 : 1)
                ->values()
                ->map(function ($row) use ($rowToPayload) {
                    $payload = $rowToPayload($row);
                    $payload['role'] = ($row->receiverType === 'main') ? 'main' : 'sub';
                    return $payload;
                });

            $saleDetails = ($saleDetailsMap->get($sid) ?? collect())->map(function ($d) {
                return [
                    'id'            => $d->id,
                    'pId'           => $d->pId,
                    'invoiceName'   => $d->invoiceName,
                    'batchNo'       => $d->batchNo,
                    'saleQty'       => (float)$d->saleQty,
                    'dQty'          => (float)$d->dQty,
                    'zonePrice'     => (float)$d->zonePrice,
                    'salePrice'     => (float)$d->salePrice,
                    'categoryId'    => $d->categoryId,
                    'subCategoryId' => $d->subCategoryId,
                    'childCategoryId' => $d->childCategoryId,
                    'product'       => [
                        'id'   => optional($d->product)->id,
                        'name' => optional($d->product)->productName,
                        'sizeOrWeight' => optional($d->product)->sizeOrWeight,
                        'shortName'    => optional($d->product)->shortName,
                        'childCategory' => [
                            'id'   => optional(optional($d->product)->childCategory)->id,
                            'name' => optional(optional($d->product)->childCategory)->childCategoryName,
                        ],
                    ],
                    'note'          => $d->note,
                ];
            })->values();

            $result[] = [
                'saleId'            => $sid,
                'lastInvoiceDate'   => $grp->last_invoice_date,
                'deliveriesCount'   => (int)$grp->deliveries_count,
                'deliveries'        => $combined,
                'mainDelivery'      => $main ? $rowToPayload($main) : null,
                'subDeliveries'     => $subs->map($rowToPayload)->values(),
                'saleDetails'       => $saleDetails,
            ];
        }

        return response()->json([
            'message' => 'Success!',
            'data'    => $result,
            'meta'    => [
                'current_page' => $groupPage->currentPage(),
                'last_page'    => $groupPage->lastPage(),
                'per_page'     => $groupPage->perPage(),
                'total'        => $groupPage->total(),
                'filters'      => [
                    'dealerId' => $dealerId ?: null,
                    'saleId'   => $saleIdF ?: null,
                    'status'   => $statusIn,
                    'startDate' => $startDate,
                    'endDate'  => $endDate,
                    'routeId'  => $routeIds,
                    'pId'      => $pIdF,
                    'childCategoryId' => $ccIdF,
                    'search'   => $search,
                ],
            ],
        ], 200, [], JSON_UNESCAPED_UNICODE);
    }
    public function index0011(Request $request)
    {
        // Defaults
        $oneYearAgo = now()->subYear()->toDateString();
        $today      = today()->toDateString();

        // Inputs
        $dealerId   = $request->input('dealerId');
        $saleIdF    = $request->input('saleId');
        $startDate  = $request->input('startDate', $oneYearAgo);
        $endDate    = $request->input('endDate', $today);
        $limit      = (int) $request->input('limit', 50);
        $search     = trim((string) $request->input('search', ''));
        $pIdRaw     = $request->input('pId');
        $ccIdRaw    = $request->input('childCategoryId');

        // Inclusive day range
        $startDT = Carbon::parse($startDate)->startOfDay();
        $endDT   = Carbon::parse($endDate)->endOfDay();

        // sectorId (supports "__ALL__")
        $sectorParam = $request->input('sectorId');
        $applySector = isset($sectorParam) && $sectorParam !== '' && $sectorParam !== '__ALL__';
        $sectorId    = $applySector && is_numeric($sectorParam) ? (int) $sectorParam : null;

        // status → array (case-insensitive)
        $rawStatus = $request->input('status');
        if (is_string($rawStatus)) {
            $statusIn = array_values(array_filter(array_map('trim', explode(',', $rawStatus))));
        } elseif (is_array($rawStatus)) {
            $statusIn = array_values(array_filter(array_map('trim', $rawStatus)));
        } else {
            $statusIn = [];
        }
        $statusInLower = array_map('strtolower', $statusIn);

        // routeId → array; supports routeId[]=9 or routeId=3,7 or "__ALL__"
        $rawRoute = $request->input('routeId');
        $routeAll = ($rawRoute === '__ALL__');
        if (is_string($rawRoute) && !$routeAll) {
            $routeIds = array_values(array_filter(array_map(
                fn($v) => is_numeric($v) ? (int) $v : null,
                array_map('trim', explode(',', $rawRoute))
            )));
        } elseif (is_array($rawRoute)) {
            $routeIds = array_values(array_map('intval', array_filter($rawRoute, fn($v) => is_numeric($v))));
        } else {
            $routeIds = [];
        }

        // routeId column detection
        $routeCol = Schema::hasColumn('delivery_infos', 'routeId')
            ? 'delivery_infos.routeId'
            : (Schema::hasColumn('delivery_infos', 'route_id') ? 'delivery_infos.route_id' : null);

        // numeric filters
        $pIdF  = is_numeric($pIdRaw)  ? (int) $pIdRaw  : null;
        $ccIdF = is_numeric($ccIdRaw) ? (int) $ccIdRaw : null;

        // 1) BASE — Eloquent (so we can use ->with())
        $base = DeliveryInfo::query()
            ->whereBetween('delivery_infos.invoiceDate', [$startDT, $endDT])
            ->when($applySector, fn($q) => $q->where('delivery_infos.sectorId', $sectorId))
            ->when(!empty($dealerId), fn($q) => $q->where('delivery_infos.dealerId', $dealerId))
            ->when(!empty($saleIdF), fn($q) => $q->where('delivery_infos.saleId', $saleIdF))
            ->when(!empty($statusInLower), fn($q) => $q->whereIn(DB::raw('LOWER(delivery_infos.status)'), $statusInLower))
            ->when(!$routeAll && !empty($routeIds) && $routeCol, fn($q) => $q->whereIn($routeCol, $routeIds));

        // product filter
        if ($pIdF !== null) {
            $base->whereExists(function ($sub) use ($pIdF) {
                $sub->select(DB::raw(1))
                    ->from('delivery_details as dd')
                    ->whereColumn('dd.deliveryId', 'delivery_infos.id')
                    ->where('dd.pId', $pIdF);
            });
        }
        // childCategory filter
        if ($ccIdF !== null) {
            $base->whereExists(function ($sub) use ($ccIdF) {
                $sub->select(DB::raw(1))
                    ->from('delivery_details as dd')
                    ->join('products as p', 'p.id', '=', 'dd.pId')
                    ->whereColumn('dd.deliveryId', 'delivery_infos.id')
                    ->where('p.childCategoryId', $ccIdF);
            });
        }

        // 1.1) GLOBAL SEARCH
        if ($search !== '') {
            $s    = str_replace(['%', '_'], ['\%', '\_'], $search);
            $like = "%{$s}%";
            $base->where(function ($q) use ($like) {
                $q->whereRaw('"delivery_infos"."saleId"::text ILIKE ?', [$like])
                    ->orWhere('delivery_infos.recName', 'ILIKE', $like)
                    ->orWhere('delivery_infos.recPhone', 'ILIKE', $like)
                    ->orWhere('delivery_infos.dAddress', 'ILIKE', $like)
                    ->orWhere('delivery_infos.outDriverInfo', 'ILIKE', $like)
                    ->orWhere('delivery_infos.outSideVehicleInfo', 'ILIKE', $like)
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('dealers as d')
                            ->whereColumn('d.id', 'delivery_infos.dealerId')
                            ->where(function ($w) use ($like) {
                                $w->where('d.tradeName', 'ILIKE', $like)
                                    ->orWhere('d.tradeNameBn', 'ILIKE', $like)
                                    ->orWhere('d.dealerCode', 'ILIKE', $like)
                                    ->orWhere('d.contactPerson', 'ILIKE', $like)
                                    ->orWhere('d.phone', 'ILIKE', $like);
                            });
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('roads as r')
                            ->whereColumn('r.id', 'delivery_infos.routeId')
                            ->where('r.name', 'ILIKE', $like);
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('sales_employees_flat as e')
                            ->whereColumn('e.id', 'delivery_infos.driverId')
                            ->where(function ($w) use ($like) {
                                $w->where('e."employeeName"', 'ILIKE', $like)
                                    ->orWhere('e."phone_number"', 'ILIKE', $like)
                                    ->orWhere('e."designationName"', 'ILIKE', $like)
                                    ->orWhere('e."departmentName"', 'ILIKE', $like);
                            });
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('sales_employees_flat as e2')
                            ->whereColumn('e2.id', 'delivery_infos.helperId')
                            ->where(function ($w) use ($like) {
                                $w->where('e2."employeeName"', 'ILIKE', $like)
                                    ->orWhere('e2."phone_number"', 'ILIKE', $like)
                                    ->orWhere('e2."designationName"', 'ILIKE', $like)
                                    ->orWhere('e2."departmentName"', 'ILIKE', $like);
                            });
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('delivery_details as dd')
                            ->join('products as p', 'p.id', '=', 'dd.pId')
                            ->leftJoin('child_categories as cc', 'cc.id', '=', 'p.childCategoryId')
                            ->whereColumn('dd.deliveryId', 'delivery_infos.id')
                            ->where(function ($w) use ($like) {
                                $w->where('p.productName', 'ILIKE', $like)
                                    ->orWhere('p.shortName',  'ILIKE', $like)
                                    ->orWhere('dd.batchNo',   'ILIKE', $like)
                                    ->orWhere('dd.invoiceName', 'ILIKE', $like)
                                    ->orWhere('cc.childCategoryName', 'ILIKE', $like);
                            });
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('vehicles as v')
                            ->whereColumn('v.id', 'delivery_infos.vehicleId')
                            ->where(function ($w) use ($like) {
                                $w->where('v.vehicleNo',  'ILIKE', $like)
                                    ->orWhere('v.vehicleType', 'ILIKE', $like)
                                    ->orWhere('v.brand',      'ILIKE', $like)
                                    ->orWhere('v.model',      'ILIKE', $like);
                            });
                    });
            });
        }

        // 2) Group page (unique saleIds)
        $groupQuery = (clone $base)
            ->whereNotNull(DB::raw('"delivery_infos"."saleId"'))
            ->select([
                DB::raw('"delivery_infos"."saleId" as "saleId"'),
                DB::raw('MAX("delivery_infos"."invoiceDate") as last_invoice_date'),
                DB::raw('COUNT(*) as deliveries_count'),
            ])
            ->groupBy(DB::raw('"delivery_infos"."saleId"'))
            ->orderByDesc(DB::raw('MAX("delivery_infos"."invoiceDate")'));

        $groupPage = $groupQuery->paginate($limit);

        $saleIds = collect($groupPage->items())->pluck('saleId')->filter()->values()->all();
        if (empty($saleIds)) {
            return response()->json([
                'message' => 'Success!',
                'data'    => [],
                'meta'    => [
                    'current_page' => $groupPage->currentPage(),
                    'last_page'    => $groupPage->lastPage(),
                    'per_page'     => $groupPage->perPage(),
                    'total'        => $groupPage->total(),
                    'filters'      => [
                        'dealerId' => $dealerId ?: null,
                        'saleId'   => $saleIdF ?: null,
                        'status'   => $statusIn,
                        'startDate' => $startDate,
                        'endDate'  => $endDate,
                        'routeId'  => $routeIds,
                        'pId'      => $pIdF,
                        'childCategoryId' => $ccIdF,
                        'search'   => $search,
                    ],
                ],
            ]);
        }

        // 3) Fetch deliveries (Eloquent + eager loads)
        $deliveries = (clone $base)
            ->whereIn('delivery_infos.saleId', $saleIds)
            ->leftJoin('sales_employees_flat as drv', 'drv.id', '=', 'delivery_infos.driverId')
            ->leftJoin('sales_employees_flat as hlp', 'hlp.id', '=', 'delivery_infos.helperId')
            ->select([
                'delivery_infos.*',
                DB::raw('drv.id as driver_emp_id'),
                DB::raw('drv."employeeName" as driver_name'),
                DB::raw('drv."phone_number" as driver_phone'),
                DB::raw('drv."designationName" as driver_designation'),
                DB::raw('drv."departmentName"  as driver_department'),
                DB::raw('hlp.id as helper_emp_id'),
                DB::raw('hlp."employeeName" as helper_name'),
                DB::raw('hlp."phone_number" as helper_phone'),
                DB::raw('hlp."designationName" as helper_designation'),
                DB::raw('hlp."departmentName"  as helper_department'),
            ])
            ->with([
                'dealer:id,tradeName,tradeNameBn,addressBn,dealerCode,contactPerson,phone',
                'sector:id,name,description',
                'chicks:id,chicksId,dealerId,salesPerson',
                'chicks.employee:id,employeeName,phone_number',
                'chicks.dealer:id,dealerCode,tradeName,tradeNameBn,contactPerson,phone,zoneId',
                'chicks.dealer.zone:id,zoneName',
                'road:id,name',
                'vehicle:id,vehicleNo,vehicleType,brand,model,capacityKg,boxQty',
                'deliveryDetails:id,deliveryId,pId,batchNo,sQty,recQty,invoiceName,dQty,note',
                'deliveryDetails.product:id,childCategoryId,productName,sizeOrWeight,shortName',
                'deliveryDetails.product.childCategory:id,childCategoryName',
            ])
            ->orderBy('delivery_infos.saleId')
            ->orderBy('delivery_infos.invoiceDate')
            ->orderBy('delivery_infos.id')
            ->get()
            ->groupBy('saleId');

        // 4) Row -> payload
        $rowToPayload = function ($row) use ($request) {
            $payload = (new DeliveryInfoResource($row))->toArray($request);
            $payload['driverInfo'] = [
                'id'          => $row->driver_emp_id ?: $row->driverId,
                'name'        => $row->driver_name,
                'phone'       => $row->driver_phone,
                'designation' => $row->driver_designation,
                'department'  => $row->driver_department,
            ];
            $payload['helperInfo'] = [
                'id'          => $row->helper_emp_id ?: $row->helperId,
                'name'        => $row->helper_name,
                'phone'       => $row->helper_phone,
                'designation' => $row->helper_designation,
                'department'  => $row->helper_department,
            ];
            return $payload;
        };

        // 5) Sale details
        $saleDetailsMap = ChicksSalesDetail::query()
            ->whereIn('chicksId', $saleIds)
            ->select([
                'id',
                'chicksId',
                'categoryId',
                'subCategoryId',
                'childCategoryId',
                'pId',
                'invoiceName',
                'saleQty',
                'dQty',
                'zonePrice',
                'salePrice',
                'batchNo',
                'note'
            ])
            ->with([
                'product:id,productName,sizeOrWeight,shortName,childCategoryId',
                'product.childCategory:id,childCategoryName',
            ])
            ->orderBy('id')
            ->get()
            ->groupBy('chicksId');

        // 6) Response
        $result = [];
        foreach ($groupPage->items() as $grp) {
            $sid        = $grp->saleId;
            $groupItems = $deliveries->get($sid, collect());

            $mains = $groupItems->filter(fn($row) => $row->receiverType === 'main');
            $main  = $mains->first() ?: $groupItems->first();
            $subs  = $groupItems->reject(fn($row) => $row->receiverType === 'main')->values();

            $combined = $groupItems
                ->sortBy([
                    fn($a, $b) => strcmp((string)$a->invoiceDate, (string)$b->invoiceDate),
                    fn($a, $b) => $a->id <=> $b->id,
                ])
                ->sortBy(fn($row) => $row->receiverType === 'main' ? 0 : 1)
                ->values()
                ->map(function ($row) use ($rowToPayload) {
                    $payload = $rowToPayload($row);
                    $payload['role'] = ($row->receiverType === 'main') ? 'main' : 'sub';
                    return $payload;
                });

            $saleDetails = ($saleDetailsMap->get($sid) ?? collect())->map(function ($d) {
                return [
                    'id'            => $d->id,
                    'pId'           => $d->pId,
                    'invoiceName'   => $d->invoiceName,
                    'batchNo'       => $d->batchNo,
                    'saleQty'       => (float)$d->saleQty,
                    'dQty'          => (float)$d->dQty,
                    'zonePrice'     => (float)$d->zonePrice,
                    'salePrice'     => (float)$d->salePrice,
                    'categoryId'    => $d->categoryId,
                    'subCategoryId' => $d->subCategoryId,
                    'childCategoryId' => $d->childCategoryId,
                    'product'       => [
                        'id'   => optional($d->product)->id,
                        'name' => optional($d->product)->productName,
                        'sizeOrWeight' => optional($d->product)->sizeOrWeight,
                        'shortName'    => optional($d->product)->shortName,
                        'childCategory' => [
                            'id'   => optional(optional($d->product)->childCategory)->id,
                            'name' => optional(optional($d->product)->childCategory)->childCategoryName,
                        ],
                    ],
                    'note'          => $d->note,
                ];
            })->values();

            $result[] = [
                'saleId'            => $sid,
                'lastInvoiceDate'   => $grp->last_invoice_date,
                'deliveriesCount'   => (int)$grp->deliveries_count,
                'deliveries'        => $combined,
                'mainDelivery'      => $main ? $rowToPayload($main) : null,
                'subDeliveries'     => $subs->map($rowToPayload)->values(),
                'saleDetails'       => $saleDetails,
            ];
        }

        return response()->json([
            'message' => 'Success!',
            'data'    => $result,
            'meta'    => [
                'current_page' => $groupPage->currentPage(),
                'last_page'    => $groupPage->lastPage(),
                'per_page'     => $groupPage->perPage(),
                'total'        => $groupPage->total(),
                'filters'      => [
                    'dealerId' => $dealerId ?: null,
                    'saleId'   => $saleIdF ?: null,
                    'status'   => $statusIn,
                    'startDate' => $startDate,
                    'endDate'  => $endDate,
                    'routeId'  => $routeIds,
                    'pId'      => $pIdF,
                    'childCategoryId' => $ccIdF,
                    'search'   => $search,
                ],
            ],
        ], 200, [], JSON_UNESCAPED_UNICODE);
    }
    public function indexQQQQ(Request $request)
    {
        // ---------- 1) Validate ----------
        $validated = $request->validate([
            'routeIds'        => ['nullable'], // CSV/JSON/array/int supported (normalized below)
            'chicksId'        => ['nullable', 'string'],
            'dealerId'        => ['nullable', 'integer'],
            'bookingId'       => ['nullable', 'integer'],
            'salesPointId'    => ['nullable', 'integer'],
            'salesPerson'     => ['nullable', 'integer'],
            'pId'             => ['nullable', 'integer'],
            'childCategoryId' => ['nullable', 'integer'],
            'startDate'       => ['nullable', 'date'],
            'endDate'         => ['nullable', 'date', 'after_or_equal:startDate'],
            'status'          => ['nullable', 'in:pending,approved,declined,delivered,cancelled'],
            'limit'           => ['nullable', 'integer', 'min:1', 'max:500'],
        ]);

        // ---------- 2) Defaults & normalization ----------
        $today     = Carbon::today()->format('Y-m-d');
        $limit     = (int)($validated['limit'] ?? 150);

        // Detect if client explicitly provided a date range
        $clientProvidedDates = array_key_exists('startDate', $validated) || array_key_exists('endDate', $validated);
        $startDate = $clientProvidedDates ? ($validated['startDate'] ?? $today) : $today;
        $endDate   = $clientProvidedDates ? ($validated['endDate']   ?? $today) : $today;

        // Normalize routeIds
        $routeIds = $request->input('routeIds');
        if (is_string($routeIds)) {
            $decoded = json_decode($routeIds, true);
            $routeIds = is_array($decoded) ? $decoded : array_filter(array_map('trim', explode(',', $routeIds)));
        }
        if (is_int($routeIds)) $routeIds = [$routeIds];
        if (!is_array($routeIds)) $routeIds = [];
        $routeIds = array_values(array_unique(array_map(
            fn($v) => (int)$v,
            array_filter($routeIds, fn($v) => $v !== null && $v !== '')
        )));

        $chicksId        = $validated['chicksId']        ?? null;
        $dealerId        = $validated['dealerId']        ?? null;
        $bookingId       = $validated['bookingId']       ?? null;
        $salesPointId    = $validated['salesPointId']    ?? null;
        $salesPerson     = $validated['salesPerson']     ?? null;
        $pId             = $validated['pId']             ?? null;
        $childCategoryId = $validated['childCategoryId'] ?? null;
        $status          = $validated['status']          ?? null;

        // ---------- 3) Permission filter ----------
        $userId  = auth()->id();
        $canPass = $this->adminFilter($userId);
        if (!$canPass) {
            $sectorIds = \App\Models\UserManagesSectors::where('userId', $userId)->pluck('sectorId')->all();
            if (empty($sectorIds)) {
                return response()->json(['message' => 'No sector access assigned.'], 403);
            }
        }

        // ---------- 4) Base query (reusable for fallback) ----------
        $base = ChicksSales::query()
            ->select('chicks_sales.*')
            // ---- subselects for returns (per sale) ----
            ->selectSub(function ($sub) {
                $sub->from('chicks_sale_returns')
                    ->join('chicks_sale_return_details', 'chicks_sale_return_details.saleReturnId', '=', 'chicks_sale_returns.id')
                    ->whereColumn('chicks_sale_returns.saleId', 'chicks_sales.id')
                    ->where('chicks_sale_returns.status', 'approved')
                    ->whereNull('chicks_sale_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision)), 0)');
            }, 'return_qty')
            ->selectSub(function ($sub) {
                $sub->from('chicks_sale_returns')
                    ->join('chicks_sale_return_details', 'chicks_sale_return_details.saleReturnId', '=', 'chicks_sale_returns.id')
                    ->whereColumn('chicks_sale_returns.saleId', 'chicks_sales.id')
                    ->where('chicks_sale_returns.status', 'approved')
                    ->whereNull('chicks_sale_returns.deleted_at')
                    ->selectRaw('COALESCE(SUM(CAST("rQty" AS double precision) * "salePrice"), 0)');
            }, 'return_amount')
            // ---- light eager loads (trim columns if your Resources allow) ----
            ->with([
                'dealer:id,name,phone',
                'sector:id,name',
                'chicksDetails' => function ($q) {
                    $q->select('id', 'saleId', 'pId', 'sQty', 'salePrice');
                },
                'chicksDetails.product:id,childCategoryId,productName,sizeOrWeight',
                'chicksDetails.product.childCategory:id,childCategoryName',
            ]);

        if (!$canPass) $base->whereIn('salesPointId', $sectorIds);

        // Basic filters
        if ($chicksId)        $base->where('chicksId', 'LIKE', "%{$chicksId}%");
        if ($dealerId)        $base->where('dealerId', $dealerId);
        if ($bookingId)       $base->where('bookingId', $bookingId);
        if ($salesPointId)    $base->where('salesPointId', $salesPointId);
        if ($salesPerson)     $base->where('salesPerson', $salesPerson);
        if ($pId)             $base->whereHas('chicksDetails', fn($q) => $q->where('pId', $pId));
        if ($childCategoryId) $base->whereHas('chicksDetails.product', fn($q) => $q->where('childCategoryId', $childCategoryId));
        if (!empty($routeIds)) {
            // routeIds is a JSONB array in chicks_sales; let Laravel handle quoting
            $base->where(function ($q) use ($routeIds) {
                foreach ($routeIds as $i => $rid) {
                    $method = $i === 0 ? 'whereJsonContains' : 'orWhereJsonContains';
                    $q->{$method}('routeIds', $rid);
                }
            });
        }
        if ($status) $base->where('status', $status);

        // ---------- 5) Run for requested/default date(s) ----------
        $query = (clone $base)->whereBetween('invoiceDate', [$startDate, $endDate]);
        $chicks_orders = $query->latest()->paginate($limit);

        // ---------- 6) Fallback (only if client didn't pass dates) ----------
        $fallbackUsed = false;
        if (!$clientProvidedDates && $chicks_orders->isEmpty()) {
            // Find the latest invoiceDate <= today that matches all other filters
            $lastDate = (clone $base)->where('invoiceDate', '<=', $today)->max('invoiceDate');
            if ($lastDate) {
                $startDate = $lastDate;
                $endDate   = $lastDate;
                $fallbackUsed = true;
                $chicks_orders = (clone $base)
                    ->whereBetween('invoiceDate', [$startDate, $endDate])
                    ->latest()
                    ->paginate($limit);
            }
        }

        // ---------- 7) Returns for the current page only (fast) ----------
        $saleIdsOnPage = $chicks_orders->pluck('id')->all();

        $returnRows = collect();
        if (!empty($saleIdsOnPage)) {
            $returnRows = DB::table('view_chicks_sale_return')
                ->select([
                    'return_id',
                    'saleReturnId',
                    'saleId',
                    'chicks_order_code',
                    'totalAmount',
                    'invoiceDate',
                    'returnDate',
                    'dealername',
                    'productId',
                    'productName',
                    'sizeOrWeight',
                    'sQty',
                    'rQty',
                    'salePrice',
                    'totalReturnAmount',
                ])
                ->whereIn('saleId', $saleIdsOnPage) // key optimization
                ->orderBy('returnDate', 'asc')
                ->get();
        }

        $returnRowsWithBoxes = $returnRows->map(function ($item) {
            $size      = (float)($item->sizeOrWeight ?? 0);
            $sQty      = (float)($item->sQty ?? 0);
            $rQty      = (float)($item->rQty ?? 0);
            $salePrice = (float)($item->salePrice ?? 0);

            $item->boxQty            = $size > 0 ? round($sQty / $size, 2) : 0;
            $item->rBoxQty           = $size > 0 ? round($rQty / $size, 2) : 0;
            $item->totalReturnAmount = round($rQty * $salePrice, 2);
            $item->netAmount         = (float)$item->totalAmount - $item->totalReturnAmount;
            return $item;
        });

        // Keep same key as your previous code (return_id)
        $groupedReturns = $returnRowsWithBoxes->groupBy('return_id');

        // ---------- 8) Deliveries summary for current page (safe "routeId") ----------
        // Build a day-range from startDate/endDate for delivery_infos
        $startDT = Carbon::parse($startDate)->startOfDay();
        $endDT   = Carbon::parse($endDate)->endOfDay();

        $deliveries = collect();
        if (!empty($saleIdsOnPage)) {
            $deliveries = DB::table('delivery_infos')
                ->select('delivery_infos.saleId as saleId')
                ->selectRaw('MAX("delivery_infos"."invoiceDate") AS last_invoice_date')
                ->selectRaw('COUNT(*) AS deliveries_count')
                ->selectRaw('SUM(CASE WHEN "delivery_infos"."status" = ? THEN 1 ELSE 0 END) AS pending_count', ['pending'])
                ->selectRaw('SUM(CASE WHEN "delivery_infos"."status" = ? THEN 1 ELSE 0 END) AS delivered_count', ['delivered'])
                ->whereBetween('delivery_infos.invoiceDate', [$startDT, $endDT])
                ->when(!empty($routeIds), fn($q) => $q->whereIn('delivery_infos.routeId', $routeIds)) // let Laravel quote "routeId"
                ->whereIn('delivery_infos.saleId', $saleIdsOnPage)
                ->whereNull('delivery_infos.deleted_at')
                ->groupBy('delivery_infos.saleId')
                ->get()
                ->keyBy('saleId'); // easy lookup by saleId
        }

        // ---------- 9) Response ----------
        return response()->json([
            'message'    => 'Success!',
            'data'       => \App\Http\Resources\Chicks\ChicksSaleResource::collection($chicks_orders),
            'filters'    => [
                'startDate' => $startDate,
                'endDate'   => $endDate,
                'fallback'  => $fallbackUsed,
                'limit'     => $limit,
                'routeIds'  => $routeIds,
            ],
            'returns'    => $groupedReturns,
            'deliveries' => $deliveries, // keyed by saleId: { last_invoice_date, deliveries_count, pending_count, delivered_count }
            'meta'       => [
                'current_page' => $chicks_orders->currentPage(),
                'last_page'    => $chicks_orders->lastPage(),
                'per_page'     => $chicks_orders->perPage(),
                'total'        => $chicks_orders->total(),
            ],
        ]);
    }

    public function store(DeliveryRequest $request)
    {
        try {

            DB::beginTransaction();

            $delivery = new DeliveryInfo();
            $delivery->dealerId = $request->dealerId;
            $delivery->sectorId = $request->sectorId;
            $delivery->saleId = $request->saleId;
            $delivery->routeId = $request->routeId;
            $delivery->driverId = $request->driverId;
            $delivery->helperId = $request->helperId;
            $delivery->invoiceDate = $request->invoiceDate;
            $delivery->deliveryDate = $request->deliveryDate;
            $delivery->isOurEmployee = $request->isOurEmployee;
            $delivery->vehicleId = $request->vehicleId;
            $delivery->outSideVehicleInfo = $request->outSideVehicleInfo;
            $delivery->distanceInfo = json_encode($request->distanceInfo);
            $delivery->outDriverInfo = json_encode($request->outDriverInfo);
            $delivery->isOutDriver = $request->isOutDriver;
            $delivery->receiverType = $request->receiverType;
            $delivery->recName = $request->recName;
            $delivery->recPhone = $request->recPhone;
            $delivery->dAddress = $request->dAddress;
            $delivery->hNote = $request->hNote;
            $delivery->note = $request->note;
            $delivery->dOrderId = $request->dOrderId;
            $delivery->crBy = auth()->id();
            $delivery->deliveryBy = auth()->id();
            $delivery->status = 'pending';

            $delivery->save();

            //dd($delivery);


            // Detail input START
            $deliveryId = $delivery->id;

            foreach ($request->input('delivery_details', []) as $detail) {
                $pId = $detail['pId'];
                $invoiceName = $detail['invoiceName'];
                $batchNo = $detail['batchNo'];
                $sQty = $detail['sQty'];
                $recQty = $detail['recQty'];
                $dQty = $detail['dQty'];
                $note = $detail['note'];

                $rdDetail = new DeliveryDetail();
                $rdDetail->deliveryId = $deliveryId;
                $rdDetail->pId = $pId;
                $rdDetail->invoiceName = $invoiceName;
                $rdDetail->batchNo = $batchNo;
                $rdDetail->sQty = $sQty;
                $rdDetail->recQty = $recQty;
                $rdDetail->dQty = $dQty;
                $rdDetail->note = $note;
                $rdDetail->save();
            }
            // Detail input END
            DB::commit();

            return response()->json([
                'message' => 'Delivery Info created successfully',
                'data' => new DeliveryInfoResource($delivery),
            ], 200);
        } catch (\Exception $e) {
            // Handle the exception here
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }


    public function show($id)
    {
        $delivery = DeliveryInfo::find($id);
        if (!$delivery) {
            return response()->json(['message' => 'Delivery Info not found'], 404);
        }
        return new DeliveryInfoResource($delivery);
    }
    public function getDeliveries($saleId)
    {
        $deliveries = DeliveryInfo::where('saleId', $saleId)
            ->with(['deliveryDetails.product'])
            ->orderBy('deliveryDate')
            ->orderBy('id')
            ->get();

        if ($deliveries->isEmpty()) {
            return response()->json(['message' => 'Delivery Info not found'], 404);
        }

        return DeliveryInfoResource::collection($deliveries);
    }

    public function update(DeliveryRequest $request, string $id)
    {
        try {
            $delivery = DeliveryInfo::find($id);

            if (!$delivery) {
                return response()->json(['message' => 'Delivery Info not found.'], 404);
            }

            // Update the main Delivery fields
            $delivery->dealerId = $request->dealerId;
            $delivery->sectorId = $request->sectorId;
            $delivery->saleId = $request->saleId;
            $delivery->routeId = $request->routeId;
            $delivery->driverId = $request->driverId;
            $delivery->helperId = $request->helperId;
            $delivery->invoiceDate = $request->invoiceDate;
            $delivery->deliveryDate = $request->deliveryDate;
            $delivery->isOurEmployee = $request->isOurEmployee;
            $delivery->vehicleId = $request->vehicleId;
            $delivery->outSideVehicleInfo = $request->outSideVehicleInfo;
            $delivery->distanceInfo = json_encode($request->distanceInfo);
            $delivery->outDriverInfo = json_encode($request->outDriverInfo);
            $delivery->isOutDriver = $request->isOutDriver;
            $delivery->receiverType = $request->receiverType;
            $delivery->recName = $request->recName;
            $delivery->recPhone = $request->recPhone;
            $delivery->dAddress = $request->dAddress;
            $delivery->hNote = $request->hNote;
            $delivery->note = $request->note;
            $delivery->dOrderId = $request->dOrderId;
            $delivery->status = 'pending';

            $delivery->update();

            // Update DeliveryDetails
            $upDetailIds = $delivery->deliveryDetails()->pluck('id')->toArray();

            foreach ($request->input('delivery_details', []) as $detail) {
                if (isset($detail['id']) && in_array($detail['id'], $upDetailIds)) {

                    $rdDetail = DeliveryDetail::find($detail['id']);
                    $rdDetail->pId = $detail['pId'];
                    $rdDetail->invoiceName = $detail['invoiceName'];
                    $rdDetail->batchNo = $detail['batchNo'];
                    $rdDetail->sQty = $detail['sQty'];
                    $rdDetail->recQty = $detail['recQty'];
                    $rdDetail->dQty = $detail['dQty'];
                    $rdDetail->note = $detail['note'];
                    $rdDetail->save();

                    // Remove updated detail ID from the list of existing IDs
                    $upDetailIds = array_diff($upDetailIds, [$rdDetail->id]);
                } else {
                    // Create new detail if not exists
                    $rdDetail = new DeliveryDetail();
                    $rdDetail->deliveryId = $delivery->id;
                    $rdDetail->pId = $detail['pId'];
                    $rdDetail->invoiceName = $detail['invoiceName'];
                    $rdDetail->batchNo = $detail['batchNo'];
                    $rdDetail->sQty = $detail['sQty'];
                    $rdDetail->recQty = $detail['recQty'];
                    $rdDetail->dQty = $detail['dQty'];
                    $rdDetail->note = $detail['note'];
                    $rdDetail->save();
                }
            }

            // Delete removed details
            DeliveryDetail::whereIn('id', $upDetailIds)->delete();

            return response()->json([
                'message' => 'Delivery Info updated successfully',
                'data' => new DeliveryInfoResource($delivery),
            ], 200);
        } catch (\Exception $e) {
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'The request could not be completed. If this keeps happening, contact support.', 500);
        }
    }

    public function statusUpdate(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|string|in:approved,shipped,delivered',
        ]);

        DB::beginTransaction();

        try {
            /** @var DeliveryInfo $delivery */
            $delivery = DeliveryInfo::with([
                'details',                                 // delivery_details for this delivery
                'sale.chicksDetails',                      // sale rows (for total sale qty)
                'sale.deliveries.details',                 // all deliveries under this sale (for total delivery qty)
            ])->find($id);

            if (!$delivery) {
                return response()->json(['message' => 'Delivery not found'], 404);
            }

            $newStatus = strtolower($request->status);

            // 1) Parent sale must be approved
            $sale = $delivery->sale; // assumes DeliveryInfo belongsTo ChicksSales as 'sale'
            if (!$sale) {
                return response()->json(['message' => 'Parent sale not found'], 404);
            }
            if (strtolower((string)$sale->status) !== 'approved') {
                return response()->json([
                    'message' => 'Sale status must be APPROVED before updating delivery status.',
                ], 422);
            }

            // 2) If current delivery status is delivered or pending, block any change
            $current = strtolower((string)$delivery->status);
            if (in_array($current, ['delivered', 'pending'], true)) {
                return response()->json([
                    'message' => "This delivery is '{$current}'. Status cannot be changed.",
                ], 422);
            }

            // 3) If trying to set to delivered, validate total sale qty == total delivery qty
            if ($newStatus === 'delivered') {
                // total sale qty (use dQty if you use it as committed quantity; fallback to saleQty)
                $saleTotal = (float) ($sale->chicksDetails?->sum(function ($row) {
                    // prefer dQty if set; otherwise saleQty
                    $dq = is_null($row->dQty) ? (float) $row->saleQty : (float) $row->dQty;
                    return $dq ?: 0;
                }) ?? 0);

                // total delivery qty across ALL deliveries under the same sale
                $delivTotal = 0.0;
                foreach (($sale->deliveries ?? []) as $d) {
                    $delivTotal += (float) ($d->details?->sum(function ($dd) {
                        // use sQty as scheduled/assigned quantity; if you confirm received qty elsewhere, swap to recQty
                        return (float) ($dd->sQty ?? 0);
                    }) ?? 0);
                }

                if (bccomp((string)$saleTotal, (string)$delivTotal, 6) !== 0) {
                    return response()->json([
                        'message' => 'Cannot mark Delivered: total sale qty and total delivery qty are not equal.',
                        'debug'   => [
                            'sale_total_qty'     => $saleTotal,
                            'delivery_total_qty' => $delivTotal,
                            'difference'         => $saleTotal - $delivTotal,
                        ],
                    ], 422);
                }
            }

            // 4) All validations passed → update delivery
            $delivery->status = $newStatus;
            $delivery->appBy  = auth()->id();
            $delivery->save(); // NOTE: use save(), not update() with no args

            // 5) Optional: if every delivery of this sale is delivered, flip sale to delivered
            if ($newStatus === 'delivered') {
                $allDelivered = collect($sale->deliveries ?? [])
                    ->every(fn($d) => strtolower((string)$d->status) === 'delivered');

                if ($allDelivered) {
                    $sale->status = 'delivered';
                    $sale->appBy  = auth()->id();
                    $sale->save();
                }
            }

            DB::commit();

            return response()->json([
                'message' => 'Delivery Info status changed successfully',
                'data'    => [
                    'deliveryId' => $delivery->id,
                    'status'     => $delivery->status,
                ],
            ], 200);
        } catch (\Throwable $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Status update failed', 500);
        }
    }


    public function destroy($id)
    {
        $delivery = DeliveryInfo::find($id);
        if (!$delivery) {
            return response()->json(['message' => 'Delivery not found'], 404);
        }
        $delivery->delete();
        return response()->json([
            'message' => 'Delivery deleted successfully',
        ], 200);
    }

    public function routesaleQty(Request $request)
    {
        $validated = $request->validate([
            'routeId'           => 'nullable',               // int or array
            'startDate'         => 'nullable|date',
            'endDate'           => 'nullable|date|after_or_equal:startDate',
            'pId'               => 'nullable|integer',
            'status'            => 'nullable|string|in:pending,approved,delivered,cancelled',
            'onlyWithDelivered' => 'nullable|boolean',       // NEW: optional filter
        ]);

        $today = today()->toDateString();
        $start = isset($validated['startDate']) ? $validated['startDate'] : null;
        $end   = isset($validated['endDate'])   ? $validated['endDate']   : null;

        // normalize route filter (supports scalar or array)
        $routeFilter = isset($validated['routeId']) ? $validated['routeId'] : null;
        $routeIds = [];
        if (is_array($routeFilter)) {
            foreach ($routeFilter as $v) if (is_numeric($v)) $routeIds[] = (int)$v;
        } elseif (is_numeric($routeFilter)) {
            $routeIds[] = (int)$routeFilter;
        }

        $q = DB::table('delivery_infos as di')
            ->leftJoin('delivery_details as dd', 'dd.deliveryId', '=', 'di.id')  // LEFT JOIN so empty details still show
            ->leftJoin('routes as r', 'r.id', '=', 'di.routeId')

            // --- Date filter: default = TODAY ---
            ->when(!$start && !$end, function ($qq) use ($today) {
                $qq->where('di.invoiceDate', '=', $today);
            })
            ->when($start && $end, function ($qq) use ($start, $end) {
                $qq->whereBetween('di.invoiceDate', [$start, $end]);
            })
            ->when($start && !$end, function ($qq) use ($start) {
                $qq->where('di.invoiceDate', '=', $start);
            })
            ->when(!$start && $end, function ($qq) use ($end) {
                $qq->where('di.invoiceDate', '=', $end);
            })

            // other filters
            ->when(!empty($routeIds), function ($qq) use ($routeIds) {
                $qq->whereIn('di.routeId', $routeIds);
            })

            // ✅ Declined data will NOT come
            //->where('di.status', 'pending')

            ->when(!empty($validated['status']), function ($qq) use ($validated) {
                $qq->where('di.status', $validated['status']);
            })
            // ✅ Declined data will NOT come
            ->where('di.status', '!=', 'declined')

            ->when(!empty($validated['pId']), function ($qq) use ($validated) {
                $qq->where('dd.pId', $validated['pId']);
            })

            // NULL-safe sums + pending
            ->selectRaw('
                di."routeId"                                        as "routeId",
                COALESCE(r."name", \'\')                            as "routeName",
                r."sourceLocation"                                  as "sourceLocation",
                r."destinationLocation"                             as "destinationLocation",
                r."estimatedDistanceKm"                             as "estimatedDistanceKm",
                r."estimatedTimeMinutes"                            as "estimatedTimeMinutes",
                r."routeType"                                       as "routeType",

                COALESCE(SUM(COALESCE(dd."sQty",  0)), 0)           as "totalSaleQty",
                COALESCE(SUM(COALESCE(dd."recQty",0)), 0)           as "totalReceivedQty",
                COALESCE(SUM(COALESCE(dd."dQty",  0)), 0)           as "totalDeliveryQty",

                (COALESCE(SUM(COALESCE(dd."sQty",0)),0)
                - COALESCE(SUM(COALESCE(dd."dQty",0)),0))          as "pendingQty",

                COUNT(DISTINCT di."id")                             as "deliveriesCount"
            ')
            ->groupBy(DB::raw('
                di."routeId", r."name", r."sourceLocation", r."destinationLocation",
                r."estimatedDistanceKm", r."estimatedTimeMinutes", r."routeType"
            '))
            ->orderByDesc('totalDeliveryQty');

        // Optional: only show routes that actually delivered something
        if (!empty($validated['onlyWithDelivered']) && $validated['onlyWithDelivered']) {
            $q->havingRaw('SUM(COALESCE(dd."dQty",0)) > 0');
        }

        $rows = $q->get();

        return response()->json([
            'message' => 'Success!',
            'data'    => $rows,
            'meta'    => [
                'dateMode' => (!$start && !$end) ? 'today' : 'custom',
                'from'     => $start ?? $today,
                'to'       => $end   ?? $today,
                'routeIds' => $routeIds,
                'count'    => $rows->count(),
            ],
        ]);
    }


    public function getFilteredDeliveries(Request $request)
    {
        $sectorId = $request->input('sectorId');
        $routeId = $request->input('routeId');
        $invoiceDate = $request->input('invoiceDate');

        if (is_null($sectorId) && is_null($routeId) && is_null($invoiceDate)) {
            return response()->json([
                'success' => true,
                'data' => []
            ]);
        }

        $rawData = DB::table('delivery_infos as di')
            ->join('dealers as d', 'di.dealerId', '=', 'd.id')
            ->join('sectors as s', 'di.sectorId', '=', 's.id')
            ->join('routes as r', 'di.routeId', '=', 'r.id')
            ->leftJoin('vehicles as v', 'di.vehicleId', '=', 'v.id')
            ->leftJoin('drivers as dr', 'di.driverId', '=', 'dr.id')
            ->leftJoin('chicks_sales as cs', 'di.saleId', '=', 'cs.id')
            ->join('delivery_details as dd', 'di.id', '=', 'dd.deliveryId')
            ->leftJoin('products as p', 'dd.pId', '=', 'p.id')
            // ->where('di.status', 'approved')
            ->whereIn('di.status', ['approved', 'pending'])
            ->when($sectorId, fn($q) => $q->where('di.sectorId', $sectorId))
            ->when($routeId, fn($q) => $q->where('di.routeId', $routeId))
            ->when($invoiceDate, fn($q) => $q->whereDate('di.invoiceDate', $invoiceDate))
            ->select(
                'di.id as deliveryId',
                'di.invoiceDate',
                'di.deliveryDate',
                'di.status',
                'di.recName',
                'di.recPhone',
                'di.receiverType',
                'di.dAddress',
                'di.driverId',
                'di.helperId',
                'di.vehicleId',
                'di.outSideVehicleInfo',
                'di.hNote',
                'di.note as deliveryNote',
                'di.isOutDriver',
                'di.outDriverInfo',
                'di.dOrderId',

                'd.tradeName as dealerName',
                'd.dealerCode',
                'd.contactPerson as dealerContact',
                'd.phone as dealerPhone',

                's.name as sectorName',
                's.description as sectorDescription',

                'r.name as routeName',

                'v.vehicleNo',

                'dr.name as driverName',

                'cs.chicksId',
                'cs.note as saleNote',

                'dd.id as detailId',
                'dd.invoiceName',
                'dd.batchNo',
                'dd.sQty',
                'dd.recQty',
                'dd.dQty',
                'dd.note as detailNote',

                'p.productName',
                'p.shortName',
                'p.sizeOrWeight'
            )
            ->orderBy('di.invoiceDate', 'desc')
            ->get();

        // Group by deliveryId
        $grouped = [];
        foreach ($rawData as $row) {
            $deliveryId = $row->deliveryId;

            if (!isset($grouped[$deliveryId])) {
                $grouped[$deliveryId] = [
                    'deliveryId' => $row->deliveryId,
                    'invoiceDate' => $row->invoiceDate,
                    'deliveryDate' => $row->deliveryDate,
                    'status' => $row->status,
                    'recName' => $row->recName,
                    'recPhone' => $row->recPhone,
                    'receiverType' => $row->receiverType,
                    'dAddress' => $row->dAddress,
                    'driverId' => $row->driverId,
                    'helperId' => $row->helperId,
                    'vehicleId' => $row->vehicleId,
                    'outSideVehicleInfo' => $row->outSideVehicleInfo,
                    'hNote' => $row->hNote,
                    'deliveryNote' => $row->deliveryNote,
                    'dOrderId' => $row->dOrderId,
                    'isOutDriver' => (bool) $row->isOutDriver,           // <-- add this
                    'outDriverInfo' => $row->outDriverInfo
                        ? json_decode($row->outDriverInfo, true)
                        : ['name' => '', 'phone' => '', 'address' => ''], // <-- add this
                    'dealerName' => $row->dealerName,
                    'dealerCode' => $row->dealerCode,
                    'dealerContact' => $row->dealerContact,
                    'dealerPhone' => $row->dealerPhone,
                    'sectorName' => $row->sectorName,
                    'sectorDescription' => $row->sectorDescription,
                    'routeName' => $row->routeName,
                    'driverName' => $row->driverName,
                    'chicksId' => $row->chicksId,
                    'vehicleNo' => $row->vehicleNo,
                    'saleNote' => $row->saleNote,
                    'deliveryDetails' => [],
                ];
            }

            $grouped[$deliveryId]['deliveryDetails'][] = [
                'detailId' => $row->detailId,
                'invoiceName' => $row->invoiceName,
                'batchNo' => $row->batchNo,
                'sQty' => $row->sQty,
                'recQty' => $row->recQty,
                'dQty' => $row->dQty,
                'detailNote' => $row->detailNote,
                'productName' => $row->productName,
                'shortName' => $row->shortName,
                'sizeOrWeight' => $row->sizeOrWeight,
            ];
        }

        return response()->json([
            'success' => true,
            'data' => array_values($grouped)
        ]);
    }


    public function updateDeliveryInfoBulk(Request $request)
    {
        $validated = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.deliveryId' => 'required|integer|exists:delivery_infos,id',
            'items.*.deliveryDate' => 'nullable|date',
            'items.*.isOurEmployee' => 'nullable|boolean',
            'items.*.isOutDriver' => 'nullable|boolean',
            'items.*.outDriverInfo' => 'nullable|array',
            'items.*.hNote' => 'nullable|string',
            'items.*.note' => 'nullable|string',
            'items.*.driverId' => 'nullable|integer',
            'items.*.helperId' => 'nullable|integer',
            'items.*.vehicleId' => 'nullable|integer|exists:vehicles,id',
            'items.*.outSideVehicleInfo' => 'nullable|string',
            'items.*.dOrderId' => 'nullable|integer',
        ]);

        $items = $validated['items'];

        foreach ($items as $index => $item) {
            if (!empty($item['isOurEmployee']) && !empty($item['isOutDriver'])) {
                return response()->json([
                    'success' => false,
                    'message' => "items.$index: isOurEmployee with isOutDriver is not true",
                ], 422);
            }
        }


        DB::beginTransaction();
        try {
            $updated = 0;
            $failed = [];

            foreach ($items as $row) {
                try {
                    $isOurEmployee = (bool)($row['isOurEmployee'] ?? false);
                    $isOutDriver = (bool)($row['isOutDriver'] ?? false);
                    $updateData = [
                        'deliveryDate' => $row['deliveryDate'] ?? null,
                        'hNote' => $row['hNote'] ?? null,
                        'note' => $row['note'] ?? null,
                        'vehicleId' => $row['vehicleId'] ?? null,
                        'outSideVehicleInfo' => $row['outSideVehicleInfo'] ?? null,
                        'isOurEmployee' => $isOurEmployee,
                        'isOutDriver' => $isOutDriver,
                        'dOrderId' => $row['dOrderId'] ?? null,
                    ];

                    // $isOurEmployee = (bool)($row['isOurEmployee'] ?? false);
                    // $isOutDriver = (bool)($row['isOutDriver'] ?? false);

                    if ($isOutDriver) {
                        $updateData['driverId'] = null;
                        $updateData['helperId'] = null;
                        $updateData['outDriverInfo'] = !empty($row['outDriverInfo'])
                            ? json_encode($row['outDriverInfo'])
                            : null;
                    } elseif ($isOurEmployee) {
                        $updateData['driverId'] = $row['driverId'] ?? null;
                        $updateData['helperId'] = $row['helperId'] ?? null;
                        $updateData['outDriverInfo'] = null;
                    } else {
                        if (array_key_exists('driverId', $row)) $updateData['driverId'] = $row['driverId'];
                        if (array_key_exists('helperId', $row)) $updateData['helperId'] = $row['helperId'];
                        $updateData['outDriverInfo'] = !empty($row['outDriverInfo'])
                            ? json_encode($row['outDriverInfo'])
                            : null;
                    }

                    DB::table('delivery_infos')
                        ->where('id', $row['deliveryId'])
                        ->update($updateData);

                    $updated++;
                } catch (\Throwable $e) {
                    $failed[] = ['deliveryId' => $row['deliveryId'], 'error' => $e->getMessage()];
                }
            }

            DB::commit();
            return response()->json([
                'success' => true,
                'updatedCount' => $updated,
                'failed' => $failed,
                'message' => 'Bulk delivery info update completed',
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Bulk update failed', 500);
        }
    }


    // ------------------------------------------------------------------

    public function updateSingleOrMultiDeliveryold(Request $request)
    {
        // --- sanitize sub ids: "" -> null so exists rule doesn't trigger incorrectly
        $subsSan = (array) $request->input('subDeliveries', []);
        foreach ($subsSan as $i => $row) {
            if (array_key_exists('id', $row) && ($row['id'] === '' || $row['id'] === null)) {
                $subsSan[$i]['id'] = null;
            }
        }
        $request->merge(['subDeliveries' => $subsSan]);

        // keep raw copies (include fields not whitelisted in validation)
        $mainRaw = (array) $request->input('mainDelivery', []);
        $subsRaw = (array) $request->input('subDeliveries', []);

        $saleId = (int) $request->input('saleId');

        // ===== Validation (safe subset) =====
        $validated = $request->validate([
            'saleId'                  => ['required', 'integer', 'exists:chicks_sales,id'],
            'isSubDeliveries'         => ['required'], // we'll coerce strictly below

            'mainDelivery'            => ['required', 'array'],
            'mainDelivery.id'         => [
                'required',
                'integer',
                Rule::exists('delivery_infos', 'id')
                    ->where(fn($q) => $q->where('saleId', $saleId)->whereNull('deleted_at')),
            ],
            'mainDelivery.products'   => ['nullable', 'array'],

            'subDeliveries'           => ['nullable', 'array'],
            'subDeliveries.*.id'      => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('delivery_infos', 'id')
                    ->where(fn($q) => $q->where('saleId', $saleId)->whereNull('deleted_at')),
            ],
            'subDeliveries.*.products' => ['nullable', 'array'],
        ], [
            'mainDelivery.id.exists'     => 'Main delivery not found for this sale.',
            'subDeliveries.*.id.exists'  => 'One of the sub deliveries does not belong to this sale or was deleted.',
        ]);

        // Strict boolean handling (string "false" → false)
        $isSplit = filter_var($validated['isSubDeliveries'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) === true;

        $saleId  = (int)$validated['saleId'];
        $mainVal = (array)$validated['mainDelivery'];          // validated main (id + products)
        $subsVal = (array)($validated['subDeliveries'] ?? []); // validated subs (ids + products)

        // ===== Block invalid sale statuses =====
        /** @var ChicksSales $sale */
        $sale = ChicksSales::select('id', 'status')->find($saleId);
        if (!$sale) {
            return response()->json(['success' => false, 'message' => 'Sale not found.'], 404);
        }
        $saleStatus = strtolower((string)$sale->status);
        if (in_array($saleStatus, ['declined', 'decline', 'delivered'], true)) {
            return response()->json([
                'success' => false,
                'message' => "Cannot update deliveries: sale status is '{$sale->status}'.",
            ], 422);
        }

        // Collect targeted delivery IDs
        $targetIds = [(int)$mainVal['id']];
        foreach ($subsVal as $sd) {
            if (!empty($sd['id'])) $targetIds[] = (int)$sd['id'];
        }
        $targetIds = array_values(array_unique(array_filter($targetIds)));

        // Block if any targeted delivery is shipped/delivered
        if (!empty($targetIds)) {
            $lockedExists = DeliveryInfo::whereIn('id', $targetIds)
                ->whereIn(DB::raw('LOWER(status)'), ['shipped', 'delivered'])
                ->exists();
            if ($lockedExists) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot update: one or more selected deliveries are already Shipped or Delivered.',
                ], 422);
            }
        }

        // ===== Helpers =====
        $getRouteId = function ($row) {
            // routeId numeric or numeric-string
            if (isset($row['routeId']) && $row['routeId'] !== '' && $row['routeId'] !== null && is_numeric($row['routeId'])) {
                return (int)$row['routeId'];
            }
            // route numeric (e.g., 11)
            if (isset($row['route']) && is_numeric($row['route'])) {
                return (int)$row['route'];
            }
            // route label like "(11) Cumilla To Blank"
            if (!empty($row['route']) && is_string($row['route'])) {
                if (preg_match('/^\s*\(?\s*(\d+)\s*\)?\s*/', $row['route'], $m)) return (int)$m[1];
            }
            return null;
        };

        // --- Replace your existing $norm with this ---
        $norm = function (array $products) {
            $m = [];
            foreach ($products as $p) {
                $pId = (int)($p['productId'] ?? 0);
                if ($pId <= 0) continue;

                $batch = trim((string)($p['batchNo'] ?? ''));
                $k = $pId . '|' . $batch;

                // treat payload "quantity" as shipped qty contribution
                $incomingQty = (int)round((float)($p['quantity'] ?? 0));

                // If caller sends dQty/recQty/sQty explicitly, respect them;
                // otherwise leave as null (so we can fall back to DB values later).
                $in_dQty  = array_key_exists('dQty',  $p) ? (int)round((float)$p['dQty'])  : null;
                $in_sQty  = array_key_exists('sQty',  $p) ? (int)round((float)$p['sQty'])  : null;
                $in_rec   = array_key_exists('recQty', $p) ? (int)round((float)$p['recQty']) : null;

                // Add payload "quantity" into sQty (increment)
                $sQtyFromPayload = ($in_sQty ?? 0) + $incomingQty;

                $m[$k] = [
                    'pId'         => $pId,
                    'invoiceName' => $p['productname'] ?? null,
                    'batchNo'     => $batch !== '' ? $batch : null,

                    // keep null so upsert can use DB value when you didn't send dQty
                    'dQty'        => $in_dQty,               // null means "do not change"
                    'sQty'        => $sQtyFromPayload,       // may be 0 if nothing sent
                    'recQty'      => $in_rec,                // null means "do not change"
                ];
            }
            return $m;
        };


        $loadDetails = function (int $deliveryId) {
            $rows = DeliveryDetail::where('deliveryId', $deliveryId)->get();
            $m = [];
            foreach ($rows as $r) {
                $k = ((int)$r->pId) . '|' . (string)($r->batchNo ?? '');
                $m[$k] = [
                    'pId'        => (int)$r->pId,
                    'invoiceName' => $r->invoiceName,
                    'batchNo'    => $r->batchNo,
                    'dQty'       => (int)$r->dQty,
                    'sQty'       => (int)$r->sQty,
                    'recQty'     => (int)$r->recQty,
                    'id'         => (int)$r->id,
                ];
            }
            return $m;
        };

        // --- Replace your existing $upsertDetails with this ---
        $upsertDetails = function (int $deliveryId, array $values) {
            $existing = DeliveryDetail::where('deliveryId', $deliveryId)->get()->keyBy(function ($r) {
                return ((int)$r->pId) . '|' . (string)($r->batchNo ?? '');
            });

            $keep = [];
            foreach ($values as $in) {
                $k = $in['pId'] . '|' . (string)($in['batchNo'] ?? '');

                if (isset($existing[$k])) {
                    $det = $existing[$k];

                    // dQty: if input provided, use it; else keep DB value
                    $d = is_null($in['dQty']) ? (int)$det->dQty : (int)$in['dQty'];

                    // sQty/recQty: if null, keep DB value; else use input
                    $s = is_null($in['sQty'])   ? (int)$det->sQty   : (int)$in['sQty'];
                    $r = is_null($in['recQty']) ? (int)$det->recQty : (int)$in['recQty'];

                    // If dQty not provided but sQty > dQty (rare), bump dQty up to sQty minimally
                    if ($d < $s) $d = $s;
                    if ($r > $d) $r = $d;
                    if ($s > $d) $s = $d;

                    $det->invoiceName = $in['invoiceName'];
                    $det->dQty = $d;
                    $det->sQty = $s;
                    $det->recQty = $r;
                    $det->save();
                    $keep[] = (int)$det->id;
                } else {
                    // New row
                    $det = new DeliveryDetail();
                    $det->deliveryId = $deliveryId;
                    $det->pId        = $in['pId'];
                    $det->invoiceName = $in['invoiceName'];
                    $det->batchNo    = $in['batchNo'];

                    // For inserts: if dQty is not sent, let dQty be at least sQty (or 0)
                    $in_d = is_null($in['dQty']) ? 0 : (int)$in['dQty'];
                    $in_s = is_null($in['sQty']) ? 0 : (int)$in['sQty'];
                    $in_r = is_null($in['recQty']) ? 0 : (int)$in['recQty'];

                    $d = max($in_d, $in_s);
                    $s = min($in_s, $d);
                    $r = min($in_r, $d);

                    $det->dQty = $d;
                    $det->sQty = $s;
                    $det->recQty = $r;
                    $det->note = null;
                    $det->save();
                    $keep[] = (int)$det->id;
                }
            }

            if ($keep) {
                DeliveryDetail::where('deliveryId', $deliveryId)->whereNotIn('id', $keep)->delete();
            } else {
                DeliveryDetail::where('deliveryId', $deliveryId)->delete();
            }
        };


        $updatedIds = [];
        $deletedIds = [];
        $routesSaved = [];
        $mainRouteSaved = null;

        try {
            DB::transaction(function () use (
                $saleId,
                $isSplit,
                $mainVal,
                $mainRaw,
                $subsVal,
                $subsRaw,
                $getRouteId,
                $norm,
                $loadDetails,
                $upsertDetails,
                &$updatedIds,
                &$deletedIds,
                &$routesSaved,
                &$mainRouteSaved
            ) {
                $mainInfo = DeliveryInfo::lockForUpdate()->findOrFail((int)$mainVal['id']);
                $saleRow  = ChicksSales::lockForUpdate()->findOrFail($saleId);

                // Resolve route from RAW (so label/routeId survive validation)
                $newRouteId = $getRouteId($mainRaw);
                if ($newRouteId === null) {
                    $newRouteId = Schema::hasColumn($mainInfo->getTable(), 'routeId')
                        ? $mainInfo->routeId
                        : ($mainInfo->route_id ?? null);
                }
                $mainRouteSaved = $newRouteId !== null ? (int)$newRouteId : null;

                // defaults derived from main
                $defaults = [
                    'dealerId'     => $mainInfo->dealerId,
                    'sectorId'     => $mainInfo->sectorId,
                    'invoiceDate'  => $mainInfo->invoiceDate,
                    'deliveryDate' => $mainInfo->deliveryDate,
                    'routeId'      => $newRouteId,
                ];

                $mainDB = $loadDetails((int)$mainInfo->id);
                $mainIn = $norm((array)($mainVal['products'] ?? []));

                if ($isSplit) {
                    // ===== SINGLE -> MULTI (split) =====
                    $sumSub = [];
                    foreach ($subsRaw as $i => $sdRaw) {
                        // merge validated products (safe) into raw row
                        $sdProducts = $subsVal[$i]['products'] ?? ($sdRaw['products'] ?? []);
                        $sdRow      = $sdRaw;
                        $sdRow['products'] = $sdProducts;

                        // create/update SUB using RAW (for route/address) + defaults
                        $routeId = $getRouteId($sdRow) ?? $defaults['routeId'] ?? null;
                        $d = !empty($sdRow['id'])
                            ? DeliveryInfo::lockForUpdate()->findOrFail((int)$sdRow['id'])
                            : new DeliveryInfo();

                        $d->saleId      = $saleId;
                        $d->dealerId    = $sdRow['dealerId']    ?? ($defaults['dealerId']    ?? null);
                        $d->sectorId    = $sdRow['sectorId']    ?? ($defaults['sectorId']    ?? null);
                        $d->invoiceDate = $sdRow['invoiceDate'] ?? ($defaults['invoiceDate'] ?? null);
                        $d->deliveryDate = $sdRow['deliveryDate'] ?? ($defaults['deliveryDate'] ?? null);
                        if ($routeId !== null) {
                            if (Schema::hasColumn($d->getTable(), 'routeId'))     $d->routeId   = (int)$routeId;
                            elseif (Schema::hasColumn($d->getTable(), 'route_id')) $d->route_id = (int)$routeId;
                        }
                        // receiver (raw)
                        if (isset($sdRow['name']) || isset($sdRow['dealerName'])) $d->recName  = $sdRow['name'] ?? $sdRow['dealerName'];
                        if (isset($sdRow['phone'])) $d->recPhone = $sdRow['phone'];
                        if (!isset($sdRow['phone']) && isset($sdRow['dealerPhone'])) $d->recPhone = $sdRow['dealerPhone'];
                        if (isset($sdRow['address']) || isset($sdRow['dealerAddress'])) $d->dAddress = $sdRow['address'] ?? $sdRow['dealerAddress'];
                        if (Schema::hasColumn($d->getTable(), 'receiverType')) $d->receiverType = $sdRow['receiverType'] ?? 'sub';
                        if (Schema::hasColumn($d->getTable(), 'status'))       $d->status = 'pending';
                        $d->save();

                        $vals = array_values($norm((array)$sdProducts));
                        $upsertDetails($d->id, $vals);
                        $updatedIds[] = (int)$d->id;

                        foreach ($vals as $r) {
                            $k = $r['pId'] . '|' . (string)($r['batchNo'] ?? '');
                            $sumSub[$k] = ($sumSub[$k] ?? 0) + (int)$r['dQty'];
                        }
                    }

                    // main = incoming - sum(sub) (clamped) and keep sQty/recQty progress
                    $newMain = [];
                    foreach ($mainIn as $k => $r) {
                        $remain = (int)$r['dQty'] - (int)($sumSub[$k] ?? 0);
                        if ($remain < 0) $remain = 0;

                        $old = $mainDB[$k] ?? ['sQty' => 0, 'recQty' => 0];
                        $r['dQty']   = $remain;
                        $r['sQty']   = min($old['sQty'] ?? 0,  $remain);
                        $r['recQty'] = min($old['recQty'] ?? 0, $remain);
                        $newMain[$k] = $r;
                    }

                    if (Schema::hasColumn($mainInfo->getTable(), 'status')) $mainInfo->status = 'pending';
                    if ($newRouteId !== null) {
                        if (Schema::hasColumn($mainInfo->getTable(), 'routeId'))     $mainInfo->routeId   = (int)$newRouteId;
                        elseif (Schema::hasColumn($mainInfo->getTable(), 'route_id')) $mainInfo->route_id = (int)$newRouteId;
                    }
                    // receiver from RAW main
                    if (isset($mainRaw['name']) || isset($mainRaw['dealerName'])) $mainInfo->recName  = $mainRaw['name'] ?? $mainRaw['dealerName'];
                    if (isset($mainRaw['phone'])) $mainInfo->recPhone = $mainRaw['phone'];
                    if (!isset($mainRaw['phone']) && isset($mainRaw['dealerPhone'])) $mainInfo->recPhone = $mainRaw['dealerPhone'];
                    if (isset($mainRaw['address']) || isset($mainRaw['dealerAddress'])) $mainInfo->dAddress = $mainRaw['address'] ?? $mainRaw['dealerAddress'];
                    $mainInfo->save();

                    $upsertDetails((int)$mainInfo->id, array_values($newMain));
                    $updatedIds[] = (int)$mainInfo->id;
                } else {
                    // ===== MULTI -> SINGLE (merge) =====
                    $totals = [];

                    $mainDB = $loadDetails((int)$mainInfo->id);
                    foreach ($mainDB as $k => $r) {
                        $totals[$k] = [
                            'pId' => $r['pId'],
                            'invoiceName' => $r['invoiceName'],
                            'batchNo' => $r['batchNo'],
                            'dQty' => (int)$r['dQty'],
                            'sQty' => (int)$r['sQty'],
                            'recQty' => (int)$r['recQty'],
                        ];
                    }
                    foreach ($norm((array)($mainVal['products'] ?? [])) as $k => $r) {
                        $totals[$k] = $totals[$k] ?? ['pId' => $r['pId'], 'invoiceName' => $r['invoiceName'], 'batchNo' => $r['batchNo'], 'dQty' => 0, 'sQty' => 0, 'recQty' => 0];
                        $totals[$k]['dQty']  += (int)$r['dQty'];
                        $totals[$k]['sQty']  += (int)$r['sQty'];
                        $totals[$k]['recQty'] += (int)$r['recQty'];
                    }

                    // fold in subs: products from validated (by index), route/address from raw if needed (not required here)
                    $subIds = [];
                    foreach ($subsVal as $i => $sdVal) {
                        if (!empty($sdVal['id'])) $subIds[] = (int)$sdVal['id'];

                        if (!empty($sdVal['id'])) {
                            foreach ($loadDetails((int)$sdVal['id']) as $k => $r) {
                                $totals[$k] = $totals[$k] ?? ['pId' => $r['pId'], 'invoiceName' => $r['invoiceName'], 'batchNo' => $r['batchNo'], 'dQty' => 0, 'sQty' => 0, 'recQty' => 0];
                                $totals[$k]['dQty']  += (int)$r['dQty'];
                                $totals[$k]['sQty']  += (int)$r['sQty'];
                                $totals[$k]['recQty'] += (int)$r['recQty'];
                            }
                        }
                        foreach ($norm((array)($sdVal['products'] ?? [])) as $k => $r) {
                            $totals[$k] = $totals[$k] ?? ['pId' => $r['pId'], 'invoiceName' => $r['invoiceName'], 'batchNo' => $r['batchNo'], 'dQty' => 0, 'sQty' => 0, 'recQty' => 0];
                            $totals[$k]['dQty']  += (int)$r['dQty'];
                            $totals[$k]['sQty']  += (int)$r['sQty'];
                            $totals[$k]['recQty'] += (int)$r['recQty'];
                        }
                    }

                    foreach ($totals as &$t) {
                        // Make allocation at least what’s shipped/received
                        if ($t['dQty'] < $t['sQty'])   $t['dQty'] = $t['sQty'];
                        if ($t['dQty'] < $t['recQty']) $t['dQty'] = $t['recQty'];

                        // Safety: keep invariant sQty, recQty <= dQty
                        if ($t['sQty']  > $t['dQty'])  $t['sQty']  = $t['dQty'];
                        if ($t['recQty'] > $t['dQty'])  $t['recQty'] = $t['dQty'];
                    }
                    unset($t);


                    if (Schema::hasColumn($mainInfo->getTable(), 'status')) $mainInfo->status = 'pending';
                    if ($newRouteId !== null) {
                        if (Schema::hasColumn($mainInfo->getTable(), 'routeId'))     $mainInfo->routeId   = (int)$newRouteId;
                        elseif (Schema::hasColumn($mainInfo->getTable(), 'route_id')) $mainInfo->route_id = (int)$newRouteId;
                    }
                    if (Schema::hasColumn($mainInfo->getTable(), 'receiverType')) $mainInfo->receiverType = 'main';

                    // receiver from RAW main
                    if (isset($mainRaw['name']) || isset($mainRaw['dealerName'])) $mainInfo->recName  = $mainRaw['name'] ?? $mainRaw['dealerName'];
                    if (isset($mainRaw['phone'])) $mainInfo->recPhone = $mainRaw['phone'];
                    if (!isset($mainRaw['phone']) && isset($mainRaw['dealerPhone'])) $mainInfo->recPhone = $mainRaw['dealerPhone'];
                    if (isset($mainRaw['address']) || isset($mainRaw['dealerAddress'])) $mainInfo->dAddress = $mainRaw['address'] ?? $mainRaw['dealerAddress'];
                    $mainInfo->save();

                    $upsertDetails((int)$mainInfo->id, array_values($totals));
                    $updatedIds[] = (int)$mainInfo->id;

                    if (!empty($subIds)) {
                        DeliveryDetail::whereIn('deliveryId', $subIds)->delete();
                        DeliveryInfo::whereIn('id', $subIds)->delete();
                        $deletedIds = $subIds;
                    }
                }

                // === Recompute routes for this sale and sync chicks_sales.routeIds ===
                $routeCol = Schema::hasColumn('delivery_infos', 'routeId')
                    ? 'routeId'
                    : (Schema::hasColumn('delivery_infos', 'route_id') ? 'route_id' : null);

                $routes = [];
                if ($routeCol !== null) {
                    $routes = DeliveryInfo::where('saleId', $saleId)
                        ->whereNull('deleted_at')
                        ->pluck($routeCol)
                        ->filter(fn($v) => $v !== null && $v !== '')
                        ->map(fn($v) => (int)$v)
                        ->unique()
                        ->sort()
                        ->values()
                        ->all();  // e.g., [10]
                }
                $routesSaved = $routes;

                // write routeIds JSON array + main delivery address/name/phone
                try {
                    $saleRow->routeIds = $routes; // if casts ['routeIds'=>'array'] exists
                } catch (\Throwable $e) {
                    $saleRow->routeIds = json_encode($routes, JSON_UNESCAPED_UNICODE);
                }

                $receiverName  = $mainRaw['name'] ?? $mainRaw['dealerName'] ?? $mainInfo->recName;
                $receiverPhone = $mainRaw['phone'] ?? $mainRaw['dealerPhone'] ?? $mainInfo->recPhone;
                $receiverAddr  = $mainRaw['address'] ?? $mainRaw['dealerAddress'] ?? $mainInfo->dAddress;

                if (Schema::hasColumn($saleRow->getTable(), 'deliveryName'))     $saleRow->deliveryName     = $receiverName;
                if (Schema::hasColumn($saleRow->getTable(), 'delivery_name'))    $saleRow->delivery_name    = $receiverName;
                if (Schema::hasColumn($saleRow->getTable(), 'deliveryPhone'))    $saleRow->deliveryPhone    = $receiverPhone;
                if (Schema::hasColumn($saleRow->getTable(), 'delivery_phone'))   $saleRow->delivery_phone   = $receiverPhone;
                if (Schema::hasColumn($saleRow->getTable(), 'deliveryAddress'))  $saleRow->deliveryAddress  = $receiverAddr;
                if (Schema::hasColumn($saleRow->getTable(), 'delivery_address')) $saleRow->delivery_address = $receiverAddr;

                $saleRow->save();
            });
        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'VALIDATION_FAILED', 'Failed to update deliveries', 422);
        }

        return response()->json([
            'success' => true,
            'message' => $isSplit ? 'Split to sub-deliveries completed' : 'Merged to single delivery completed',
            'saleId'  => $saleId,
            'main_delivery_routeId'   => $mainRouteSaved, // should now be 10 for your payload
            'routeIds_saved_in_sales' => $routesSaved,     // e.g., [10]
            'updatedDeliveryIds'      => $updatedIds,
            'deletedSubDeliveryIds'   => $deletedIds,
        ], 200);
    }

    public function updateSingleOrMultiDelivery0000000000000(Request $request)
    {
        // ---- Keep raw copies
        $mainRaw = (array) $request->input('mainDelivery', []);
        $subsRaw = (array) $request->input('subDeliveries', []);
        $saleId  = (int) $request->input('saleId');

        // ---- Validation: IDs must belong to this sale; products are ignored entirely
        $validated = $request->validate([
            'saleId'                     => ['required', 'integer', 'exists:chicks_sales,id'],
            'isSubDeliveries'            => ['required'], // still required to know intent (true/false)
            'mainDelivery'               => ['required', 'array'],
            'mainDelivery.id'            => [
                'required',
                'integer',
                Rule::exists('delivery_infos', 'id')
                    ->where(fn($q) => $q->where('saleId', $saleId)->whereNull('deleted_at')),
            ],
            'subDeliveries'              => ['nullable', 'array'],
            'subDeliveries.*.id'         => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('delivery_infos', 'id')
                    ->where(fn($q) => $q->where('saleId', $saleId)->whereNull('deleted_at')),
            ],
        ], [
            'mainDelivery.id.exists'    => 'Main delivery not found for this sale.',
            'subDeliveries.*.id.exists' => 'One of the sub deliveries does not belong to this sale or was deleted.',
        ]);

        // boolean
        $isSplit = filter_var($validated['isSubDeliveries'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) === true;

        // helper: resolve routeId from route/routeId/label "(11) Name"
        $getRouteId = function ($row) {
            if (isset($row['routeId']) && $row['routeId'] !== '' && $row['routeId'] !== null && is_numeric($row['routeId'])) {
                return (int) $row['routeId'];
            }
            if (isset($row['route']) && is_numeric($row['route'])) {
                return (int) $row['route'];
            }
            if (!empty($row['route']) && is_string($row['route'])) {
                if (preg_match('/^\s*\(?\s*(\d+)\s*\)?/u', $row['route'], $m)) {
                    return (int) $m[1];
                }
            }
            return null;
        };

        // figure out which physical column we have for routes on delivery_infos
        $routeCol = Schema::hasColumn('delivery_infos', 'routeId')
            ? 'routeId'
            : (Schema::hasColumn('delivery_infos', 'route_id') ? 'route_id' : null);

        if ($routeCol === null) {
            return response()->json([
                'success' => false,
                'message' => 'delivery_infos has no routeId/route_id column.',
            ], 422);
        }

        // IDs to target
        $targetIds = [(int) $validated['mainDelivery']['id']];
        foreach ((array) ($validated['subDeliveries'] ?? []) as $sd) {
            if (!empty($sd['id'])) $targetIds[] = (int) $sd['id'];
        }
        $targetIds = array_values(array_unique(array_filter($targetIds)));

        // Block sale status declined/delivered same as your main method
        $sale = ChicksSales::select('id', 'status')->find($saleId);
        if (!$sale) {
            return response()->json(['success' => false, 'message' => 'Sale not found.'], 404);
        }
        $saleStatus = strtolower((string) $sale->status);
        if (in_array($saleStatus, ['declined', 'decline', 'delivered'], true)) {
            return response()->json([
                'success' => false,
                'message' => "Cannot update routes: sale status is '{$sale->status}'.",
            ], 422);
        }

        // Block if any targeted delivery is shipped/delivered
        if (!empty($targetIds)) {
            $lockedExists = DeliveryInfo::whereIn('id', $targetIds)
                ->whereIn(DB::raw('LOWER(status)'), ['shipped', 'delivered'])
                ->exists();
            if ($lockedExists) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot update routes: one or more selected deliveries are already Shipped or Delivered.',
                ], 422);
            }
        }

        $changes = [];
        try {
            DB::transaction(function () use (
                $saleId,
                $validated,
                $mainRaw,
                $subsRaw,
                $getRouteId,
                $routeCol,
                &$changes
            ) {
                // MAIN: lock & update only route column if route provided
                /** @var DeliveryInfo $main */
                $main = DeliveryInfo::lockForUpdate()->findOrFail((int) $validated['mainDelivery']['id']);
                $beforeMain = $main->$routeCol;

                $newMainRoute = $getRouteId($mainRaw);
                if ($newMainRoute !== null) {
                    $main->$routeCol = (int) $newMainRoute;
                    $main->save();
                }
                $changes['main'] = [
                    'id' => (int) $main->id,
                    'previous' => (int) $beforeMain,
                    'updated'  => (int) ($newMainRoute ?? $beforeMain),
                    'changed'  => ($newMainRoute !== null) && ((int)$beforeMain !== (int)$newMainRoute),
                ];

                // SUBS: only if provided; update ONLY route column
                $changes['subs'] = [];
                foreach ((array) ($validated['subDeliveries'] ?? []) as $i => $sd) {
                    if (empty($sd['id'])) continue;

                    /** @var DeliveryInfo $sub */
                    $sub = DeliveryInfo::lockForUpdate()->findOrFail((int) $sd['id']);
                    $before = $sub->$routeCol;

                    // Prefer raw by index if present; otherwise use sd
                    $sdRaw = is_array($subsRaw) && array_key_exists($i, $subsRaw) ? (array) $subsRaw[$i] : (array) $sd;
                    $newRoute = $getRouteId($sdRaw);

                    if ($newRoute !== null) {
                        $sub->$routeCol = (int) $newRoute;
                        $sub->save();
                    }

                    $changes['subs'][] = [
                        'id'       => (int) $sub->id,
                        'previous' => (int) $before,
                        'updated'  => (int) ($newRoute ?? $before),
                        'changed'  => ($newRoute !== null) && ((int)$before !== (int)$newRoute),
                    ];
                }

                // Recompute routeIds for the sale (do NOT touch anything else on chicks_sales)
                $routes = DeliveryInfo::where('saleId', $saleId)
                    ->whereNull('deleted_at')
                    ->pluck($routeCol)
                    ->filter(fn($v) => $v !== null && $v !== '')
                    ->map(fn($v) => (int) $v)
                    ->unique()
                    ->sort()
                    ->values()
                    ->all();

                $saleRow = ChicksSales::lockForUpdate()->findOrFail($saleId);
                try {
                    $saleRow->routeIds = $routes; // if casts exist
                } catch (\Throwable $e) {
                    $saleRow->routeIds = json_encode($routes, JSON_UNESCAPED_UNICODE);
                }
                $saleRow->save();

                $changes['routeIds_saved_in_sales'] = $routes;
            });
        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'VALIDATION_FAILED', 'Failed to update delivery routes', 422);
        }

        // Determine if anything actually changed
        $anyChanged = ($changes['main']['changed'] ?? false)
            || collect($changes['subs'] ?? [])->contains(fn($r) => $r['changed'] ?? false);

        return response()->json([
            'success' => true,
            'message' => $anyChanged
                ? 'Routes updated successfully (no other fields touched).'
                : 'No changes detected (routes are already up to date).',
            'saleId'  => $saleId,
            'result'  => $changes,
        ], 200);
    }

    public function updateSingleOrMultiDelivery(Request $request)
    {
        // Raw copies
        $mainRaw = (array) $request->input('mainDelivery', []);
        $subsRaw = (array) $request->input('subDeliveries', []);
        $saleId  = (int) $request->input('saleId');

        // Validation
        $validated = $request->validate([
            'saleId'                     => ['required', 'integer', 'exists:chicks_sales,id'],
            'isSubDeliveries'            => ['required'],
            'mainDelivery'               => ['required', 'array'],
            'mainDelivery.id'            => [
                'required',
                'integer',
                Rule::exists('delivery_infos', 'id')
                    ->where(fn($q) => $q->where('saleId', $saleId)->whereNull('deleted_at')),
            ],
            'subDeliveries'              => ['nullable', 'array'],
            'subDeliveries.*.id'         => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('delivery_infos', 'id')
                    ->where(fn($q) => $q->where('saleId', $saleId)->whereNull('deleted_at')),
            ],
        ], [
            'mainDelivery.id.exists'    => 'Main delivery not found for this sale.',
            'subDeliveries.*.id.exists' => 'One of the sub deliveries does not belong to this sale or was deleted.',
        ]);

        // Helper: detect assoc
        if (!function_exists('is_assoc')) {
            function is_assoc(array $arr): bool
            {
                return array_keys($arr) !== range(0, count($arr) - 1);
            }
        }

        // Helper: normalize route id from route/routeId/"(11) Name"
        $getRouteId = function ($row) {
            if (isset($row['routeId']) && $row['routeId'] !== '' && $row['routeId'] !== null && is_numeric($row['routeId'])) {
                return (int) $row['routeId'];
            }
            if (isset($row['route']) && is_numeric($row['route'])) {
                return (int) $row['route'];
            }
            if (!empty($row['route']) && is_string($row['route'])) {
                if (preg_match('/^\s*\(?\s*(\d+)\s*\)?/u', $row['route'], $m)) {
                    return (int) $m[1];
                }
            }
            return null;
        };

        // ===== helpers: lookup/apply/clear (by routeId + deliveryDate) =====

        // Find latest assignment on same route+deliveryDate (exclude current row)
        $fetchLatestAssignment = function (?int $routeId, ?string $deliveryDate, ?int $excludeId = null): ?DeliveryInfo {
            if (!$routeId || !$deliveryDate) return null;

            $q = DeliveryInfo::where('routeId', $routeId)
                ->whereDate('deliveryDate', $deliveryDate)
                ->where(function ($q) {
                    $q->whereNotNull('driverId')
                        ->orWhereNotNull('helperId')
                        ->orWhereNotNull('vehicleId')
                        ->orWhereNotNull('outDriverInfo')
                        ->orWhereNotNull('isOurEmployee')
                        ->orWhereNotNull('isOutDriver');
                });

            if (!empty($excludeId)) {
                $q->where('id', '<>', $excludeId); // exclude self
            }

            return $q->orderByDesc('updated_at')->first();
        };

        // Apply from source only where target fields are empty/null (request wins)
        $applyAssignmentIfMissing = function (DeliveryInfo $target, ?DeliveryInfo $source): void {
            if (!$source) return;

            if (empty($target->driverId))         $target->driverId      = $source->driverId;
            if (empty($target->helperId))         $target->helperId      = $source->helperId;
            if (empty($target->vehicleId))        $target->vehicleId     = $source->vehicleId;
            if (empty($target->outDriverInfo))    $target->outDriverInfo = $source->outDriverInfo; // expects $casts

            if (is_null($target->isOurEmployee))  $target->isOurEmployee = $source->isOurEmployee;
            if (is_null($target->isOutDriver))    $target->isOutDriver   = $source->isOutDriver;
        };

        // No source found → clear to null if request didn't provide these fields
        $clearAssignmentsIfNotProvided = function (DeliveryInfo $target, array $input): void {
            if (!array_key_exists('driverId', $input))         $target->driverId      = null;
            if (!array_key_exists('helperId', $input))         $target->helperId      = null;
            if (!array_key_exists('vehicleId', $input))        $target->vehicleId     = null;
            if (!array_key_exists('outDriverInfo', $input))    $target->outDriverInfo = null;

            // If your columns are NOT NULL booleans, set false instead of null.
            if (!array_key_exists('isOurEmployee', $input))    $target->isOurEmployee = null; // or false
            if (!array_key_exists('isOutDriver', $input))      $target->isOutDriver   = null; // or false
        };

        // Route column name
        $routeCol = Schema::hasColumn('delivery_infos', 'routeId')
            ? 'routeId'
            : (Schema::hasColumn('delivery_infos', 'route_id') ? 'route_id' : null);

        if ($routeCol === null) {
            return response()->json([
                'success' => false,
                'message' => 'delivery_infos has no routeId/route_id column.',
            ], 422);
        }

        // Sale status blocks
        $sale = ChicksSales::select('id', 'status')->find($saleId);
        if (!$sale) return response()->json(['success' => false, 'message' => 'Sale not found.'], 404);

        $saleStatus = strtolower((string) $sale->status);
        if (in_array($saleStatus, ['declined', 'decline', 'delivered'], true)) {
            return response()->json([
                'success' => false,
                'message' => "Cannot update routes: sale status is '{$sale->status}'.",
            ], 422);
        }

        // Target delivery ids
        $targetIds = [(int) $validated['mainDelivery']['id']];
        foreach ((array) ($validated['subDeliveries'] ?? []) as $sd) {
            if (!empty($sd['id'])) $targetIds[] = (int) $sd['id'];
        }

        // Lock check: shipped/delivered cannot update
        if (!empty($targetIds)) {
            $lockedExists = DeliveryInfo::whereIn('id', $targetIds)
                ->whereIn(DB::raw('LOWER(status)'), ['shipped', 'delivered'])
                ->exists();
            if ($lockedExists) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot update routes: one or more selected deliveries are already Shipped or Delivered.',
                ], 422);
            }
        }

        $changes = [];
        try {
            DB::transaction(function () use (
                $saleId,
                $validated,
                $mainRaw,
                $subsRaw,
                $getRouteId,
                $routeCol,
                $fetchLatestAssignment,
                $applyAssignmentIfMissing,
                $clearAssignmentsIfNotProvided,
                &$changes
            ) {
                // ========== MAIN ==========
                /** @var DeliveryInfo $main */
                $main = DeliveryInfo::lockForUpdate()->findOrFail((int) $validated['mainDelivery']['id']);
                $beforeMain = $main->$routeCol;

                $newMainRoute = $getRouteId($mainRaw);
                if ($newMainRoute !== null) {
                    $main->$routeCol = (int) $newMainRoute;
                    $main->save();
                }
                $routeChangedMain = ($newMainRoute !== null) && ((int)$beforeMain !== (int)$newMainRoute);

                // Apply/clear assignments (by routeId + deliveryDate, excluding self)
                $hasAnyAssignedMain =
                    $main->driverId || $main->helperId || $main->vehicleId || $main->outDriverInfo
                    || !is_null($main->isOurEmployee) || !is_null($main->isOutDriver);

                if (!empty($newMainRoute) && ($routeChangedMain || !$hasAnyAssignedMain)) {
                    $src = $fetchLatestAssignment((int)$newMainRoute, $main->deliveryDate, (int)$main->id);
                    if ($src) {
                        $applyAssignmentIfMissing($main, $src);
                        $main->save();
                    } else {
                        $clearAssignmentsIfNotProvided($main, $mainRaw);
                        $main->save();
                    }
                }

                $changes['main'] = [
                    'id'       => (int) $main->id,
                    'previous' => (int) $beforeMain,
                    'updated'  => (int) ($newMainRoute ?? $beforeMain),
                    'changed'  => $routeChangedMain,
                ];

                // ========== SUBS ==========
                $changes['subs'] = [];
                foreach ((array) ($validated['subDeliveries'] ?? []) as $i => $sd) {
                    if (empty($sd['id'])) continue;

                    /** @var DeliveryInfo $sub */
                    $sub = DeliveryInfo::lockForUpdate()->findOrFail((int) $sd['id']);
                    $before = $sub->$routeCol;

                    $sdRaw = is_array($subsRaw) && array_key_exists($i, $subsRaw) ? (array) $subsRaw[$i] : (array) $sd;
                    $newRoute = $getRouteId($sdRaw);

                    if ($newRoute !== null) {
                        $sub->$routeCol = (int) $newRoute;
                        $sub->save();
                    }
                    $routeChangedSub = ($newRoute !== null) && ((int)$before !== (int)$newRoute);

                    $hasAnyAssignedSub =
                        $sub->driverId || $sub->helperId || $sub->vehicleId || $sub->outDriverInfo
                        || !is_null($sub->isOurEmployee) || !is_null($sub->isOutDriver);

                    if (!empty($newRoute) && ($routeChangedSub || !$hasAnyAssignedSub)) {
                        $src = $fetchLatestAssignment((int)$newRoute, $sub->deliveryDate, (int)$sub->id);
                        if ($src) {
                            $applyAssignmentIfMissing($sub, $src);
                            $sub->save();
                        } else {
                            $clearAssignmentsIfNotProvided($sub, $sdRaw);
                            $sub->save();
                        }
                    }

                    $changes['subs'][] = [
                        'id'       => (int) $sub->id,
                        'previous' => (int) $before,
                        'updated'  => (int) ($newRoute ?? $before),
                        'changed'  => $routeChangedSub,
                    ];
                }

                // Recompute routeIds for sale (do not touch other fields)
                $routes = DeliveryInfo::where('saleId', $saleId)
                    ->whereNull('deleted_at')
                    ->pluck($routeCol)
                    ->filter(fn($v) => $v !== null && $v !== '')
                    ->map(fn($v) => (int) $v)
                    ->unique()
                    ->sort()
                    ->values()
                    ->all();

                $saleRow = ChicksSales::lockForUpdate()->findOrFail($saleId);
                try {
                    $saleRow->routeIds = $routes;
                } catch (\Throwable $e) {
                    $saleRow->routeIds = json_encode($routes, JSON_UNESCAPED_UNICODE);
                }
                $saleRow->save();

                $changes['routeIds_saved_in_sales'] = $routes;
            });
        } catch (\Throwable $e) {
            return \App\Support\ApiError::from($e, 'VALIDATION_FAILED', 'Failed to update delivery routes', 422);
        }

        $anyChanged = ($changes['main']['changed'] ?? false)
            || collect($changes['subs'] ?? [])->contains(fn($r) => $r['changed'] ?? false);

        return response()->json([
            'success' => true,
            'message' => $anyChanged
                ? 'Routes updated successfully (driver/helper/vehicle/outDriverInfo/isOurEmployee/isOutDriver applied/cleared using routeId+deliveryDate).'
                : 'No changes detected (routes are already up to date).',
            'saleId'  => $saleId,
            'result'  => $changes,
        ], 200);
    }


    public function multiStatusUpdate(Request $request)
    {
        $request->validate([
            'ids'    => ['required', 'array', 'min:1'],
            'ids.*'  => ['integer'],
            'status' => ['required', 'string', 'in:pending,approved,declined'],
        ]);

        $ids = collect($request->ids)->unique()->values();

        $foundIds = DeliveryInfo::whereIn('id', $ids)->pluck('id');

        $missing = $ids->diff($foundIds);

        if ($missing->isNotEmpty()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Some ids were not found.',
                'missing_ids' => $missing->values(),
            ], 422);
        }

        $updated = DeliveryInfo::whereIn('id', $foundIds)->update([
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

    public function markDeliveryDelivered(Request $request, int $deliveryId)
    {
        DB::beginTransaction();

        try {
            /** @var DeliveryInfo $delivery */
            $delivery = DeliveryInfo::with(['sale', 'details'])->lockForUpdate()->findOrFail($deliveryId);

            // === Business guards ===
            $sale = $delivery->sale;
            if (!$sale) {
                return response()->json(['message' => 'Parent sale not found.'], 404);
            }

            $saleStatus = strtolower((string)$sale->status);
            if (in_array($saleStatus, ['declined', 'decline', 'delivered'], true)) {
                return response()->json([
                    'message' => "Cannot update: sale status is '{$sale->status}'.",
                ], 422);
            }

            $current = strtolower((string)$delivery->status);
            if (in_array($current, ['shipped', 'delivered'], true)) {
                return response()->json([
                    'message' => "Cannot update: this delivery is already '{$delivery->status}'.",
                ], 422);
            }

            // === Apply recQty logic from request (if provided) ===
            $detailsById = $delivery->details->keyBy('id');
            $lines = $request->input('main.products', []);

            foreach ($lines as $line) {
                if (empty($line['id']) || !$detailsById->has($line['id'])) {
                    continue; // skip invalid or missing detail ids
                }

                /** @var DeliveryDetail $dd */
                $dd = $detailsById->get($line['id']);

                $sQty = (float)($dd->sQty ?? 0);
                $inputReturn = $line['recQty'] ?? $line['returnQty'] ?? 0;
                $returnQty = max(0, min((float)$inputReturn, $sQty)); // clamp

                $dd->recQty = $returnQty;
                $dd->dQty   = $sQty - $returnQty;
                $dd->save();
            }

            // === Mark delivery delivered ===
            $delivery->status = 'delivered';
            $delivery->appBy  = auth()->id();
            $delivery->save();

            // === Roll up delivered qty across all deliveries ===
            $deliveryIdsForSale = DeliveryInfo::where('saleId', $sale->id)->pluck('id');

            $deliveredTotals = DeliveryDetail::select([
                'pId',
                'batchNo',
                DB::raw('COALESCE(SUM(CAST("dQty" AS double precision)),0) AS totalDelivered')
            ])
                ->whereIn('deliveryId', $deliveryIdsForSale)
                ->groupBy('pId', 'batchNo')
                ->get()
                ->keyBy(fn($r) => ((int)$r->pId) . '|' . (string)($r->batchNo ?? ''));

            $saleDetails = ChicksSalesDetail::where('chicksId', $sale->id)->get();
            foreach ($saleDetails as $sd) {
                $key = ((int)$sd->pId) . '|' . (string)($sd->batchNo ?? '');
                $sumDelivered = (float)($deliveredTotals[$key]->totalDelivered ?? 0);

                $saleQty = (float)($sd->saleQty ?? 0);
                if ($sumDelivered > $saleQty) $sumDelivered = $saleQty;

                $sd->dQty = $sumDelivered;
                $sd->save();
            }

            // === Auto-close sale if all deliveries are delivered and totals match ===
            $allDelivered = DeliveryInfo::where('saleId', $sale->id)
                ->whereNull('deleted_at')
                ->get()
                ->every(fn($d) => strtolower((string)$d->status) === 'delivered');

            if ($allDelivered) {
                $sumSaleQty = (float)ChicksSalesDetail::where('chicksId', $sale->id)->sum('saleQty');
                $sumDeliveredQty = (float)DeliveryDetail::whereIn('deliveryId', $deliveryIdsForSale)->sum('dQty');

                if (bccomp((string)$sumSaleQty, (string)$sumDeliveredQty, 6) === 0) {
                    $sale->status = 'delivered';
                    $sale->appBy  = auth()->id();
                    $sale->save();
                }
            }

            DB::commit();

            return response()->json([
                'message' => 'Delivery marked as delivered and quantities updated.',
                'deliveryId' => $delivery->id,
                'saleId'     => $sale->id,
            ], 200);
        } catch (\Throwable $e) {
            DB::rollBack();
            return \App\Support\ApiError::from($e, 'REQUEST_FAILED', 'Failed to deliver', 500);
        }
    }

    ////
    public function chicksDistributionReport(Request $request)
    {
        // Defaults
        $oneYearAgo = now()->subYear()->toDateString();
        $today      = today()->toDateString();

        // Inputs
        $dealerId   = $request->input('dealerId');
        $saleIdF    = $request->input('saleId');
        $startDate  = $request->input('startDate', $oneYearAgo);
        $endDate    = $request->input('endDate', $today);
        $limit      = (int) $request->input('limit', 50);
        $search     = trim((string) $request->input('search', ''));
        $pIdRaw     = $request->input('pId');
        $ccIdRaw    = $request->input('childCategoryId');

        // Report-specific filters
        $request->validate([
            'deliveryCategory' => ['nullable', 'in:total,main,sub'],
            'vehicleId' => ['nullable', 'integer', 'exists:vehicles,id'],
        ]);
        $deliveryCategory = $request->input('deliveryCategory') ?? 'total';
        $vehicleId = $request->input('vehicleId');

        // Inclusive day range
        $startDT = Carbon::parse($startDate)->startOfDay();
        $endDT   = Carbon::parse($endDate)->endOfDay();

        // sectorId (supports "__ALL__")
        $sectorParam = $request->input('sectorId');
        $applySector = isset($sectorParam) && $sectorParam !== '' && $sectorParam !== '__ALL__';
        $sectorId    = $applySector && is_numeric($sectorParam) ? (int) $sectorParam : null;

        // status → array (case-insensitive)
        $rawStatus = $request->input('status');
        if (is_string($rawStatus)) {
            $statusIn = array_values(array_filter(array_map('trim', explode(',', $rawStatus))));
        } elseif (is_array($rawStatus)) {
            $statusIn = array_values(array_filter(array_map('trim', $rawStatus)));
        } else {
            $statusIn = [];
        }
        $statusInLower = array_map('strtolower', $statusIn);

        // routeId → array; supports routeId[]=9 or routeId=3,7 or "__ALL__"
        $rawRoute = $request->input('routeId');
        $routeAll = ($rawRoute === '__ALL__');
        if (is_string($rawRoute) && !$routeAll) {
            $routeIds = array_values(array_filter(array_map(
                fn($v) => is_numeric($v) ? (int) $v : null,
                array_map('trim', explode(',', $rawRoute))
            )));
        } elseif (is_array($rawRoute)) {
            $routeIds = array_values(array_map('intval', array_filter($rawRoute, fn($v) => is_numeric($v))));
        } else {
            $routeIds = [];
        }

        // routeId column detection
        $routeCol = Schema::hasColumn('delivery_infos', 'routeId')
            ? 'delivery_infos.routeId'
            : (Schema::hasColumn('delivery_infos', 'route_id') ? 'delivery_infos.route_id' : null);

        // numeric filters
        $pIdF  = is_numeric($pIdRaw)  ? (int) $pIdRaw  : null;
        $ccIdF = is_numeric($ccIdRaw) ? (int) $ccIdRaw : null;

        // 1) BASE — Eloquent (so we can use ->with())
        $base = DeliveryInfo::query()
            ->whereBetween('delivery_infos.invoiceDate', [$startDT, $endDT])
            ->when($applySector, fn($q) => $q->where('delivery_infos.sectorId', $sectorId))
            ->when(!empty($dealerId), fn($q) => $q->where('delivery_infos.dealerId', $dealerId))
            ->when(!empty($saleIdF), fn($q) => $q->where('delivery_infos.saleId', $saleIdF))
            ->when(!empty($statusInLower), fn($q) => $q->whereIn(DB::raw('LOWER(delivery_infos.status)'), $statusInLower))
            ->when(!$routeAll && !empty($routeIds) && $routeCol, fn($q) => $q->whereIn($routeCol, $routeIds))
            ->when($vehicleId !== null && $vehicleId !== '', fn($q) => $q->where('delivery_infos.vehicleId', $vehicleId))
            ->when($deliveryCategory !== 'total', fn($q) => $q->where('delivery_infos.receiverType', $deliveryCategory));

        // product filter
        if ($pIdF !== null) {
            $base->whereExists(function ($sub) use ($pIdF) {
                $sub->select(DB::raw(1))
                    ->from('delivery_details as dd')
                    ->whereColumn('dd.deliveryId', 'delivery_infos.id')
                    ->where('dd.pId', $pIdF);
            });
        }
        // childCategory filter
        if ($ccIdF !== null) {
            $base->whereExists(function ($sub) use ($ccIdF) {
                $sub->select(DB::raw(1))
                    ->from('delivery_details as dd')
                    ->join('products as p', 'p.id', '=', 'dd.pId')
                    ->whereColumn('dd.deliveryId', 'delivery_infos.id')
                    ->where('p.childCategoryId', $ccIdF);
            });
        }

        // 1.1) GLOBAL SEARCH
        if ($search !== '') {
            $s    = str_replace(['%', '_'], ['\%', '\_'], $search);
            $like = "%{$s}%";
            $base->where(function ($q) use ($like) {
                $q->whereRaw('"delivery_infos"."saleId"::text ILIKE ?', [$like])
                    ->orWhere('delivery_infos.recName', 'ILIKE', $like)
                    ->orWhere('delivery_infos.recPhone', 'ILIKE', $like)
                    ->orWhere('delivery_infos.dAddress', 'ILIKE', $like)
                    ->orWhere('delivery_infos.outDriverInfo', 'ILIKE', $like)
                    ->orWhere('delivery_infos.outSideVehicleInfo', 'ILIKE', $like)
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('dealers as d')
                            ->whereColumn('d.id', 'delivery_infos.dealerId')
                            ->where(function ($w) use ($like) {
                                $w->where('d.tradeName', 'ILIKE', $like)
                                    ->orWhere('d.tradeNameBn', 'ILIKE', $like)
                                    ->orWhere('d.dealerCode', 'ILIKE', $like)
                                    ->orWhere('d.contactPerson', 'ILIKE', $like)
                                    ->orWhere('d.phone', 'ILIKE', $like);
                            });
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('roads as r')
                            ->whereColumn('r.id', 'delivery_infos.routeId')
                            ->where('r.name', 'ILIKE', $like);
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('sales_employees_flat as e')
                            ->whereColumn('e.id', 'delivery_infos.driverId')
                            ->where(function ($w) use ($like) {
                                $w->where('e."employeeName"', 'ILIKE', $like)
                                    ->orWhere('e."phone_number"', 'ILIKE', $like)
                                    ->orWhere('e."officeNumber"', 'ILIKE', $like)
                                    ->orWhere('e."designationName"', 'ILIKE', $like)
                                    ->orWhere('e."departmentName"', 'ILIKE', $like);
                            });
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('sales_employees_flat as e2')
                            ->whereColumn('e2.id', 'delivery_infos.helperId')
                            ->where(function ($w) use ($like) {
                                $w->where('e2."employeeName"', 'ILIKE', $like)
                                    ->orWhere('e2."phone_number"', 'ILIKE', $like)
                                    ->orWhere('e2."officeNumber"', 'ILIKE', $like)
                                    ->orWhere('e2."designationName"', 'ILIKE', $like)
                                    ->orWhere('e2."departmentName"', 'ILIKE', $like);
                            });
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('delivery_details as dd')
                            ->join('products as p', 'p.id', '=', 'dd.pId')
                            ->leftJoin('child_categories as cc', 'cc.id', '=', 'p.childCategoryId')
                            ->whereColumn('dd.deliveryId', 'delivery_infos.id')
                            ->where(function ($w) use ($like) {
                                $w->where('p.productName', 'ILIKE', $like)
                                    ->orWhere('p.shortName',  'ILIKE', $like)
                                    ->orWhere('dd.batchNo',   'ILIKE', $like)
                                    ->orWhere('dd.invoiceName', 'ILIKE', $like)
                                    ->orWhere('cc.childCategoryName', 'ILIKE', $like);
                            });
                    })
                    ->orWhereExists(function ($sub) use ($like) {
                        $sub->select(DB::raw(1))
                            ->from('vehicles as v')
                            ->whereColumn('v.id', 'delivery_infos.vehicleId')
                            ->where(function ($w) use ($like) {
                                $w->where('v.vehicleNo',  'ILIKE', $like)
                                    ->orWhere('v.vehicleType', 'ILIKE', $like)
                                    ->orWhere('v.brand',      'ILIKE', $like)
                                    ->orWhere('v.model',      'ILIKE', $like);
                            });
                    });
            });
        }

        // 2) Group page (unique saleIds)
        $groupQuery = (clone $base)
            ->whereNotNull(DB::raw('"delivery_infos"."saleId"'))
            ->select([
                DB::raw('"delivery_infos"."saleId" as "saleId"'),
                DB::raw('MAX("delivery_infos"."invoiceDate") as last_invoice_date'),
                DB::raw('COUNT(*) as deliveries_count'),
            ])
            ->groupBy(DB::raw('"delivery_infos"."saleId"'))
            ->orderByDesc(DB::raw('MAX("delivery_infos"."invoiceDate")'));

        $groupPage = $groupQuery->paginate($limit);

        $saleIds = collect($groupPage->items())->pluck('saleId')->filter()->values()->all();
        if (empty($saleIds)) {
            return response()->json([
                'message' => 'Success!',
                'data'    => [],
                'meta'    => [
                    'current_page' => $groupPage->currentPage(),
                    'last_page'    => $groupPage->lastPage(),
                    'per_page'     => $groupPage->perPage(),
                    'total'        => $groupPage->total(),
                    'filters'      => [
                        'deliveryCategory' => $deliveryCategory,
                        'vehicleId' => $vehicleId ?: null,
                        'sectorId' => $sectorId,
                        'dealerId' => $dealerId ?: null,
                        'saleId'   => $saleIdF ?: null,
                        'status'   => $statusIn,
                        'startDate' => $startDate,
                        'endDate'  => $endDate,
                        'routeId'  => $routeIds,
                        'pId'      => $pIdF,
                        'childCategoryId' => $ccIdF,
                        'search'   => $search,
                    ],
                ],
            ]);
        }

        // 3) Fetch deliveries (Eloquent + eager loads)
        $deliveries = (clone $base)
            ->whereIn('delivery_infos.saleId', $saleIds)
            ->leftJoin('sales_employees_flat as drv', 'drv.id', '=', 'delivery_infos.driverId')
            ->leftJoin('sales_employees_flat as hlp', 'hlp.id', '=', 'delivery_infos.helperId')
            ->select([
                'delivery_infos.*',
                DB::raw('drv.id as driver_emp_id'),
                DB::raw('drv."employeeName" as driver_name'),
                DB::raw('drv."phone_number" as driver_phone'),
                DB::raw('drv."officeNumber" as driver_office_phone'),
                DB::raw('drv."designationName" as driver_designation'),
                DB::raw('drv."departmentName"  as driver_department'),
                DB::raw('hlp.id as helper_emp_id'),
                DB::raw('hlp."employeeName" as helper_name'),
                DB::raw('hlp."phone_number" as helper_phone'),
                DB::raw('hlp."officeNumber" as helper_office_phone'),
                DB::raw('hlp."designationName" as helper_designation'),
                DB::raw('hlp."departmentName"  as helper_department'),
            ])
            ->with([
                'dealer:id,tradeName,tradeNameBn,addressBn,dealerCode,contactPerson,phone',
                'sector:id,name,description',
                'chicks:id,chicksId,dealerId,salesPerson',
                'chicks.employee:id,employeeName,phone_number,officeNumber',
                'chicks.dealer:id,dealerCode,tradeName,tradeNameBn,contactPerson,phone,zoneId',
                'chicks.dealer.zone:id,zoneName',
                'road:id,name',
                'vehicle:id,vehicleNo,vehicleType,brand,model,capacityKg,boxQty',
                'deliveryDetails:id,deliveryId,pId,batchNo,sQty,recQty,invoiceName,dQty,note',
                'deliveryDetails.product:id,childCategoryId,productName,sizeOrWeight,shortName',
                'deliveryDetails.product.childCategory:id,childCategoryName',
            ])
            ->orderBy('delivery_infos.saleId')
            ->orderBy('delivery_infos.invoiceDate')
            ->orderBy('delivery_infos.id')
            ->get()
            ->groupBy('saleId');

        // 4) Row -> payload
        $rowToPayload = function ($row) use ($request) {
            $payload = (new DeliveryInfoResource($row))->toArray($request);

            $empOffice = optional(optional($row->chicks)->employee)->officeNumber;
            $empPhone  = optional(optional($row->chicks)->employee)->phone_number;

            if (isset($payload['chicks'])) {
                $payload['chicks']['employeePhone'] = $empOffice ?: $empPhone;
            }

            $payload['driverInfo'] = [
                'id'          => $row->driver_emp_id ?: $row->driverId,
                'name'        => $row->driver_name,
                'phone'       => $row->driver_office_phone ?: $row->driver_phone,
                //'phone'       => $row->driver_phone,
                'designation' => $row->driver_designation,
                'department'  => $row->driver_department,
            ];
            $payload['helperInfo'] = [
                'id'          => $row->helper_emp_id ?: $row->helperId,
                'name'        => $row->helper_name,
                'phone'       => $row->helper_office_phone ?: $row->helper_phone,
                // 'phone'       => $row->helper_phone,
                'designation' => $row->helper_designation,
                'department'  => $row->helper_department,
            ];
            return $payload;
        };

        // 5) Sale details
        $saleDetailsMap = ChicksSalesDetail::query()
            ->whereIn('chicksId', $saleIds)
            ->select([
                'id',
                'chicksId',
                'categoryId',
                'subCategoryId',
                'childCategoryId',
                'pId',
                'invoiceName',
                'saleQty',
                'dQty',
                'zonePrice',
                'salePrice',
                'batchNo',
                'note'
            ])
            ->with([
                'product:id,productName,sizeOrWeight,shortName,childCategoryId',
                'product.childCategory:id,childCategoryName',
            ])
            ->orderBy('id')
            ->get()
            ->groupBy('chicksId');

        // 6) Response
        $result = [];
        foreach ($groupPage->items() as $grp) {
            $sid        = $grp->saleId;
            $groupItems = $deliveries->get($sid, collect());

            $mains = $groupItems->filter(fn($row) => $row->receiverType === 'main');
            $main  = $mains->first();
            $subs  = $groupItems->filter(fn($row) => $row->receiverType === 'sub')->values();

            $combined = $groupItems
                ->sortBy([
                    fn($a, $b) => strcmp((string)$a->invoiceDate, (string)$b->invoiceDate),
                    fn($a, $b) => $a->id <=> $b->id,
                ])
                ->sortBy(fn($row) => $row->receiverType === 'main' ? 0 : 1)
                ->values()
                ->map(function ($row) use ($rowToPayload) {
                    $payload = $rowToPayload($row);
                    $payload['role'] = $row->receiverType;
                    return $payload;
                });

            $saleDetails = ($saleDetailsMap->get($sid) ?? collect())->map(function ($d) {
                return [
                    'id'            => $d->id,
                    'pId'           => $d->pId,
                    'invoiceName'   => $d->invoiceName,
                    'batchNo'       => $d->batchNo,
                    'saleQty'       => (float)$d->saleQty,
                    'dQty'          => (float)$d->dQty,
                    'zonePrice'     => (float)$d->zonePrice,
                    'salePrice'     => (float)$d->salePrice,
                    'categoryId'    => $d->categoryId,
                    'subCategoryId' => $d->subCategoryId,
                    'childCategoryId' => $d->childCategoryId,
                    'product'       => [
                        'id'   => optional($d->product)->id,
                        'name' => optional($d->product)->productName,
                        'sizeOrWeight' => optional($d->product)->sizeOrWeight,
                        'shortName'    => optional($d->product)->shortName,
                        'childCategory' => [
                            'id'   => optional(optional($d->product)->childCategory)->id,
                            'name' => optional(optional($d->product)->childCategory)->childCategoryName,
                        ],
                    ],
                    'note'          => $d->note,
                ];
            })->values();

            $result[] = [
                'saleId'            => $sid,
                'lastInvoiceDate'   => $grp->last_invoice_date,
                'deliveriesCount'   => (int)$grp->deliveries_count,
                'deliveries'        => $combined,
                'mainDelivery'      => $main ? $rowToPayload($main) : null,
                'subDeliveries'     => $subs->map($rowToPayload)->values(),
                'saleDetails'       => $saleDetails,
            ];
        }

        return response()->json([
            'message' => 'Success!',
            'data'    => $result,
            'meta'    => [
                'current_page' => $groupPage->currentPage(),
                'last_page'    => $groupPage->lastPage(),
                'per_page'     => $groupPage->perPage(),
                'total'        => $groupPage->total(),
                'filters'      => [
                    'deliveryCategory' => $deliveryCategory,
                    'vehicleId' => $vehicleId ?: null,
                    'sectorId' => $sectorId,
                    'dealerId' => $dealerId ?: null,
                    'saleId'   => $saleIdF ?: null,
                    'status'   => $statusIn,
                    'startDate' => $startDate,
                    'endDate'  => $endDate,
                    'routeId'  => $routeIds,
                    'pId'      => $pIdF,
                    'childCategoryId' => $ccIdF,
                    'search'   => $search,
                ],
            ],
        ], 200, [], JSON_UNESCAPED_UNICODE);
    }

}
