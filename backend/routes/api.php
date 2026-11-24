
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
        })->middleware('ability:profile:read');

        Route::post('/logout', [AuthController::class, 'logout'])
            ->middleware('ability:auth:logout');

        

        Route::middleware('role:household')->group(function () {

            Route::get('/household', [
                HouseholdController::class,
                'show'
            ])->middleware('ability:household:read');

            Route::get('/household/leaderboard', [
                HouseholdController::class,
                'leaderboard'
            ])->middleware('ability:household:read');

            Route::get('/household/collection-schedules', [
                CollectionScheduleController::class,
                'householdIndex'
            ])->middleware('ability:collection-schedules:read-local');

            Route::put('/household', [
                HouseholdController::class,
                'replace'
            ])->middleware('ability:household:update');

            Route::patch('/household', [
                HouseholdController::class,
                'update'
            ])->middleware('ability:household:update');

            // Waste Reports
            Route::post('/waste-reports', [
                WasteReportController::class,
                'store'
            ])->middleware('ability:waste-reports:create');

            Route::get('/my-waste-reports', [
                WasteReportController::class,
                'myReports'
            ])->middleware('ability:waste-reports:read-own');

            // Active MRFs
            Route::get('/active-mrfs', [
                MRFController::class,
                'active'
            ])->middleware('ability:mrfs:read-active');

            Route::get('/household/mrf-suggestions', [
                MRFController::class,
                'mySuggestions'
            ])->middleware('ability:mrf-suggestions:read-own');

            Route::post('/household/mrf-suggestions', [
                MRFController::class,
                'suggest'
            ])->middleware('ability:mrf-suggestions:create');

        });

        

        Route::middleware('role:menro')->group(function () {

            Route::get('/menro/test', function () {
                return response()->json([
                    'message' => 'MENRO access granted.',
                ]);
            })->middleware('ability:menro:dashboard:read');

            Route::get('/menro/collectors', [
                CollectionScheduleController::class,
                'collectors'
            ])->middleware('ability:collectors:read');

            // Collection Schedules
            Route::get('/collection-schedules', [
                CollectionScheduleController::class,
                'index'
            ])->middleware('ability:collection-schedules:read');

            Route::post('/collection-schedules', [
                CollectionScheduleController::class,
                'store'
            ])->middleware('ability:collection-schedules:create');

            Route::get('/collection-schedules/{collectionSchedule}', [
                CollectionScheduleController::class,
                'show'
            ])->middleware('ability:collection-schedules:read');

            Route::put('/collection-schedules/{collectionSchedule}', [
                CollectionScheduleController::class,
                'replace'
            ])->middleware('ability:collection-schedules:update');

            Route::patch('/collection-schedules/{collectionSchedule}', [
                CollectionScheduleController::class,
                'update'
            ])->middleware('ability:collection-schedules:update');

            Route::delete('/collection-schedules/{collectionSchedule}', [
                CollectionScheduleController::class,
                'destroy'
            ])->middleware('ability:collection-schedules:delete');

            // Waste Reports
            Route::get('/waste-reports', [
                WasteReportController::class,
                'index'
            ])->middleware('ability:waste-reports:read-all');

            Route::put('/waste-reports/{wasteReport}/review', [
                WasteReportController::class,
                'review'
            ])->middleware('ability:waste-reports:review');

            // MRF Mapping
            Route::get('/mrfs', [
                MRFController::class,
                'index'
            ])->middleware('ability:mrfs:read-all');

            Route::post('/mrfs', [
                MRFController::class,
                'store'
            ])->middleware('ability:mrfs:create');

            Route::get('/mrfs/{mrf}', [
                MRFController::class,
                'show'
            ])->middleware('ability:mrfs:read-all');

            Route::put('/mrfs/{mrf}', [
                MRFController::class,
                'replace'
            ])->middleware('ability:mrfs:update');

            Route::patch('/mrfs/{mrf}', [
                MRFController::class,
                'update'
            ])->middleware('ability:mrfs:update');

            Route::delete('/mrfs/{mrf}', [
                MRFController::class,
                'destroy'
            ])->middleware('ability:mrfs:delete');

            Route::get('/mrf-suggestions', [
                MRFController::class,
                'suggestions'
            ])->middleware('ability:mrf-suggestions:read-all');

            Route::put('/mrf-suggestions/{suggestion}/review', [
                MRFController::class,
                'reviewSuggestion'
            ])->middleware('ability:mrf-suggestions:review');

        });

       

        Route::middleware('role:collector')->group(function () {

            Route::get('/collector/test', function () {
                return response()->json([
                    'message' => 'Collector access granted.',
                ]);
            })->middleware('ability:collector:dashboard:read');

            Route::get('/collector/collection-schedules', [
                CollectionScheduleController::class,
                'assigned'
            ])->middleware('ability:collection-schedules:read-assigned');

            Route::get('/collector/waste-reports', [
                WasteReportController::class,
                'collectorReports'
            ])->middleware('ability:waste-reports:read-local');

            Route::post('/collector/collection-schedules/{collectionSchedule}/location', [
                CollectionScheduleController::class,
                'reportLocation'
            ])->middleware('ability:collection-schedules:share-location');

            Route::post('/collector/collection-schedules/{collectionSchedule}/location/stop', [
                CollectionScheduleController::class,
                'stopLocation'
            ])->middleware('ability:collection-schedules:share-location');

            Route::post('/collector/collection-schedules/{collectionSchedule}/complete', [
                CollectionScheduleController::class,
                'completeAssigned'
            ])->middleware('ability:collection-schedules:complete-assigned');

        });


        Route::middleware('role:household')->group(function () {

            Route::get('/game/questions', [
                GameController::class,
                'questions'
            ])->middleware('ability:game:play');

            Route::post('/game/start', [
                GameController::class,
                'start'
            ])->middleware('ability:game:play');

            Route::post('/game/answer', [
                GameController::class,
                'submitAnswer'
            ])->middleware('ability:game:play');

            Route::post('/game/finish', [
    GameController::class,
    'finish'
])->middleware('ability:game:play');
Route::get(
    '/households/{household}/waste-reports',
    [WasteReportController::class, 'householdReports']
)->middleware('ability:waste-reports:read-own');
        });
    });

});
