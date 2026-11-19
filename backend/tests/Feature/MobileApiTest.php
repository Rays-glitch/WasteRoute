<?php

namespace Tests\Feature;

use App\Models\CollectionSchedule;
use App\Models\CollectorLocation;
use App\Models\GameQuestion;
use App\Models\User;
use App\Models\WasteCategory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MobileApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['jwt.secret' => 'test-jwt-secret-for-feature-tests']);
    }

    public function test_households_only_receive_schedules_for_their_barangay_and_menro_can_list_collectors(): void
    {
        $menro = User::factory()->create(['role' => 'menro']);
        $collector = User::factory()->create(['role' => 'collector']);
        $firstBarangay = config('roxas.barangays')[0];
        $secondBarangay = config('roxas.barangays')[1];
        $household = User::factory()->create(['role' => 'household']);
        $household->household()->create([
            'address' => 'First address',
            'barangay' => $firstBarangay,
            'household_size' => 2,
        ]);
        $otherHousehold = User::factory()->create(['role' => 'household']);
        $otherHousehold->household()->create([
            'address' => 'Second address',
            'barangay' => $secondBarangay,
            'household_size' => 3,
        ]);
        $this->createSchedule($menro, $collector, $firstBarangay, 'First schedule');
        $this->createSchedule($menro, $collector, $secondBarangay, 'Second schedule');

        $this->withToken($this->loginToken($household))
            ->getJson('/api/v1/household/collection-schedules')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'First schedule');

        $this->withToken($this->loginToken($otherHousehold))
            ->getJson('/api/v1/household/collection-schedules')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Second schedule');

        $this->withToken($this->loginToken($menro))
            ->getJson('/api/v1/menro/collectors')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $collector->id);

        $this->withToken($this->loginToken($household))
            ->getJson('/api/v1/menro/collectors')
            ->assertForbidden();
    }

    public function test_collector_location_is_visible_to_the_matching_household_and_stops_when_collection_is_completed(): void
    {
        $menro = User::factory()->create(['role' => 'menro']);
        $collector = User::factory()->create(['role' => 'collector']);
        $barangay = config('roxas.barangays')[0];
        $household = User::factory()->create(['role' => 'household']);
        $household->household()->create([
            'address' => 'Household address',
            'barangay' => $barangay,
            'household_size' => 2,
        ]);
        $schedule = $this->createSchedule($menro, $collector, $barangay, 'Route A');
        $collectorToken = $this->loginToken($collector);

        $this->withToken($collectorToken)
            ->postJson("/api/v1/collector/collection-schedules/{$schedule->id}/location", [
                'latitude' => 13.2,
                'longitude' => 121.1,
                'accuracy' => 8,
            ])
            ->assertOk();

        $householdToken = $this->loginToken($household);
        $this->withToken($householdToken)
            ->getJson('/api/v1/household/collection-schedules')
            ->assertOk()
            ->assertJsonPath('data.0.collector_location.latitude', 13.2)
            ->assertJsonPath('data.0.collector_location.longitude', 121.1);

        $collectorToken = $this->loginToken($collector);
        $this->withToken($collectorToken)
            ->postJson("/api/v1/collector/collection-schedules/{$schedule->id}/complete")
            ->assertOk()
            ->assertJsonPath('data.status', 'completed');

        $this->assertDatabaseHas('collector_locations', [
            'collector_id' => $collector->id,
            'collection_schedule_id' => $schedule->id,
            'is_active' => false,
        ]);

        $householdToken = $this->loginToken($household);
        $this->withToken($householdToken)
            ->getJson('/api/v1/household/collection-schedules')
            ->assertOk()
            ->assertJsonPath('data.0.collector_location', null);
    }

    public function test_collector_cannot_share_or_complete_an_unassigned_schedule(): void
    {
        $menro = User::factory()->create(['role' => 'menro']);
        $assignedCollector = User::factory()->create(['role' => 'collector']);
        $otherCollector = User::factory()->create(['role' => 'collector']);
        $schedule = $this->createSchedule(
            $menro,
            $assignedCollector,
            config('roxas.barangays')[0],
            'Assigned route'
        );
        $token = $this->loginToken($otherCollector);

        $this->withToken($token)
            ->postJson("/api/v1/collector/collection-schedules/{$schedule->id}/location", [
                'latitude' => 13.2,
                'longitude' => 121.1,
            ])
            ->assertNotFound();

        $this->withToken($token)
            ->postJson("/api/v1/collector/collection-schedules/{$schedule->id}/complete")
            ->assertNotFound();

        $this->assertDatabaseCount('collector_locations', 0);
        $this->assertDatabaseHas('collection_schedules', [
            'id' => $schedule->id,
            'status' => 'scheduled',
        ]);
    }

    public function test_menro_schedule_changes_stop_existing_location_sharing(): void
    {
        $menro = User::factory()->create(['role' => 'menro']);
        $collector = User::factory()->create(['role' => 'collector']);
        $replacementCollector = User::factory()->create(['role' => 'collector']);
        $schedule = $this->createSchedule(
            $menro,
            $collector,
            config('roxas.barangays')[0],
            'Route to reassign'
        );
        $collectorToken = $this->loginToken($collector);

        $this->withToken($collectorToken)
            ->postJson("/api/v1/collector/collection-schedules/{$schedule->id}/location", [
                'latitude' => 13.2,
                'longitude' => 121.1,
            ])
            ->assertOk();

        $this->withToken($this->loginToken($menro))
            ->patchJson("/api/v1/collection-schedules/{$schedule->id}", [
                'collector_id' => $replacementCollector->id,
            ])
            ->assertOk();

        $this->assertDatabaseHas('collector_locations', [
            'collector_id' => $collector->id,
            'collection_schedule_id' => $schedule->id,
            'is_active' => false,
        ]);
    }

    public function test_mobile_game_modes_bin_answers_and_rewards_are_saved(): void
    {
        $user = User::factory()->create(['role' => 'household']);
        $household = $user->household()->create([
            'address' => 'Household address',
            'barangay' => config('roxas.barangays')[0],
            'household_size' => 2,
        ]);
        $category = WasteCategory::create([
            'name' => 'Plastic',
            'slug' => 'plastic',
            'bin_color' => '#7abfff',
            'icon' => 'recycle',
            'is_active' => true,
        ]);
        foreach (range(1, 2) as $number) {
            GameQuestion::create([
                'waste_category_id' => $category->id,
                'question' => "Question {$number}",
                'waste_item' => "Plastic item {$number}",
                'difficulty' => 'easy',
                'points' => 20,
                'is_active' => true,
            ]);
        }
        GameQuestion::create([
            'waste_category_id' => $category->id,
            'question' => 'Medium question',
            'waste_item' => 'Medium plastic item',
            'difficulty' => 'medium',
            'points' => 30,
            'is_active' => true,
        ]);

        $token = $this->loginToken($user);
        $game = $this->withToken($token)
            ->postJson('/api/v1/game/start', ['mode' => 'easy'])
            ->assertCreated()
            ->assertJsonPath('data.mode', 'easy')
            ->assertJsonCount(2, 'data.questions');

        $sessionId = $game->json('data.id');
        $questions = $game->json('data.questions');

        $this->withToken($token)
            ->postJson('/api/v1/game/answer', [
                'game_session_id' => $sessionId,
                'game_question_id' => $questions[0]['id'],
                'selected_bin' => 'recyclable',
            ])
            ->assertOk()
            ->assertJsonPath('data.is_correct', true)
            ->assertJsonPath('data.points_earned', 20);

        $this->withToken($token)
            ->postJson('/api/v1/game/answer', [
                'game_session_id' => $sessionId,
                'game_question_id' => $questions[1]['id'],
                'selected_bin' => 'missed',
            ])
            ->assertOk()
            ->assertJsonPath('data.is_correct', false)
            ->assertJsonPath('data.points_earned', 0);

        $this->withToken($token)
            ->postJson('/api/v1/game/finish', ['game_session_id' => $sessionId])
            ->assertOk()
            ->assertJsonPath('data.total_points', 20)
            ->assertJsonPath('data.household_xp', 20)
            ->assertJsonPath('data.household_eco_points', 20)
            ->assertJsonPath('data.household_level', 1);

        $this->assertDatabaseHas('households', [
            'id' => $household->id,
            'xp' => 20,
            'eco_points' => 20,
            'level' => 1,
        ]);

        $this->withToken($token)
            ->getJson('/api/v1/household')
            ->assertOk()
            ->assertJsonPath('household.xp', 20)
            ->assertJsonPath('household.eco_points', 20);

        $this->withToken($token)
            ->postJson('/api/v1/game/start', ['mode' => 'medium'])
            ->assertForbidden();
    }

    private function createSchedule(
        User $menro,
        User $collector,
        string $barangay,
        string $title
    ): CollectionSchedule {
        return CollectionSchedule::create([
            'title' => $title,
            'description' => null,
            'barangay' => $barangay,
            'address' => null,
            'collection_date' => '2026-12-01',
            'collection_time' => null,
            'collector_id' => $collector->id,
            'status' => 'scheduled',
            'created_by' => $menro->id,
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
