<?php

namespace App\Http\Controllers\Api\Integration\Pos;

use App\Http\Controllers\Controller;
use App\Services\Feed\PublicFeedPosService;
use App\Services\Integration\Sales\SalesPersonWiseSalesService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Scoped POS invoice / challan data for the attendance mobile app.
 *
 * The phone never calls these directly: it authenticates against HRM, and HRM
 * is the only holder of the integration token. Every endpoint therefore
 * demands an explicit scope — an employee id or a set of sector codes — and
 * refuses to answer a request that carries neither. That refusal is the
 * difference between this surface and the public one it replaces.
 */
class IntegrationFeedPosController extends Controller
{
    public function __construct(
        private readonly PublicFeedPosService $service,
        private readonly SalesPersonWiseSalesService $salesService,
    )
    {
    }

    public function sectors(Request $request): JsonResponse
    {
        $scope = $this->scope($request);

        if ($scope instanceof JsonResponse) {
            return $scope;
        }

        $sectorIds = $scope['all_depots']
            ? []
            : $this->service->resolveSectorIds($scope['sectorCodes'], $scope['sectorNames']);

        return response()->json([
            'success' => true,
            'message' => 'Feed sales points retrieved successfully.',
            'data' => $this->service->scopedSectors($sectorIds),
        ]);
    }

    public function categories(Request $request): JsonResponse
    {
        $scope = $this->scope($request);

        if ($scope instanceof JsonResponse) {
            return $scope;
        }

        return response()->json([
            'success' => true,
            'message' => 'Feed categories retrieved successfully.',
            'data' => $this->service->categories(),
        ]);
    }

    public function persons(Request $request): JsonResponse
    {
        $scope = $this->scope($request);

        if ($scope instanceof JsonResponse) {
            return $scope;
        }

        $sectorIds = $scope['all_depots']
            ? []
            : $this->service->resolveSectorIds($scope['sectorCodes'], $scope['sectorNames']);

        // A sales person only ever sees himself; the depot picker is a
        // depot-in-charge affordance and must not leak the whole roster.
        if ($scope['salesPerson'] !== null) {
            $persons = $this->service->salesPersonsIn($sectorIds)
                ->filter(fn (array $person) => (int) $person['employeeId'] === $scope['salesPerson'])
                ->values();
        } else {
            $persons = $this->service->salesPersonsIn($sectorIds);
        }

        return response()->json([
            'success' => true,
            'message' => 'Sales people retrieved successfully.',
            'data' => $persons,
        ]);
    }

