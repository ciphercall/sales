<?php

namespace App\Http\Controllers\Api\Chicks;

use App\Http\Controllers\Controller;
use App\Http\Resources\Chicks\DriverResource;
use App\Models\Driver;
use Illuminate\Http\Request;

class DriverController extends Controller
{

    public function index()
    {
        $drivers = Driver::all();
        return response()->json([
            'message' => 'Driver list retrieved successfully',
            'data' => DriverResource::collection($drivers),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'phone' => 'required|string|max:20',
            'isOurEmployee' => 'nullable|string',
            'employeeId' => 'nullable|numeric',
            'licenseNo' => 'nullable|string|max:50',
            'licenseIssueDate' => 'nullable|date',
            'licenseExpiryDate' => 'nullable|date',
            'address' => 'nullable|string',
            'bloodGroup' => 'nullable|string|max:5',
            'remarks' => 'nullable|string',
            'status' => 'nullable|string',
        ]);
        $validated['status'] = 'pending';
        $driver = Driver::create($validated);

        return response()->json([
            'message' => 'Driver created successfully',
            'data' => new DriverResource($driver),
        ], 201);
    }


    public function show($id)
    {
        $driver = Driver::find($id);
        if (!$driver) {
            return response()->json(['message' => 'Driver not found'], 404);
        }
        return new DriverResource($driver);
    }

    public function update(Request $request, Driver $driver)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'phone' => 'required|string|max:20',
            'isOurEmployee' => 'nullable|string',
            'employeeId' => 'nullable|numeric',
            'licenseNo' => 'nullable|string|max:50',
            'licenseIssueDate' => 'nullable|date',
            'licenseExpiryDate' => 'nullable|date',
            'address' => 'nullable|string',
            'bloodGroup' => 'nullable|string|max:5',
            'remarks' => 'nullable|string',
            'status' => 'nullable|string',
        ]);

        $driver->update($validated);

        return response()->json([
            'message' => 'Driver updated successfully',
            'data' => new DriverResource($driver),
        ]);
    }

    public function statusUpdate(Request $request, $id)
    {
      $driver = Driver::find($id);
      $driver->status = $request->status;

      $driver->update();
      return response()->json([
        'message' => 'Driver Status change successfully',
      ], 200);
    }

    public function destroy($id)
    {
        $driver = Driver::find($id);
        if (!$driver) {
            return response()->json(['message' => 'Driver not found'], 404);
        }

        $driver->delete();
        return response()->json([
            'message' => 'Driver deleted successfully',
        ],200);
    }
}
