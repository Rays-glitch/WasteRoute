<?php

namespace Tests\Feature;

use App\Models\CollectionSchedule;
use App\Models\Household;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HouseholdCollectionSchedulesTest extends TestCase
{
    use RefreshDatabase;

    public function test_menro_published_schedule_appears_for_its_assigned_collector_and_households(): void
    {
        $menro = User::factory()->create(['role' => 'menro']);
        $collector = User::factory()->create(['role' => 'collector']);
        $household = $this->createHouseholdUser('Dangay');
        $this->actingAs($menro, 'api');

        $created = $this->postJson('/api/v1/collection-schedules', [
            'title' => 'Dangay collection day',
            'barangay' => 'Dangay',
            'collection_date' => now()->toDateString(),
            'collection_time' => '08:30',
            'collector_id' => $collector->id,
        ]);
        $created->assertCreated()
            ->assertJsonPath('data.collector_id', $collector->id);

        $this->actingAs($collector, 'api');
        $this->getJson('/api/v1/collector/collection-schedules')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Dangay collection day');

        $this->actingAs($household, 'api');
        $this->getJson('/api/v1/household/collection-schedules')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Dangay collection day')
            ->assertJsonPath('data.0.collection_time', '08:30')
            ->assertJsonPath('data.0.collector.id', $collector->id)
            ->assertJsonPath('data.0.address', null);
    }

    public function test_menro_cannot_publish_schedule_for_a_barangay_outside_roxas(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'menro']), 'api');

        $this->postJson('/api/v1/collection-schedules', [
            'title' => 'Invalid barangay collection',
            'barangay' => 'Roxas',
            'collection_date' => now()->toDateString(),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('barangay');
    }

    public function test_menro_must_assign_a_collector_when_publishing_a_schedule(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'menro']), 'api');

        $this->postJson('/api/v1/collection-schedules', [
            'title' => 'Dangay collection day',
            'barangay' => 'Dangay',
            'collection_date' => now()->toDateString(),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('collector_id');
    }

    public function test_household_receives_only_collection_schedules_for_its_barangay(): void
    {
        $householdUser = $this->createHouseholdUser('Dangay');
        $menroUser = User::factory()->create(['role' => 'menro']);
        $this->createSchedule($menroUser, 'Dangay', 'Dangay collection');
        $this->createSchedule($menroUser, 'San Vicente', 'San Vicente collection');

        $this->actingAs($householdUser, 'api');

        $response = $this->getJson('/api/v1/household/collection-schedules');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Dangay collection');
    }

    public function test_household_can_still_retrieve_a_scheduled_collection_with_a_past_date(): void
    {
        $householdUser = $this->createHouseholdUser('Cantil');
        $menroUser = User::factory()->create(['role' => 'menro']);
        $schedule = $this->createSchedule($menroUser, 'Cantil', 'Cantil collection');
        $schedule->update(['collection_date' => '2026-05-11']);

        $this->actingAs($householdUser, 'api');

        $this->getJson('/api/v1/household/collection-schedules')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Cantil collection')
            ->assertJsonPath('data.0.status', 'scheduled');
    }

    public function test_household_barangay_matching_ignores_case_and_surrounding_spaces(): void
    {
        $householdUser = $this->createHouseholdUser('  dAnGaY  ');
        $menroUser = User::factory()->create(['role' => 'menro']);
        $this->createSchedule($menroUser, 'Dangay', 'Dangay collection');

        $this->actingAs($householdUser, 'api');

        $this->getJson('/api/v1/household/collection-schedules')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Dangay collection');
    }

    public function test_household_without_a_profile_receives_a_not_found_response(): void
    {
        $user = User::factory()->create(['role' => 'household']);
        $this->actingAs($user, 'api');

        $response = $this->getJson('/api/v1/household/collection-schedules');

        $response->assertNotFound()
            ->assertJsonPath('message', 'Household profile not found.');
    }

    public function test_non_household_role_receives_a_forbidden_response(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'collector']), 'api');

        $response = $this->getJson('/api/v1/household/collection-schedules');

        $response->assertForbidden();
    }

    public function test_unauthenticated_request_receives_a_401_response(): void
    {
        $response = $this->getJson('/api/v1/household/collection-schedules');

        $response->assertUnauthorized();
    }

    private function createHouseholdUser(string $barangay): User
    {
        $user = User::factory()->create(['role' => 'household']);

        Household::create([
            'user_id' => $user->id,
            'address' => 'Community Road',
            'barangay' => $barangay,
            'household_size' => 3,
        ]);

        return $user;
    }

    private function createSchedule(User $creator, string $barangay, string $title): CollectionSchedule
    {
        return CollectionSchedule::create([
            'title' => $title,
            'barangay' => $barangay,
            'collection_date' => '2026-11-10',
            'created_by' => $creator->id,
        ]);
    }
}
