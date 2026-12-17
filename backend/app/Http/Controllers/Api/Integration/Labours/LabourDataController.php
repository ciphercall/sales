<?php

namespace App\Http\Controllers\Api\Integration\Labours;

use App\Http\Controllers\Controller;
use App\Http\Resources\Feed\LabourInfoResource;
use App\Models\LabourInfo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LabourDataController extends Controller
{

    public function getLabourInfoData000()
    {
        $labInfoList = LabourInfo::where('status', 'approved')
            ->with('depot:id,name')
            ->select(
                'id',
                'labourName',
                'concernPerson',
                'depotId'
            )
            ->orderBy('id', 'desc')
            ->get();

        $labInfoList->transform(function ($labInfo, $index) {
            $labInfo->serial = $index + 1;
            $labInfo->name = $labInfo->depot->name ?? null;

            return $labInfo;
        });

        return response()->json([
            'data' => $labInfoList,
        ], 200);
    }

    public function getLabourInfoData()
    {
        $labInfoList = LabourInfo::where('status', 'approved')
            ->with('depot:id,name')
            ->select(
                'id',
                'labourName',
                'concernPerson',
                'contactNo',
                'location',
                'depotId',
                'unitId',
                'contactDate',
                'expDate',
                'fPrice',
                'cPrice',
                'oPrice',
                'paymentCycle',
                'paymentType',
                'paymentInfo',
                'note',
                'crBy',
                'appBy',
                'status',
            )
            ->orderBy('id', 'desc')
            ->get();

        $labInfoList->transform(function ($labInfo, $index) {
            $labInfo->serial = $index + 1;
            $labInfo->name = $labInfo->depot->name ?? null;
            $labInfo->name = $labInfo->unit->name ?? null;

            return $labInfo;
        });

        return response()->json([
            'data' => $labInfoList,
        ], 200);
    }
}