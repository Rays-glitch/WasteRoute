<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\HouseholdController;
use App\Http\Controllers\Api\CollectionScheduleController;
use App\Http\Controllers\Api\WasteReportController;
use App\Http\Controllers\Api\MRFController;
use App\Http\Controllers\Api\GameController;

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

    
    // MENRO: Manage collection schedules
    Route::middleware('role:menro')->group(function () {
        Route::get('/collection-schedules', [
            CollectionScheduleController::class, 'index'
        ]);

        Route::post('/collection-schedules', [
            CollectionScheduleController::class, 'store'
        ]);

        Route::get('/collection-schedules/{collectionSchedule}', [
            CollectionScheduleController::class, 'show'
        ]);

        Route::put('/collection-schedules/{collectionSchedule}', [
            CollectionScheduleController::class, 'update'
        ]);

        Route::delete('/collection-schedules/{collectionSchedule}', [
            CollectionScheduleController::class, 'destroy'
        ]);
    });

    // Collector: View assigned schedules lang
    Route::get('/collector/collection-schedules', [
        CollectionScheduleController::class, 'assigned'
    ])->middleware('role:collector');

    
Route::middleware('role:household')->group(function () {
    Route::post('/waste-reports', [
        WasteReportController::class, 'store'
    ]);

    Route::get('/my-waste-reports', [
        WasteReportController::class, 'myReports'
    ]);
});

Route::middleware('role:menro')->group(function () {
    Route::get('/waste-reports', [
        WasteReportController::class, 'index'
    ]);

    Route::put('/waste-reports/{wasteReport}/review', [
        WasteReportController::class, 'review'
    ]);
});
// MRF Mapping Routes


Route::middleware('role:menro')->group(function () {
    Route::get('/mrfs', [MRFController::class, 'index']);
    Route::post('/mrfs', [MRFController::class, 'store']);
    Route::get('/mrfs/{mrf}', [MRFController::class, 'show']);
    Route::put('/mrfs/{mrf}', [MRFController::class, 'update']);
    Route::delete('/mrfs/{mrf}', [MRFController::class, 'destroy']);
});


Route::middleware('role:household')->group(function () {
    Route::get('/active-mrfs', [MRFController::class, 'active']);
});
Route::get('/game/questions', [GameController::class, 'questions']);
Route::post('/game/start', [GameController::class, 'start']);
Route::post('/game/answer', [GameController::class, 'submitAnswer']);

});

