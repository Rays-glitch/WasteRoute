
<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\HouseholdController;
use App\Http\Controllers\Api\CollectionScheduleController;
use App\Http\Controllers\Api\WasteReportController;
use App\Http\Controllers\Api\MRFController;
use App\Http\Controllers\Api\GameController;

Route::prefix('v1')->group(function () {

    Route::get('/locations/barangays', function () {
        return response()->json(['data' => config('roxas.barangays')]);
    });

    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    

    Route::middleware('auth:api')->group(function () {

        Route::get('/user', function (Request $request) {
            return $request->user();
        });

        Route::post('/logout', [AuthController::class, 'logout']);

        

        Route::middleware('role:household')->group(function () {

            Route::get('/household', [
                HouseholdController::class,
                'show'
            ]);

            Route::put('/household', [
                HouseholdController::class,
                'update'
            ]);

            Route::get('/household/collection-schedules', [
                CollectionScheduleController::class,
                'householdIndex'
            ]);

            // Waste Reports
            Route::post('/waste-reports', [
                WasteReportController::class,
                'store'
            ]);

            Route::get('/my-waste-reports', [
                WasteReportController::class,
                'myReports'
            ]);

            // Active MRFs
            Route::get('/active-mrfs', [
                MRFController::class,
                'active'
            ]);

        });

        

        Route::middleware('role:menro')->group(function () {

            Route::get('/menro/collectors', [
                CollectionScheduleController::class,
                'collectors'
            ]);

            Route::get('/menro/test', function () {
                return response()->json([
                    'message' => 'MENRO access granted.',
                ]);
            });

            // Collection Schedules
            Route::get('/collection-schedules', [
                CollectionScheduleController::class,
                'index'
            ]);

            Route::post('/collection-schedules', [
                CollectionScheduleController::class,
                'store'
            ]);

            Route::get('/collection-schedules/{collectionSchedule}', [
                CollectionScheduleController::class,
                'show'
            ]);

            Route::put('/collection-schedules/{collectionSchedule}', [
                CollectionScheduleController::class,
                'update'
            ]);

            Route::delete('/collection-schedules/{collectionSchedule}', [
                CollectionScheduleController::class,
                'destroy'
            ]);

            // Waste Reports
            Route::get('/waste-reports', [
                WasteReportController::class,
                'index'
            ]);

            Route::put('/waste-reports/{wasteReport}/review', [
                WasteReportController::class,
                'review'
            ]);

            // MRF Mapping
            Route::get('/mrfs', [
                MRFController::class,
                'index'
            ]);

            Route::post('/mrfs', [
                MRFController::class,
                'store'
            ]);

            Route::get('/mrfs/{mrf}', [
                MRFController::class,
                'show'
            ]);

            Route::put('/mrfs/{mrf}', [
                MRFController::class,
                'update'
            ]);

            Route::delete('/mrfs/{mrf}', [
                MRFController::class,
                'destroy'
            ]);

        });

       

        Route::middleware('role:collector')->group(function () {

            Route::get('/collector/test', function () {
                return response()->json([
                    'message' => 'Collector access granted.',
                ]);
            });

            Route::get('/collector/collection-schedules', [
                CollectionScheduleController::class,
                'assigned'
            ]);

            Route::post('/collector/collection-schedules/{collectionSchedule}/complete', [
                CollectionScheduleController::class,
                'completeAssigned'
            ]);

            Route::post('/collector/collection-schedules/{collectionSchedule}/location', [
                CollectionScheduleController::class,
                'reportLocation'
            ]);

            Route::post('/collector/collection-schedules/{collectionSchedule}/location/stop', [
                CollectionScheduleController::class,
                'stopLocation'
            ]);

        });

        Route::middleware('role:household')->group(function () {

            Route::get('/game/questions', [
                GameController::class,
                'questions'
            ]);

            Route::post('/game/start', [
                GameController::class,
                'start'
            ]);

            Route::post('/game/answer', [
                GameController::class,
                'submitAnswer'
            ]);

            Route::post('/game/finish', [
    GameController::class,
    'finish'
]);
Route::get(
    '/households/{household}/waste-reports',
    [WasteReportController::class, 'householdReports']
);
        });
    });

});
