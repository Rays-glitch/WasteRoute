<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\HouseholdController;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/logout', [AuthController::class, 'logout'])
    ->middleware('auth:sanctum');

Route::middleware(['auth:sanctum'])->group(function () {
    Route::get('/household', [HouseholdController::class, 'show'])
        ->middleware('role:household');

    Route::put('/household', [HouseholdController::class, 'update'])
        ->middleware('role:household');

    Route::get('/menro/test', function () {
        return response()->json([
            'message' => 'MENRO access granted.',
        ]);
    })->middleware('role:menro');

    Route::get('/collector/test', function () {
        return response()->json([
            'message' => 'Collector access granted.',
        ]);
    })->middleware('role:collector');
});
