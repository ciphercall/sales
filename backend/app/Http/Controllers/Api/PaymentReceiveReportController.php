<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;

use Illuminate\Http\Request;
use App\Models\ViewPaymentReceiveInfo;
use App\Models\Dealer;
use App\Models\SalesEmployeeFlat;
use App\Models\PaymentType;
use App\Models\AccountLedgerName;
use Illuminate\Support\Facades\DB;
use Illuminate\Pagination\LengthAwarePaginator;
use Carbon\Carbon;
use Illuminate\Support\Facades\Schema;

class PaymentReceiveReportController extends Controller
{
    public function index00000(Request $request)
    {
        $query = ViewPaymentReceiveInfo::query();

        if ($request->filled('companyId')) {
            $query->where('companyId', $request->companyId);
        }

        if ($request->filled('recType')) {
            $query->where('recType', $request->recType);
        }

        if ($request->filled('chartOfHeadId')) {
            $query->where('chartOfHeadId', $request->chartOfHeadId);
        }

        if ($request->filled('paymentFor')) {
            $query->where('paymentFor', $request->paymentFor);
        }
        if ($request->filled('paymentType')) {
            $query->where('paymentType', $request->paymentType);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('startDate') && $request->filled('endDate')) {
            $query->whereBetween('recDate', [$request->startDate, $request->endDate]);
        }

        return response()->json([
            // 'data' => $query->orderBy('recDate', 'desc')->paginate(100)
            'data' => $query->orderBy('recDate', 'desc')->get()
        ]);


    }

  private function values(Request $request, string $key): array
    {
        $value = $request->input($key, []);
        $values = is_array($value) ? $value : explode(',', (string) $value);
        return array_values(array_filter(array_map('trim', $values), fn ($v) => $v !== ''));
    }

    // private function applyFilters($query, Request $request)
    // {
    //     $filters = [
    //         'companyId' => 'companyId',
    //         'paymentFor' => 'paymentFor',
    //         'chartOfHeadId' => 'chartOfHeadId',
    //     ];
    //     foreach ($filters as $param => $column) {
    //         $values = $this->values($request, $param);
    //         if (count($values)) $query->whereIn($column, $values);
    //     }

    //     if ($request->filled('recType')) $query->where('recType', $request->input('recType'));
    //     if ($request->has('status') && $request->input('status') !== '') {
    //         $query->where('status', $request->input('status'));
    //     }

    //     // IMPORTANT: Confirm the correct bank column in your SQL view.
    //     // If the view has bankId, use it. Older code used paymentType as bank filter.
    //     $bankIds = $this->values($request, 'bankId');
    //     if (count($bankIds)) {
    //         $query->whereIn('paymentType', $bankIds);
    //     }

    //     if ($request->filled('startDate')) $query->whereDate('recDate', '>=', $request->startDate);
    //     if ($request->filled('endDate')) $query->whereDate('recDate', '<=', $request->endDate);
    //     return $query;
    // }

     private function applyFilters($query, Request $request)

    {

        $filters = [

            'companyId' => 'companyId',

            'paymentFor' => 'paymentFor',

            'chartOfHeadId' => 'chartOfHeadId',

        ];

        foreach ($filters as $param => $column) {

            $values = $this->values($request, $param);

            if (count($values)) $query->whereIn($column, $values);

        }

        if ($request->filled('recType')) $query->where('recType', $request->input('recType'));

        // Only approved records across report tables and summaries.
        $query->where('status', 1);

        // IMPORTANT: Confirm the correct bank column in your SQL view.

        // If the view has bankId, use it. Older code used paymentType as bank filter.

        $bankIds = $this->values($request, 'bankId');

        if (count($bankIds)) {

            $query->whereIn('paymentType', $bankIds);

        }

        if ($request->filled('startDate')) $query->whereDate('recDate', '>=', $request->startDate);

        if ($request->filled('endDate')) $query->whereDate('recDate', '<=', $request->endDate);

        return $query;

    }

