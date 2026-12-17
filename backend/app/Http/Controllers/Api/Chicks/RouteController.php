<?php

namespace App\Http\Controllers\Api\Chicks;

use App\Http\Controllers\Controller;
use App\Http\Resources\Chicks\RouteResource;
use App\Models\Route;
use Illuminate\Http\Request;

class RouteController extends Controller
{

    public function index()
    {
        $routes = Route::orderBy('name', 'asc')->get();

        return response()->json([
            'status'  => 'success',
            'message' => 'Route list retrieved successfully',
            'data'    => RouteResource::collection($routes),
        ], 200);
    }



    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'nullable|string|max:100',
            'routeDetail' => 'nullable|string|max:200',
            'sourceLocation' => 'nullable|string|max:100',
            'destinationLocation' => 'nullable|string|max:100',
            'estimatedDistanceKm' => 'nullable|numeric',
            'estimatedTimeMinutes' => 'nullable|numeric',
            'routeType' => 'nullable|string|max:50',
            'remarks' => 'nullable|string',
            //'status' => 'nullable|string',
        ]);
        $validated['status'] = 'active';
        $route = Route::create($validated);

        return response()->json([
            'message' => 'Route created successfully',
            'data' => new RouteResource($route),
        ], 201);
    }

    public function show($id)
    {
        $route = Route::find($id);
        if (!$route) {
            return response()->json(['message' => 'Route not found'], 404);
        }
        return new RouteResource($route);
    }

    public function update(Request $request, Route $route)
    {
        $validated = $request->validate([
            'name' => 'nullable|string|max:100',
            'routeDetail' => 'nullable|string|max:200',
            'sourceLocation' => 'nullable|string|max:100',
            'destinationLocation' => 'nullable|string|max:100',
            'estimatedDistanceKm' => 'nullable|numeric',
            'estimatedTimeMinutes' => 'nullable|numeric',
            'routeType' => 'nullable|string|max:50',
            'remarks' => 'nullable|string',
            'status' => 'nullable|string',
        ]);

        $route->update($validated);

        return response()->json([
            'message' => 'Route updated successfully',
            'data' => new RouteResource($route),
        ]);
    }

    public function statusUpdate(Request $request, $id)
    {
      $route = Route::find($id);
      $route->status = $request->status;

      $route->update();
      return response()->json([
        'message' => 'Route Status change successfully',
      ], 200);
    }
    public function destroy($id)
    {
        $route = Route::find($id);
        if (!$route) {
            return response()->json(['message' => 'Route not found'], 404);
        }

        $route->delete();
        return response()->json([
            'message' => 'Route deleted successfully',
        ],200);
    }

    public function getRouteActiveList()
    {
      $rutActiveList = Route::where('status', 'active')
        ->select('id','name','routeDetail', 'routeType',)
        ->orderBy('id', 'asc')
        ->get();
      return response()->json([
        'data' => $rutActiveList
      ], 200);
    }



}
