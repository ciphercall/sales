<?php

namespace App\Http\Controllers\Api\Chicks;

use App\Http\Controllers\Controller;
use App\Http\Resources\Chicks\VehicleResource;
use App\Models\Vehicle;
use Illuminate\Http\Request;

class VehicleController extends Controller
{

    public function index()
    {
        $vehicles = Vehicle::all();
        return response()->json([
            'message' => 'Vehicle list fetched successfully',
            'data' => VehicleResource::collection($vehicles)
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'vehicleNo' => 'required|unique:vehicles,vehicleNo',
            'vehicleType' => 'nullable|string',
            'brand' => 'nullable|string',
            'model' => 'nullable|string',
            'engineNo' => 'nullable|string',
            'chassisNo' => 'nullable|string',
            'registrationNo' => 'nullable|string',
            'registrationDate' => 'nullable|date',
            'purchaseDate' => 'nullable|date',
            'capacityKg' => 'nullable|numeric',
            'boxQty' => 'nullable|numeric',
            'fuelType' => 'nullable|string',
            'currentMeterReading' => 'nullable|numeric',
            //'status' => 'nullable|string',
            'remarks' => 'nullable|string',
        ]);
        $validated['status'] = 'pending';
        $vehicle = Vehicle::create($validated);

        return response()->json([
            'message' => 'Vehicle created successfully',
            'data' => new VehicleResource($vehicle)
        ]);
    }


    public function show($id)
    {
        $vehicle = Vehicle::find($id);
        if (!$vehicle) {
            return response()->json(['message' => 'Vehicle not found'], 404);
        }
        return new VehicleResource($vehicle);
    }



    public function update(Request $request, Vehicle $vehicle)
    {
        $validated = $request->validate([
            'vehicleNo' => 'required|unique:vehicles,vehicleNo,' . $vehicle->id,
            'vehicleType' => 'nullable|string',
            'brand' => 'nullable|string',
            'model' => 'nullable|string',
            'engineNo' => 'nullable|string',
            'chassisNo' => 'nullable|string',
            'registrationNo' => 'nullable|string',
            'registrationDate' => 'nullable|date',
            'purchaseDate' => 'nullable|date',
            'capacityKg' => 'nullable|numeric',
            'boxQty' => 'nullable|numeric',
            'fuelType' => 'nullable|string',
            'currentMeterReading' => 'nullable|numeric',
            'status' => 'nullable|string',
            'remarks' => 'nullable|string',
        ]);

        $vehicle->update($validated);

        return response()->json([
            'message' => 'Vehicle updated successfully',
            'data' => new VehicleResource($vehicle)
        ]);
    }


    public function statusUpdate(Request $request, $id)
    {
      $vehicle = Vehicle::find($id);
      $vehicle->status = $request->status;

      $vehicle->update();
      return response()->json([
        'message' => 'Vehicle Status change successfully',
      ], 200);
    }
    public function destroy($id)
    {
        $vehicle = Vehicle::find($id);
        if (!$vehicle) {
            return response()->json(['message' => 'Vehicle not found'], 404);
        }

        $vehicle->delete();
        return response()->json([
            'message' => 'Vehicle deleted successfully',
        ],200);
    }
}
