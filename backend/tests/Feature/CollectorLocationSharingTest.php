<?php

namespace Tests\Feature;

use App\Models\CollectionSchedule;
use App\Models\CollectorLocation;
use App\Models\Household;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CollectorLocationSharingTest extends TestCase
{
    use RefreshDatabase;

    public function test_location_is_shared_with_assigned_households_and_menro_only_while_active(): void
    {
        $collector = User::factory()->create(['role' => 'collector']);
        $menro = User::factory()->create(['role' => 'menro']);
        $schedule = $this->createSchedule($collector, $menro, 'Dangay');
        $household = $this->createHousehold('Dangay');

        $this->actingAs($collector, 'api');
        $this->postJson($this->locationUrl($schedule), [
            'latitude' => 12.5281,
            'longitude' => 121.4421,
            'accuracy' => 8,
        ])->assertOk();

        $this->actingAs($household, 'api');
        $this->getJson('/api/v1/household/collection-schedules')
            ->assertOk()
            ->assertJsonPath('data.0.collector.name', $collector->name)
            ->assertJsonPath('data.0.collector_location.latitude', 12.5281);

        $this->actingAs($menro, 'api');
        $this->getJson('/api/v1/collection-schedules')
            ->assertOk()
            ->assertJsonPath('data.0.collector_location.longitude', 121.4421);
    }

    public function test_household_in_another_barangay_cannot_see_a_collectors_location(): void
    {
        $collector = User::factory()->create(['role' => 'collector']);
        $menro = User::factory()->create(['role' => 'menro']);
        $schedule = $this->createSchedule($collector, $menro, 'Dangay');
        $household = $this->createHousehold('Victoria');

        $this->actingAs($collector, 'api');
        $this->postJson($this->locationUrl($schedule), [
            'latitude' => 12.5281,
            'longitude' => 121.4421,
        ])->assertOk();

        $this->actingAs($household, 'api');
        $this->getJson('/api/v1/household/collection-schedules')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_collector_can_only_share_location_for_their_own_scheduled_collection(): void
    {
        $collector = User::factory()->create(['role' => 'collector']);
        $otherCollector = User::factory()->create(['role' => 'collector']);
        $menro = User::factory()->create(['role' => 'menro']);
        $schedule = $this->createSchedule($collector, $menro, 'Dangay');
        $this->actingAs($otherCollector, 'api');

        $this->postJson($this->locationUrl($schedule), [
            'latitude' => 12.5281,
            'longitude' => 121.4421,
        ])->assertNotFound();

        $this->assertDatabaseCount('collector_locations', 0);
    }

    public function test_completed_collection_stops_location_sharing(): void
    {
        $collector = User::factory()->create(['role' => 'collector']);
        $menro = User::factory()->create(['role' => 'menro']);
        $schedule = $this->createSchedule($collector, $menro, 'Dangay');
        $this->actingAs($collector, 'api');

        $this->postJson($this->locationUrl($schedule), [
            'latitude' => 12.5281,
            'longitude' => 121.4421,
        ])->assertOk();
        $this->postJson("/api/v1/collector/collection-schedules/{$schedule->id}/complete")
            ->assertOk();

        $this->assertDatabaseHas('collector_locations', [
            'collector_id' => $collector->id,
            'is_active' => false,
        ]);
    }

    public function test_explicit_stop_ends_collector_location_sharing(): void
    {
        $collector = User::factory()->create(['role' => 'collector']);
        $menro = User::factory()->create(['role' => 'menro']);
        $schedule = $this->createSchedule($collector, $menro, 'Dangay');
        $this->actingAs($collector, 'api');

        $this->postJson($this->locationUrl($schedule), [
            'latitude' => 12.5281,
            'longitude' => 121.4421,
        ])->assertOk();
        $this->postJson("/api/v1/collector/collection-schedules/{$schedule->id}/location/stop")
            ->assertOk();

        $this->assertDatabaseHas('collector_locations', [
            'collector_id' => $collector->id,
            'is_active' => false,
        ]);
    }

    public function test_stale_collector_location_is_not_shared_with_households(): void
    {
        $collector = User::factory()->create(['role' => 'collector']);
        $menro = User::factory()->create(['role' => 'menro']);
        $schedule = $this->createSchedule($collector, $menro, 'Dangay');
        $household = $this->createHousehold('Dangay');
        $this->actingAs($collector, 'api');

        $this->postJson($this->locationUrl($schedule), [
            'latitude' => 12.5281,
            'longitude' => 121.4421,
        ])->assertOk();
        CollectorLocation::query()->where('collector_id', $collector->id)
            ->update(['last_updated_at' => now()->subMinutes(3)]);

        $this->actingAs($household, 'api');
        $this->getJson('/api/v1/household/collection-schedules')
            ->assertOk()
            ->assertJsonPath('data.0.collector_location', null);
    }

    public function test_location_coordinates_are_validated(): void
    {
        $collector = User::factory()->create(['role' => 'collector']);
        $menro = User::factory()->create(['role' => 'menro']);
        $schedule = $this->createSchedule($collector, $menro, 'Dangay');
        $this->actingAs($collector, 'api');

        $this->postJson($this->locationUrl($schedule), [
            'latitude' => 190,
            'longitude' => 500,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['latitude', 'longitude']);
    }

    public function test_barangay_endpoint_returns_all_twenty_official_roxas_barangays(): void
    {
        $this->getJson('/api/v1/locations/barangays')
            ->assertOk()
            ->assertJsonCount(20, 'data')
            ->assertJsonFragment(['Dangay']);
    }

    private function createHousehold(string $barangay): User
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

    private function createSchedule(User $collector, User $menro, string $barangay): CollectionSchedule
    {
        return CollectionSchedule::create([
            'title' => 'Barangay collection',
            'barangay' => $barangay,
            'collection_date' => now()->toDateString(),
            'collector_id' => $collector->id,
            'created_by' => $menro->id,
        ]);
    }

    private function locationUrl(CollectionSchedule $schedule): string
    {
        return "/api/v1/collector/collection-schedules/{$schedule->id}/location";
    }
}