    public function index(Request $request)
    {
        $query = $this->applyFilters(ViewPaymentReceiveInfo::query(), $request);
        $rows = $query
            ->orderBy('paymentforname')
            ->orderBy('recDate', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        // Dealer ID = chartOfHeadId when recType=1 (confirmed by PaymentReceiveInfo model).
        $dealerIds = $rows->filter(fn ($r) => (int) $r->recType === 1)
            ->pluck('chartOfHeadId')->filter()->unique()->values()->all();
        $dealerMap = Dealer::with('zone:id,zoneName')->whereIn('id', $dealerIds)
            ->get(['id', 'zoneId', 'tradeName'])->keyBy('id');
        $employeeIds = $rows->filter(fn ($r) => (int) $r->recType === 2)
            ->pluck('chartOfHeadId')->filter()->unique()->values()->all();
        // PaymentReceiveInfo.chartOfHeadId must match SalesEmployeeFlat.employeeId.
        $employeeMap = SalesEmployeeFlat::whereIn('employeeId', $employeeIds)
            ->get(['employeeId', 'employeeName'])->keyBy('employeeId');

        $vendorIds = $rows->filter(fn ($r) => (int) $r->recType === 3)
            ->pluck('chartOfHeadId')->filter()->unique()->values()->all();
        $vendorMap = AccountLedgerName::where('partyType', 'V')
            ->whereIn('id', $vendorIds)
            ->get(['id', 'name'])->keyBy('id');

        $rows->each(function ($row) use ($dealerMap, $employeeMap, $vendorMap) {
            $type = (int) $row->recType;
            $dealer = $type === 1 ? $dealerMap->get($row->chartOfHeadId) : null;
            $employee = $type === 2 ? $employeeMap->get($row->chartOfHeadId) : null;
            $vendor = $type === 3 ? $vendorMap->get($row->chartOfHeadId) : null;
            $row->zoneName = $dealer?->zone?->zoneName;
            $row->partyName = $dealer?->tradeName
                ?: $employee?->employeeName
                ?: $vendor?->name
                ?: $row->chartofheadname;
        });

        $groups = $rows->groupBy(fn ($row) => $row->paymentforname ?: 'Other')
            ->map(function ($items, $name) {
                return [
                    'name' => $name,
                    'count' => $items->count(),
                    'total' => round($items->sum(fn ($row) => (float) $row->amount), 2),
                    'approved' => round($items->filter(fn ($row) => (string) $row->status === '1')->sum(fn ($row) => (float) $row->amount), 2),
                    'pending' => round($items->filter(fn ($row) => (string) $row->status === '0')->sum(fn ($row) => (float) $row->amount), 2),
                    'rejected' => round($items->filter(fn ($row) => (string) $row->status === '2')->sum(fn ($row) => (float) $row->amount), 2),
                ];
            })->values();

        return response()->json([
            'data' => $rows,
            'summary' => [
                'grandTotal' => round($rows->sum(fn ($row) => (float) $row->amount), 2),
                'approvedTotal' => round($rows->filter(fn ($row) => (string) $row->status === '1')->sum(fn ($row) => (float) $row->amount), 2),
                'pendingTotal' => round($rows->filter(fn ($row) => (string) $row->status === '0')->sum(fn ($row) => (float) $row->amount), 2),
                'rejectedTotal' => round($rows->filter(fn ($row) => (string) $row->status === '2')->sum(fn ($row) => (float) $row->amount), 2),
                'count' => $rows->count(),
                'groups' => $groups,
            ],
        ]);
    }

    // Master party options: include registered parties with zero receipts.
    // Existing route name stays "dealer-options" for compatibility.
    public function dealerOptions(Request $request)
    {
        $recType = (int) $request->input('recType', 1);
        $paymentFor = $this->values($request, 'paymentFor');

        if ($recType === 1) {
            $query = Dealer::query()->with('zone:id,zoneName')
                ->select('id', 'tradeName', 'dealerGroup', 'zoneId', 'status');

            if (count($paymentFor)) {
                $paymentTypes = PaymentType::query()->whereIn('id', $paymentFor)->pluck('name');
                $groups = [];
                foreach ($paymentTypes as $name) {
                    $name = trim((string) $name);
                    if (preg_match('/feed/i', $name)) {
                        array_push($groups, 'Feed', 'Feed And Chicks');
                    } elseif (preg_match('/chicks/i', $name)) {
                        array_push($groups, 'Chicks', 'Feed And Chicks');
                    } elseif (preg_match('/egg hatching/i', $name)) {
                        $groups[] = 'Egg Hatching';
                    } elseif (preg_match('/cull\s*bird/i', $name)) {
                        $groups[] = 'Cull Bird';
                    } elseif (preg_match('/live\s*bird/i', $name)) {
                        $groups[] = 'Live Bird';
                    } else {
                        $groups[] = $name;
                    }
                }
                $groups = array_unique($groups);
                if (count($groups)) {
                    $query->where(function ($q) use ($groups) {
                        foreach ($groups as $group) {
                            $q->orWhereRaw('LOWER(TRIM("dealerGroup")) = ?', [mb_strtolower(trim($group))]);
                        }
                    });
                }
            }

            // No receipt-date/company filtering here: this is the registered dealer master.
            $rows = $query->orderBy('tradeName')->get()->map(function ($d) {
                return [
                    'chartOfHeadId' => $d->id,
                    'chartofheadname' => $d->tradeName,
                    'zoneName' => $d->zone?->zoneName,
                    'recType' => 1,
                    'dealerGroup' => $d->dealerGroup,
                ];
            });
        } elseif ($recType === 2) {
            // Use employeeId as receiver ID (not SalesEmployeeFlat.id).
            $rows = SalesEmployeeFlat::query()
                ->whereNotNull('employeeId')
                ->whereNotNull('employeeName')
                ->select('employeeId', 'employeeName')
                ->distinct()
                ->orderBy('employeeName')
                ->get()
                ->map(fn ($e) => [
                    'chartOfHeadId' => $e->employeeId,
                    'chartofheadname' => $e->employeeName,
                    'zoneName' => null,
                    'recType' => 2,
                ]);
        } elseif ($recType === 3) {
            // Vendor master: account_ledger_names.partyType = V.
            // Here chartOfHeadId is assumed to be AccountLedgerName.id for vendor receipts.
            $rows = AccountLedgerName::query()
                ->where('partyType', 'V')
                ->whereNotNull('name')
                ->select('id', 'name')
                ->orderBy('name')
                ->get()
                ->map(fn ($v) => [
                    'chartOfHeadId' => $v->id,
                    'chartofheadname' => $v->name,
                    'zoneName' => null,
                    'recType' => 3,
                ]);
        } else {
            $rows = collect([]);
        }

        return response()->json(['data' => $rows]);
    }


// public function getFilteredCollectionSummary(Request $request)
// {
//     $query = DB::table('view_payment_receive_infos')
//         ->select(
//             'companyname',
//             'paymentforname as category',
//             'bankname',
//             DB::raw('SUM(amount) as totalamount')
//         )
//         ->where('status', 1);

//     // ✅ filter by paymentforname if provided
//     if ($request->filled('paymentforname')) {
//         $query->where('paymentforname', 'like', '%' . $request->paymentforname . '%');
//     }

//     // optional filters
//     if ($request->filled('companyId')) {
//         $query->where('companyid', $request->companyId);
//     }

//     if ($request->filled('startDate') && $request->filled('endDate')) {
//         $query->whereBetween('recdate', [$request->startDate, $request->endDate]);
//     }

//     $query->groupBy('companyname', 'paymentforname', 'bankname')
//           ->orderBy('companyname')
//           ->orderBy('paymentforname')
//           ->orderBy('bankname');

//     $summary = $query->get();

//     return response()->json([
//         'data' => $summary
//     ]);
// }

// with pagination
public function getFilteredCollectionSummary(Request $request)
{
    $query = DB::table('view_payment_receive_infos')
        ->select(
            'companyname',
            'paymentforname as category',
            'bankname',
            DB::raw('SUM(amount) as totalamount')
        )
        ->where('status', 1);

    if ($request->filled('paymentforname')) {
        $query->where('paymentforname', 'like', '%' . $request->paymentforname . '%');
    }

    if ($request->filled('companyId')) {
        $query->where('companyid', $request->companyId);
    }

    if ($request->filled('startDate') && $request->filled('endDate')) {
        $query->whereBetween('recdate', [$request->startDate, $request->endDate]);
    }

    $query->groupBy('companyname', 'paymentforname', 'bankname')
          ->orderBy('companyname')
          ->orderBy('paymentforname')
          ->orderBy('bankname');

    // ✅ Use pagination
    $summary = $query->paginate(25);

    //return response()->json($summary);

    return response()->json([
        'data' => $summary
    ]);
}

public function getCompanyWiseBankSummary(Request $request)
{
    $query = DB::table('view_payment_receive_infos')
        ->select(
            'companyname',
            'bankname',
            DB::raw('SUM(amount) as totalamount')
        )
        ->where('status', 1);

    // Filter by companyId if provided
    if ($request->filled('companyId')) {
        $query->where('companyid', $request->companyId);
    }

    // ✅ New: Filter by company name
    if ($request->filled('companyname')) {
        $query->where('companyname', $request->companyname);
    }

    // Filter by date
    if ($request->filled('startDate') && $request->filled('endDate')) {
        $query->whereBetween('recdate', [$request->startDate, $request->endDate]);
    }

    $query->groupBy('companyname', 'bankname')
        ->orderBy('companyname')
        ->orderBy('bankname');

    $summary = $query->get();

    return response()->json([
        'data' => $summary
    ]);
}

public function getEggBankTotal(Request $request)
{
    $mode = $request->input('mode', 'daily'); // default 'daily'
    $date = Carbon::parse($request->input('date', now()));

    // Handle date range
    if ($mode === 'weekly') {
        $startDate = $date->copy()->subDays(6)->startOfDay();
        $endDate = $date->endOfDay();
    } else {
        $startDate = $date->startOfDay();
        $endDate = $date->endOfDay();
    }

    $totalEggAmount = DB::table('view_payment_receive_infos')
        ->where('status', 1)
        ->where('paymentforname', 'Egg') // use lowercase field name
        ->whereBetween('recDate', [$startDate, $endDate])
        ->sum('amount');

    return response()->json([
        'data' => [
            'totalEgg' => $totalEggAmount,
            'startDate' => $startDate->toDateString(),
            'endDate' => $endDate->toDateString()
        ]
    ]);
}

public function getFeedBankTotal(Request $request)
{
    $mode = $request->input('mode', 'daily'); // default 'daily'
    $date = Carbon::parse($request->input('date', now()));

    // Handle date range
    if ($mode === 'weekly') {
        $startDate = $date->copy()->subDays(6)->startOfDay();
        $endDate = $date->endOfDay();
    } else {
        $startDate = $date->startOfDay();
        $endDate = $date->endOfDay();
    }

    $totalFeedAmount = DB::table('view_payment_receive_infos')
        ->where('status', 1)
        ->where('paymentforname', 'Feed') // use lowercase field name
        ->whereBetween('recDate', [$startDate, $endDate])
        ->sum('amount');

    return response()->json([
        'data' => [
            'totalFeed' => $totalFeedAmount,
            'startDate' => $startDate->toDateString(),
            'endDate' => $endDate->toDateString()
        ]
    ]);
}

}