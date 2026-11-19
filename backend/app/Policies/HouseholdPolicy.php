<?php

namespace App\Policies;

use App\Models\Household;
use App\Models\User;

class HouseholdPolicy
{
    public function view(User $user, Household $household): bool
    {
        return $user->role === 'household'
            && $user->id === $household->user_id;
    }

    public function update(User $user, Household $household): bool
    {
        return $user->role === 'household'
            && $user->id === $household->user_id;
    }

    public function viewHouseholdReports(User $user, Household $household): bool
    {
        return $user->role === 'household'
            && $user->id === $household->user_id;
    }
}
