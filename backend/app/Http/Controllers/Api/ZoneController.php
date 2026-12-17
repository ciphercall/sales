<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ZoneRequest;
use App\Http\Resources\ZoneResource;
use App\Models\Zone;
use App\Models\ZoneHasDistricts;
use App\Models\ZoneHasEmployees;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ZoneController extends Controller
{

    //   public function index()
    //   {
    //     $zones = Zone::with(['districts'])->latest()->get();

    //     if ($zones->isEmpty()) {
    //       return response()->json(['message' => 'No Zone found'], 200);
    //     }
    //     return ZoneResource::collection($zones);
    //   }

    public function index(Request $request)
    {

        $zoneName = $request->zoneName ?? null;
        $zonalInCharge = $request->zonalInCharge ?? null;

        $query = Zone::query();

        // Filter by zoneName
        if ($zoneName) {
            $query->where('zoneName', 'LIKE', '%' . $zoneName . '%');
        }

        //Filter by zonalInCharge
        if ($zonalInCharge) {
            $query->orWhere('zonalInCharge', $zonalInCharge);
        }

        // Fetch zones with eager loading of related data
        $zones = $query->latest()->get();

        // Check if any zones found
        if ($zones->isEmpty()) {
            return response()->json(['message' => 'No Zone found', 'data' => []], 200);
        }

        // Use the ZoneResource to transform the data
        $transformedZones = ZoneResource::collection($zones);

        // Return products transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => $transformedZones
        ], 200);
    }


    public function store000(ZoneRequest $request)
    {
        $districtIds = $request->districtIds;

        $zone = Zone::create([
            'zoneName' => $request->zoneName,
            'zonalInCharge' => $request->zonalInCharge,
            'note' => $request->note
        ]);

        $zoneId = $zone->id;

        if (is_array($districtIds)) {
            foreach ($districtIds as $districtId) {
                $record = new ZoneHasDistricts();
                $record->zoneId = $zoneId;
                $record->districtId = $districtId;
                $record->save();
            }
        }

        return response()->json([
            'message' => 'Zone created successfully',
            'data' => new ZoneResource($zone),
        ], 200);
    }

    
public function store(ZoneRequest $request)
{
    $districtIds = $request->districtIds;
    $employeeIds = $request->employeeIds;

    $zone = DB::transaction(function () use (
        $request,
        $districtIds,
        $employeeIds
    ) {
        // Create Zone
        $zone = Zone::create([
            'zoneName' => $request->zoneName,
            'zonalInCharge' => $request->zonalInCharge,
            'zoneType' => $request->zoneType,
            'note' => $request->note,
        ]);

        $zoneId = $zone->id;

        // Insert District Mappings
        if (is_array($districtIds)) {
            foreach (array_unique($districtIds) as $districtId) {
                $record = new ZoneHasDistricts();
                $record->zoneId = $zoneId;
                $record->districtId = $districtId;
                $record->save();
            }
        }

        // Insert Employee Mappings
        if (is_array($employeeIds)) {
            foreach (array_unique($employeeIds) as $employeeId) {
                $record = new ZoneHasEmployees();
                $record->zoneId = $zoneId;
                $record->employeeId = $employeeId;
                $record->save();
            }
        }

        return $zone;
    });

    // Reload relationships for Resource response
    $zone->load(['districts', 'employees']);

    return response()->json([
        'message' => 'Zone created successfully',
        'data' => new ZoneResource($zone),
    ], 200);
}



    public function show($id)
    {

        $zone = Zone::with(['districts', 'employees'])->find($id);

        if (!$zone) {
            return response()->json(['message' => 'Zone not found'], 404);
        }

        return new ZoneResource($zone);
    }


    public function update0000(ZoneRequest $request, $id)
    {
        $zone = Zone::find($id);

        if (!$zone) {
            return response()->json(['message' => 'Zone not found'], 404);
        }

        $districtIds = $request->districtIds;

        $zone->update([
            'zoneName' => $request->zoneName,
            'zonalInCharge' => $request->zonalInCharge,
            'note' => $request->note
        ]);

        // Get existing records and remove them
        $existingRecords = ZoneHasDistricts::query()
            ->where('zoneId', $zone->id)
            ->get();

        foreach ($existingRecords as $record) {
            $record->delete();
        }

        $zoneId = $zone->id;

        // Add the new ones
        if (is_array($districtIds)) {
            foreach ($districtIds as $districtId) {
                $record = new ZoneHasDistricts();
                $record->zoneId = $zoneId;
                $record->districtId = $districtId;
                $record->save();
            }
        }

        return response()->json([
            'message' => 'Zone updated successfully',
            'data' => new ZoneResource($zone),
        ], 200);
    }

    