    public function orders(Request $request): JsonResponse
    {
        $validator = Validator::make($request->query(), [
            'employeeId' => ['nullable', 'integer', 'min:1'],
            'sectorCodes' => ['nullable', 'array'],
            'sectorCodes.*' => ['integer'],
            'category' => ['nullable', 'string', 'max:150'],
            'categoryId' => ['nullable', 'integer'],
            'subCategoryId' => ['nullable', 'integer'],
            'childCategoryId' => ['nullable', 'integer'],
            'startDate' => ['nullable', 'date'],
            'endDate' => ['nullable', 'date'],
            'page' => ['nullable', 'integer', 'min:1'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        if ($validator->fails()) {
            return $this->invalid($validator->errors()->toArray());
        }

        $scope = $this->scope($request);

        if ($scope instanceof JsonResponse) {
            return $scope;
        }

        $sectorIds = $scope['all_depots']
            ? []
            : $this->service->resolveSectorIds($scope['sectorCodes'], $scope['sectorNames']);

        $result = $this->service->scopedOrders(
            $validator->validated(),
            $sectorIds,
            $scope['salesPerson']
        );

        return response()->json([
            'success' => true,
            'message' => 'Approved feed orders retrieved successfully.',
            'data' => $result['data'],
            'meta' => $result['meta'],
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $scope = $this->scope($request);

        if ($scope instanceof JsonResponse) {
            return $scope;
        }

        $sectorIds = $scope['all_depots']
            ? []
            : $this->service->resolveSectorIds($scope['sectorCodes'], $scope['sectorNames']);

        $order = $this->service->scopedOrder($id, $sectorIds, $scope['salesPerson']);

        if (! $order) {
            return response()->json([
                'success' => false,
                'message' => 'Approved feed order not found.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Approved feed order retrieved successfully.',
            'data' => $order,
        ]);
    }

    /**
     * A sales person's performance report, narrowed to the caller's depots.
     *
     * HRM sends its own sector codes/names and never sees a sales sector id, so
     * the same scope vocabulary as the POS endpoints applies here. The depot
     * filter runs inside each module query against the ORDER's depot, which is
     * what keeps an ex-sales-person's other-depot rows out of a depot
     * in-charge's view.
     */
    public function personSales(Request $request, int $employeeId): JsonResponse
    {
        $scope = $this->scope($request);

        if ($scope instanceof JsonResponse) {
            return $scope;
        }

        $validator = Validator::make($request->query(), [
            'from_date' => ['required', 'date_format:Y-m-d'],
            'to_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:from_date'],
        ]);

        if ($validator->fails()) {
            return $this->invalid($validator->errors()->toArray());
        }

        $sectorIds = $scope['all_depots']
            ? []
            : $this->service->resolveSectorIds($scope['sectorCodes'], $scope['sectorNames']);

        // A depot in-charge may only open a person who actually sold in his
        // depots. Without this check the depot filter below would already hide
        // every row, but answering 200 with an empty report reads as "this
        // person sold nothing" rather than "not your person".
        if (! $scope['all_depots'] && $scope['salesPerson'] === null) {
            $allowed = $this->service->salesPersonsIn($sectorIds)
                ->pluck('employeeId')
                ->map(fn ($id) => (string) $id);

            if (! $allowed->contains((string) $employeeId)) {
                return response()->json([
                    'success' => false,
                    'message' => 'That sales person has no sales in your depots.',
                ], 403);
            }
        }

        if ($scope['salesPerson'] !== null && (int) $scope['salesPerson'] !== $employeeId) {
            return response()->json([
                'success' => false,
                'message' => 'You can only view your own sales.',
            ], 403);
        }

        try {
            $data = $this->salesService->getSalesPersonData(
                salesPersonId: $employeeId,
                filters: $validator->validated() + ['salesPointIds' => $sectorIds]
            );
        } catch (ValidationException $exception) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid sales person or filter data.',
                'errors' => $exception->errors(),
            ], 422);
        } catch (Throwable $exception) {
            report($exception);

            return response()->json([
                'success' => false,
                'message' => 'Sales person wise sales data failed.',
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Sales person wise sales data loaded successfully.',
            'data' => $data,
        ]);
    }

    /**
     * Read the scope HRM forwarded. HRM always sends at least one of the two
     * shapes:
     *
     *  - `sectorCodes[]` / `sectorNames[]` — depot in-charge, and an admin's full access also
     *    arrives as `allDepots=1`;
     *  - `employeeId`    — sales person.
     *
     * A request with neither is a bug in the caller, not a request for
     * everything, so it is rejected instead of silently widening.
     *
     * @return array{all_depots: bool, sectorCodes: array<int, int|string>, sectorNames: array<int, string>, salesPerson: int|null}|JsonResponse
     */
    private function scope(Request $request)
    {
        $allDepots = filter_var($request->query('allDepots', false), FILTER_VALIDATE_BOOL);

        $sectorCodes = $request->query('sectorCodes', []);
        if (! is_array($sectorCodes)) {
            $sectorCodes = array_filter(array_map('trim', explode(',', (string) $sectorCodes)));
        }
        $sectorCodes = array_values(array_filter($sectorCodes, fn ($code) => $code !== '' && $code !== null));

        $sectorNames = $request->query('sectorNames', []);
        if (! is_array($sectorNames)) {
            $sectorNames = array_filter(array_map('trim', explode(',', (string) $sectorNames)));
        }
        $sectorNames = array_values(array_filter($sectorNames, fn ($name) => is_string($name) && trim($name) !== ''));

        $employeeId = $request->query('employeeId');
        $employeeId = is_numeric($employeeId) ? (int) $employeeId : null;

        if (! $allDepots && $sectorCodes === [] && $sectorNames === [] && $employeeId === null) {
            return $this->invalid([
                'scope' => ['A sales scope is required: sectorCodes[], sectorNames[], employeeId or allDepots=1.'],
            ]);
        }

        return [
            'all_depots' => $allDepots,
            'sectorCodes' => $sectorCodes,
            'sectorNames' => $sectorNames,
            'salesPerson' => $employeeId,
        ];
    }

    /**
     * @param  array<string, array<int, string>>  $errors
     */
    private function invalid(array $errors): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Validation failed.',
            'errors' => $errors,
        ], 422);
    }
}
