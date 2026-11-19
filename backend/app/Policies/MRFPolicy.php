<?php

namespace App\Policies;

use App\Models\MRF;
use App\Models\User;

class MRFPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->role === 'menro';
    }

    public function viewActive(User $user): bool
    {
        return $user->role === 'household';
    }

    public function view(User $user, MRF $mrf): bool
    {
        return $user->role === 'menro';
    }

    public function create(User $user): bool
    {
        return $user->role === 'menro';
    }

    public function update(User $user, MRF $mrf): bool
    {
        return $user->role === 'menro';
    }

    public function delete(User $user, MRF $mrf): bool
    {
        return $user->role === 'menro';
    }
}
