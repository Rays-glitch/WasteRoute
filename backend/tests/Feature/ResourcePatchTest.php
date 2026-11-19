<?php

namespace Tests\Feature;

use App\Models\CollectionSchedule;
use App\Models\Household;
use App\Models\MRF;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ResourcePatchTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['jwt.secret' => 'test-jwt-secret-for-feature-tests']);
    }

    public function test_patch_updates_only_the_supplied_household_fields(): void
    {
        $user = User::factory()->create(['role' => 'household']);
        $household = Household::create([
            'user_id' => $user->id,
            'address' => 'Old address',
            'barangay' => config('roxas.barangays')[0],
            'household_size' => 2,
        ]);
        $token = $this->loginToken($user);

        $this->withToken($token)
            ->patchJson('/api/v1/household', [
                'address' => 'New address',
            ])
            ->assertOk()
            ->assertJsonPath('household.address', 'New address')
            ->assertJsonPath('household.household_size', 2);

        $this->assertDatabaseHas('households', [
            'id' => $household->id,
            'address' => 'New address',
            'barangay' => config('roxas.barangays')[0],
            'household_size' => 2,
        ]);
    }

    public function test_patch_updates_only_the_supplied_collection_schedule_fields(): void
    {
        $menro = User::factory()->create(['role' => 'menro']);
        $schedule = CollectionSchedule::create([
            'title' => 'Old title',
            'description' => 'Keep this description',
            'barangay' => config('roxas.barangays')[0],
            'address' => 'Old address',
            'collection_date' => '2026-12-01',
            'collection_time' => '08:00',
            'collector_id' => null,
            'status' => 'scheduled',
            'created_by' => $menro->id,
        ]);
        $token = $this->loginToken($menro);

        $this->withToken($token)
            ->patchJson("/api/v1/collection-schedules/{$schedule->id}", [
                'title' => 'New title',
            ])
            ->assertOk()
            ->assertJsonPath('data.title', 'New title')
            ->assertJsonPath('data.description', 'Keep this description')
            ->assertJsonPath('data.status', 'scheduled');

        $this->assertDatabaseHas('collection_schedules', [
            'id' => $schedule->id,
            'title' => 'New title',
            'description' => 'Keep this description',
        ]);
    }

    public function test_patch_updates_only_the_supplied_mrf_fields(): void
    {
        $menro = User::factory()->create(['role' => 'menro']);
        $mrf = MRF::create([
            'name' => 'MRF',
            'barangay' => config('roxas.barangays')[0],
            'address' => 'Address',
            'latitude' => 13.0,
            'longitude' => 121.0,
            'contact_person' => 'Contact',
            'contact_number' => '09123456789',
            'description' => 'Old description',
            'status' => 'active',
            'created_by' => $menro->id,
        ]);
        $token = $this->loginToken($menro);

        $this->withToken($token)
            ->patchJson("/api/v1/mrfs/{$mrf->id}", [
                'description' => 'New description',
            ])
            ->assertOk()
            ->assertJsonPath('data.description', 'New description')
            ->assertJsonPath('data.name', 'MRF')
            ->assertJsonPath('data.status', 'active');

        $this->assertDatabaseHas('mrfs', [
            'id' => $mrf->id,
            'name' => 'MRF',
            'description' => 'New description',
            'status' => 'active',
        ]);
    }

    private function loginToken(User $user): string
    {
        return $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->json('token');
    }
}
