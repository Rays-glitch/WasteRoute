<?php

namespace App\Policies;

use App\Models\User;
use App\Models\WasteReport;

class WasteReportPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === 'menro';
    }

    public function viewOwn(User $user): bool
    {
        return $user->role === 'household';
    }

    public function viewCollectorReports(User $user): bool
    {
        return $user->role === 'collector';
    }

    public function view(User $user, WasteReport $wasteReport): bool
    {
        return $user->role === 'menro'
            || ($user->role === 'household'
                && $wasteReport->household?->user_id === $user->id);
    }

    public function create(User $user): bool
    {
        return $user->role === 'household';
    }

    public function review(User $user, WasteReport $wasteReport): bool
    {
        return $user->role === 'menro';
    }

}
