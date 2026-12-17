<?php
namespace App\Services;

use App\Models\DeliveryInfo;

class DeliveryAssignmentService
{
    public function latestForRouteAndDate(int $routeId, string $invoiceDate): ?DeliveryInfo
    {
        return DeliveryInfo::where('routeId', $routeId)
            ->whereDate('invoiceDate', $invoiceDate)
            ->where(function ($q) {
                $q->whereNotNull('driverId')
                  ->orWhereNotNull('helperId')
                  ->orWhereNotNull('vehicleId')
                  ->orWhereNotNull('outDriverInfo');
            })
            ->orderByDesc('updated_at')
            ->first();
    }


    public function applyAssignmentIfAvailable(DeliveryInfo $target, ?DeliveryInfo $source): DeliveryInfo
    {
        if (!$source) return $target;

        $target->driverId     = $target->driverId     ?? $source->driverId;
        $target->helperId     = $target->helperId     ?? $source->helperId;
        $target->vehicleId    = $target->vehicleId    ?? $source->vehicleId;
        $target->outDriverInfo= $target->outDriverInfo?? $source->outDriverInfo;

        return $target;
    }
}
