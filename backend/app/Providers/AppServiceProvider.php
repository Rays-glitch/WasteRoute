<?php

namespace App\Providers;

use App\Models\CollectionSchedule;
use App\Models\Household;
use App\Models\MRF;
use App\Models\WasteReport;
use App\Policies\CollectionSchedulePolicy;
use App\Policies\HouseholdPolicy;
use App\Policies\MRFPolicy;
use App\Policies\WasteReportPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::policy(Household::class, HouseholdPolicy::class);
        Gate::policy(CollectionSchedule::class, CollectionSchedulePolicy::class);
        Gate::policy(MRF::class, MRFPolicy::class);
        Gate::policy(WasteReport::class, WasteReportPolicy::class);
    }
}
