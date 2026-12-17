<?php

namespace App\Http\Controllers\Api\Chicks;

use App\Http\Controllers\Controller;
use App\Http\Requests\Chicks\ChicksZoneRequest;
use App\Http\Resources\Chicks\ChicksZoneResource;
use App\Models\ChicksZone;
use App\Models\ChicksZoneHasHeads;
use App\Models\ChicksZoneHasLocations;
use App\Models\ChicksZoneHasMembers;
use Illuminate\Http\Request;

class ChicksZoneController extends Controller
{

    public function index(Request $request)
    {

        $zoneName = $request->zoneName ?? null;


        $query = ChicksZone::query();

        // Filter by zoneName
        if ($zoneName) {
            $query->where('zoneName', 'LIKE', '%' . $zoneName . '%');
        }

        //  $zones = $query->latest()->get();
        $zones = $query->orderBy('zoneName', 'asc')->get();

        // Check if any zones found
        if ($zones->isEmpty()) {
            return response()->json(['message' => 'No Chicks Zone found', 'data' => []], 200);
        }

        // Use the ChicksZoneResource to transform the data
        $transformedZones = ChicksZoneResource::collection($zones);

        return response()->json([
            'message' => 'Success!',
            'data' => $transformedZones
        ], 200);
    }


    // public function store(ChicksZoneRequest $request)
    // {
    //     $c_zone = ChicksZone::create([
    //         'zoneName' => $request->zoneName,
    //         'location' => $request->location,
    //         'zonalHead' => $request->zonalHead,
    //         'zonalMember' => $request->zonalMember,
    //         'note' => $request->note,
    //         'crBy' => auth()->id()

    //     ]);
    //     return response()->json([
    //         'message' => 'chicks Zone created successfully',
    //         'data' => new ChicksZoneResource($c_zone),
    //     ],200);
    // }

    public function store(ChicksZoneRequest $request)
    {
        // Retrieve arrays from request
        $locationIds = $request->locationIds; // array of location IDs
        $headIds     = $request->headIds;     // array of head IDs
        $memberIds   = $request->memberIds;   // array of member IDs

        // Create main Chicks Zone
        $c_zone = ChicksZone::create([
            'zoneName' => $request->zoneName,
            'note'     => $request->note,
            'crBy'     => auth()->id(),
        ]);

        $cZoneId = $c_zone->id;

        // Save Locations
        if (is_array($locationIds)) {
            foreach ($locationIds as $locationId) {
                ChicksZoneHasLocations::create([
                    'cZoneId' => $cZoneId,
                    'location' => $locationId,
                ]);
            }
        }

        // Save Heads
        if (is_array($headIds)) {
            foreach ($headIds as $headId) {
                ChicksZoneHasHeads::create([
                    'cZoneId' => $cZoneId,
                    'zonalHead' => $headId,
                ]);
            }
        }

        // Save Members
        if (is_array($memberIds)) {
            foreach ($memberIds as $memberId) {
                ChicksZoneHasMembers::create([
                    'cZoneId' => $cZoneId,
                    'zonalMember' => $memberId,
                ]);
            }
        }

        // Return response with resource
        return response()->json([
            'message' => 'Chicks Zone created successfully',
            'data'    => new ChicksZoneResource($c_zone),
        ], 200);
    }


    public function show($id)
    {
        $c_zone = ChicksZone::find($id);
        if (!$c_zone) {
            return response()->json(['message' => 'Chicks Zone not found'], 404);
        }
        return new ChicksZoneResource($c_zone);
    }



    // public function update(ChicksZoneRequest $request, $id)
    // {
    //     $c_zone = ChicksZone::find($id);

    //     $c_zone->update([
    //         'zoneName' => $request->zoneName,
    //         'location' => $request->location,
    //         'zonalHead' => $request->zonalHead,
    //         'zonalMember' => $request->zonalMember,
    //         'note' => $request->note,
    //     ]);

    //     return response()->json([
    //         'message' => 'Chicks Zone updated successfully',
    //         'data' => new ChicksZoneResource($c_zone),
    //     ],200);
    // }

    public function update(ChicksZoneRequest $request, $id)
    {
        // Find the Chicks Zone
        $c_zone = ChicksZone::find($id);

        if (!$c_zone) {
            return response()->json(['message' => 'Chicks Zone not found'], 404);
        }

        $locationIds = $request->locationIds;
        $headIds     = $request->headIds;
        $memberIds   = $request->memberIds;

        // Update main zone info
        $c_zone->update([
            'zoneName' => $request->zoneName,
            'note'     => $request->note,
        ]);

        $cZoneId = $c_zone->id;

        // --- Update Locations ---
        if (is_array($locationIds)) {
            // Delete existing records
            ChicksZoneHasLocations::where('cZoneId', $cZoneId)->delete();

            // Insert new locations
            foreach ($locationIds as $district) {
                ChicksZoneHasLocations::create([
                    'cZoneId'  => $cZoneId,
                    'location' => $district,
                ]);
            }
        }

        // --- Update Heads ---
        if (is_array($headIds)) {
            // Delete existing records
            ChicksZoneHasHeads::where('cZoneId', $cZoneId)->delete();

            // Insert new heads
            foreach ($headIds as $headId) {
                ChicksZoneHasHeads::create([
                    'cZoneId'   => $cZoneId,
                    'zonalHead' => $headId,
                ]);
            }
        }

        // --- Update Members ---
        if (is_array($memberIds)) {
            // Delete existing records
            ChicksZoneHasMembers::where('cZoneId', $cZoneId)->delete();

            // Insert new members
            foreach ($memberIds as $memberId) {
                ChicksZoneHasMembers::create([
                    'cZoneId'     => $cZoneId,
                    'zonalMember' => $memberId,
                ]);
            }
        }

        return response()->json([
            'message' => 'Chicks Zone updated successfully',
            'data'    => new ChicksZoneResource($c_zone),
        ], 200);
    }



    public function destroy($id)
    {
        $c_zone = ChicksZone::find($id);
        if (!$c_zone) {
            return response()->json(['message' => 'Chicks Zone not found'], 404);
        }
        $c_zone->delete();
        return response()->json([
            'message' => 'Chicks Zone deleted successfully',
        ], 200);
    }

    public function getCZones(Request $request)
    {
        $query = ChicksZone::query()
            ->select('id', 'zoneName');

        // Optional search
        if ($request->filled('zoneName')) {
            $query->where(
                'zoneName',
                'LIKE',
                '%' . $request->zoneName . '%'
            );
        }

        $zones = $query
            ->orderBy('zoneName', 'asc')
            ->get();

        return response()->json([
            'message' => 'Success!',
            'data' => $zones,
        ], 200);
    }
}
