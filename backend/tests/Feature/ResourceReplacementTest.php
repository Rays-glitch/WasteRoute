<?php

namespace Tests\Feature;

use App\Models\CollectionSchedule;
use App\Models\Household;
use App\Models\MRF;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ResourceReplacementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['jwt.secret' => 'test-jwt-secret-for-feature-tests']);
    }

    public function test_put_replaces_a_household_profile_and_requires_all_fields(): void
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
            ->putJson('/api/v1/household', [
                'address' => 'New address',
                'household_size' => 4,
            ])
            ->assertUnprocessable();

        $this->assertDatabaseHas('households', [
            'id' => $household->id,
            'address' => 'Old address',
            'household_size' => 2,
        ]);

        $this->putJson('/api/v1/household', [
            'address' => 'New address',
            'barangay' => config('roxas.barangays')[1],
            'household_size' => 4,
        ])
            ->assertOk()
            ->assertJsonPath('message', 'Household profile replaced successfully.')
            ->assertJsonPath('household.address', 'New address')
            ->assertJsonPath('household.household_size', 4);
    }

    public function test_put_replaces_a_collection_schedule_and_requires_all_fields(): void
    {
        $menro = User::factory()->create(['role' => 'menro']);
        $collector = User::factory()->create(['role' => 'collector']);
        $schedule = CollectionSchedule::create([
            'title' => 'Old title',
            'description' => 'Old description',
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
            ->putJson("/api/v1/collection-schedules/{$schedule->id}", [
                'title' => 'New title',
                'description' => null,
                'barangay' => config('roxas.barangays')[1],
                'address' => null,
                'collection_time' => null,
                'collector_id' => $collector->id,
                'status' => 'scheduled',
            ])
            ->assertUnprocessable();

        $this->assertDatabaseHas('collection_schedules', [
            'id' => $schedule->id,
            'title' => 'Old title',
            'collector_id' => null,
        ]);

        $this->putJson("/api/v1/collection-schedules/{$schedule->id}", [
            'title' => 'New title',
            'description' => null,
            'barangay' => config('roxas.barangays')[1],
            'address' => null,
            'collection_date' => '2026-12-02',
            'collection_time' => null,
            'collector_id' => $collector->id,
            'status' => 'scheduled',
        ])
            ->assertOk()
            ->assertJsonPath('message', 'Schedule replaced successfully.')
            ->assertJsonPath('data.title', 'New title')
            ->assertJsonPath('data.description', null)
            ->assertJsonPath('data.collector_id', $collector->id);
    }

    public function test_put_replaces_an_mrf_and_requires_all_fields(): void
    {
        $menro = User::factory()->create(['role' => 'menro']);
        $mrf = MRF::create([
            'name' => 'Old MRF',
            'barangay' => config('roxas.barangays')[0],
            'address' => 'Old address',
            'latitude' => 13.0,
            'longitude' => 121.0,
            'contact_person' => null,
            'contact_number' => null,
            'description' => null,
            'status' => 'active',
            'created_by' => $menro->id,
        ]);
        $token = $this->loginToken($menro);

        $this->withToken($token)
            ->putJson("/api/v1/mrfs/{$mrf->id}", [
                'name' => 'New MRF',
                'barangay' => config('roxas.barangays')[1],
                'address' => 'New address',
                'longitude' => 122.0,
                'contact_person' => null,
                'contact_number' => null,
                'description' => null,
                'status' => 'inactive',
            ])
            ->assertUnprocessable();

        $this->assertDatabaseHas('mrfs', [
            'id' => $mrf->id,
            'name' => 'Old MRF',
            'status' => 'active',
        ]);

        $this->putJson("/api/v1/mrfs/{$mrf->id}", [
            'name' => 'New MRF',
            'barangay' => config('roxas.barangays')[1],
            'address' => 'New address',
            'latitude' => 14.0,
            'longitude' => 122.0,
            'contact_person' => null,
            'contact_number' => '09123456789',
            'description' => null,
            'status' => 'inactive',
        ])
            ->assertOk()
            ->assertJsonPath('message', 'MRF location replaced successfully.')
            ->assertJsonPath('data.name', 'New MRF')
            ->assertJsonPath('data.status', 'inactive');
    }

    private function loginToken(User $user): string
    {
        return $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->json('token');
    }
}
