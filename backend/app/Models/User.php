<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Tymon\JWTAuth\Contracts\JWTSubject;

#[Fillable(['name', 'email', 'password', 'role'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements JWTSubject
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function getJWTIdentifier(): mixed
    {
        return $this->getKey();
    }

    public function getJWTCustomClaims(): array
    {
        return [
            'abilities' => $this->tokenAbilities(),
        ];
    }

    public function tokenAbilities(): array
    {
        return config('api_abilities.roles.'.$this->role, []);
    }

    public function household(): HasOne
    {
        return $this->hasOne(Household::class);
    }
    public function createdCollectionSchedules(): HasMany
    {
        return $this->hasMany(
        \App\Models\CollectionSchedule::class,
        'created_by'
    );
    }

    public function assignedCollectionSchedules(): HasMany
    {
        return $this->hasMany(
        \App\Models\CollectionSchedule::class,
        'collector_id'
    );
    }

}
