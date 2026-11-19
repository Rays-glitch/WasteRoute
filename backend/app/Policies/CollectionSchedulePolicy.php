<?php

namespace App\Policies;

use App\Models\CollectionSchedule;
use App\Models\User;

class CollectionSchedulePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === 'menro';
    }

    public function view(User $user, CollectionSchedule $schedule): bool
    {
        return $user->role === 'menro'
            || ($user->role === 'collector' && $schedule->collector_id === $user->id);
    }

    public function viewAssigned(User $user): bool
    {
        return $user->role === 'collector';
    }

    public function create(User $user): bool
    {
        return $user->role === 'menro';
    }

    public function update(User $user, CollectionSchedule $schedule): bool
    {
        return $user->role === 'menro';
    }

    public function delete(User $user, CollectionSchedule $schedule): bool
    {
        return $user->role === 'menro';
    }
}