public function update(ZoneRequest $request, $id)
{
    $zone = Zone::find($id);

    if (!$zone) {
        return response()->json([
            'message' => 'Zone not found'
        ], 404);
    }

    $districtIds = $request->districtIds;
    $employeeIds = $request->employeeIds;

    DB::transaction(function () use (
        $zone,
        $request,
        $districtIds,
        $employeeIds
    ) {

        // Update Zone
        $zone->update([
            'zoneName' => $request->zoneName,
            'zonalInCharge' => $request->zonalInCharge,
            'zoneType' => $request->zoneType,
            'note' => $request->note,
        ]);

        // Delete existing district mappings
        ZoneHasDistricts::where('zoneId', $zone->id)
            ->delete();

        // Delete existing employee mappings
        ZoneHasEmployees::where('zoneId', $zone->id)
            ->delete();

        // Insert new district mappings
        if (is_array($districtIds)) {
            foreach (array_unique($districtIds) as $districtId) {
                $record = new ZoneHasDistricts();
                $record->zoneId = $zone->id;
                $record->districtId = $districtId;
                $record->save();
            }
        }

        // Insert new employee mappings
        if (is_array($employeeIds)) {
            foreach (array_unique($employeeIds) as $employeeId) {
                $record = new ZoneHasEmployees();
                $record->zoneId = $zone->id;
                $record->employeeId = $employeeId;
                $record->save();
            }
        }
    });

    // Reload relationships for accurate Resource
    $zone->load(['districts', 'employees']);

    return response()->json([
        'message' => 'Zone updated successfully',
        'data' => new ZoneResource($zone),
    ], 200);
}



    public function destroy($id)
    {
        $zone = Zone::find($id);
        if (!$zone) {
            return response()->json(['message' => 'Zone not found'], 404);
        }
        $zone->delete();
        return response()->json([
            'message' => 'Zone deleted successfully',
        ], 200);
    }

    public function getZoneList()
    {
        $zones = Zone::select('id', 'zoneName')
            ->latest()
            ->get();

        return response()->json([
            'message' => 'Success!',
            'data' => $zones,
        ], 200);
    }


    public function getZone(Request $request)
    {

        $zoneName = $request->zoneName ?? null;
        $zonalInCharge = $request->zonalInCharge ?? null;

        $query = Zone::query();

        // Filter by zoneName
        if ($zoneName) {
            $query->where('zoneName', 'LIKE', '%' . $zoneName . '%');
        }

        //Filter by zonalInCharge
        if ($zonalInCharge) {
            $query->orWhere('zonalInCharge', $zonalInCharge);
        }

        // Fetch zones with eager loading of related data
        $zones = $query->latest()->get();

        // Check if any zones found
        if ($zones->isEmpty()) {
            return response()->json(['message' => 'No Zone found', 'data' => []], 200);
        }

        // Use the ZoneResource to transform the data
        $transformedZones = ZoneResource::collection($zones);

        // Return products transformed with the resource
        return response()->json([
            'message' => 'Success!',
            'data' => $transformedZones
        ], 200);
    }
}
