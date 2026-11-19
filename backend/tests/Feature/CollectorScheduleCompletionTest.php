<?php

namespace Tests\Feature;

use App\Models\CollectionSchedule;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CollectorScheduleCompletionTest extends TestCase
{
    use RefreshDatabase;

    public function test_assigned_collector_can_mark_a_scheduled_pickup_complete(): void
    {
        $collector = User::factory()->create(['role' => 'collector']);
        $creator = User::factory()->create(['role' => 'menro']);
        $schedule = $this->createSchedule($collector, $creator);
        $this->actingAs($collector, 'api');

        $response = $this->postJson("/api/v1/collector/collection-schedules/{$schedule->id}/complete");

        $response->assertOk()
            ->assertJsonPath('data.status', 'completed');
        $this->assertDatabaseHas('collection_schedules', [
            'id' => $schedule->id,
            'status' => 'completed',
        ]);
    }

    public function test_collector_cannot_complete_a_schedule_assigned_to_another_collector(): void
    {
        $assignedCollector = User::factory()->create(['role' => 'collector']);
        $otherCollector = User::factory()->create(['role' => 'collector']);
        $creator = User::factory()->create(['role' => 'menro']);
        $schedule = $this->createSchedule($assignedCollector, $creator);
        $this->actingAs($otherCollector, 'api');

        $response = $this->postJson("/api/v1/collector/collection-schedules/{$schedule->id}/complete");

        $response->assertNotFound();
        $this->assertDatabaseHas('collection_schedules', [
            'id' => $schedule->id,
            'status' => 'scheduled',
        ]);
    }

    private function createSchedule(User $collector, User $creator): CollectionSchedule
    {
        return CollectionSchedule::create([
            'title' => 'Barangay collection',
            'barangay' => 'Dangay',
            'collection_date' => '2026-11-10',
            'collector_id' => $collector->id,
            'created_by' => $creator->id,
        ]);
    }
}
