<?php

namespace Tests\Feature;

use App\Models\GameAnswer;
use App\Models\GameQuestion;
use App\Models\GameSession;
use App\Models\Household;
use App\Models\User;
use App\Models\WasteCategory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HouseholdGameModesTest extends TestCase
{
    use RefreshDatabase;

    public function test_challenge_start_uses_the_selected_level_and_question_tier(): void
    {
        $category = $this->createCategory();
        $this->createQuestion($category, 'hard', 30);
        $householdUser = $this->createHousehold(3);
        $this->actingAs($householdUser, 'api');

        $response = $this->postJson('/api/v1/game/start', ['mode' => 'hard']);

        $response->assertCreated()
            ->assertJsonPath('data.mode', 'hard')
            ->assertJsonPath('data.questions.0.difficulty', 'hard')
            ->assertJsonPath('data.questions.0.points', 30);

        $this->assertDatabaseHas('game_sessions', [
            'household_id' => $householdUser->id,
            'game_mode' => 'hard',
        ]);
    }

    public function test_household_cannot_start_a_challenge_above_its_level(): void
    {
        $householdUser = $this->createHousehold(1);
        $this->actingAs($householdUser, 'api');

        $response = $this->postJson('/api/v1/game/start', ['mode' => 'medium']);

        $response->assertForbidden()
            ->assertJsonPath('message', 'Reach level 2 to unlock this challenge.');
        $this->assertDatabaseCount('game_sessions', 0);
    }

    public function test_invalid_challenge_mode_is_rejected(): void
    {
        $householdUser = $this->createHousehold(1);
        $this->actingAs($householdUser, 'api');

        $response = $this->postJson('/api/v1/game/start', ['mode' => 'legendary']);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors('mode');
    }

    public function test_household_profile_can_skip_dashboard_counts_for_fast_page_loads(): void
    {
        $householdUser = $this->createHousehold(2);
        $this->actingAs($householdUser, 'api');

        $this->getJson('/api/v1/household?include_dashboard=false')
            ->assertOk()
            ->assertJsonPath('data.user.id', $householdUser->id)
            ->assertJsonPath('data.household.level', 2)
            ->assertJsonPath('data.dashboard', null);
    }

    public function test_household_dashboard_includes_game_mode_in_recent_games(): void
    {
        $householdUser = $this->createHousehold(1);
        GameSession::create([
            'household_id' => $householdUser->id,
            'game_mode' => 'easy',
            'total_questions' => 1,
            'correct_answers' => 1,
            'total_points' => 10,
            'status' => 'completed',
            'started_at' => now()->subMinute(),
            'completed_at' => now(),
        ]);
        $this->actingAs($householdUser, 'api');

        $this->getJson('/api/v1/household')
            ->assertOk()
            ->assertJsonPath('data.dashboard.recent_games.0.game_mode', 'easy');
    }

    public function test_hard_answer_awards_thirty_points_and_finishes_on_the_correct_household(): void
    {
        User::factory()->create(['role' => 'menro']);
        $householdUser = $this->createHousehold(3);
        $household = $householdUser->household;
        $category = $this->createCategory();
        $question = $this->createQuestion($category, 'hard', 30);
        $this->actingAs($householdUser, 'api');

        $startResponse = $this->postJson('/api/v1/game/start', ['mode' => 'hard']);
        $sessionId = $startResponse->json('data.id');

        $answerResponse = $this->postJson('/api/v1/game/answer', [
            'game_session_id' => $sessionId,
            'game_question_id' => $question->id,
            'selected_category_id' => $category->id,
        ]);

        $answerResponse->assertOk()
            ->assertJsonPath('data.is_correct', true)
            ->assertJsonPath('data.points_earned', 30);

        $finishResponse = $this->postJson('/api/v1/game/finish', [
            'game_session_id' => $sessionId,
        ]);

        $finishResponse->assertOk()
            ->assertJsonPath('data.total_points', 30)
            ->assertJsonPath('data.household_xp', 30);
        $this->assertSame(30, $household->fresh()->xp);
        $this->assertSame(1, GameAnswer::where('game_session_id', $sessionId)->count());
        $this->assertSame($householdUser->id, GameSession::findOrFail($sessionId)->household_id);
    }

    public function test_classic_answer_uses_the_selected_category_id_not_an_assumed_id_order(): void
    {
        $this->createCategory();
        $correctCategory = WasteCategory::create([
            'name' => 'Biodegradable',
            'slug' => 'biodegradable',
            'description' => 'Organic waste.',
            'bin_color' => '#16A34A',
            'icon' => 'leaf',
            'is_active' => true,
        ]);
        $question = $this->createQuestion($correctCategory, 'easy', 10);
        $householdUser = $this->createHousehold(1);
        $this->actingAs($householdUser, 'api');

        $sessionId = $this->postJson('/api/v1/game/start', ['mode' => 'easy'])
            ->assertCreated()
            ->assertJsonPath('data.questions.0.id', $question->id)
            ->assertJsonFragment([
                'id' => $correctCategory->id,
                'slug' => $correctCategory->slug,
            ])
            ->json('data.id');

        $this->postJson('/api/v1/game/answer', [
            'game_session_id' => $sessionId,
            'game_question_id' => $question->id,
            'selected_category_id' => $correctCategory->id,
        ])->assertOk()
            ->assertJsonPath('data.is_correct', true);

        $this->assertDatabaseHas('game_answers', [
            'game_session_id' => $sessionId,
            'game_question_id' => $question->id,
            'selected_category_id' => $correctCategory->id,
            'is_correct' => true,
        ]);
    }

    public function test_game_does_not_serve_questions_with_inactive_correct_categories(): void
    {
        $category = $this->createCategory();
        $category->update(['is_active' => false]);
        $this->createQuestion($category, 'easy', 10);
        $this->actingAs($this->createHousehold(1), 'api');

        $this->postJson('/api/v1/game/start', ['mode' => 'easy'])
            ->assertNotFound()
            ->assertJsonPath('message', 'No active questions are available for this challenge yet.');
    }

    public function test_bin_catcher_accepts_recyclable_bin_for_metal_and_records_selected_bin(): void
    {
        $householdUser = $this->createHousehold(1);
        $metal = WasteCategory::create([
            'name' => 'Metal',
            'slug' => 'metal',
            'description' => 'Recyclable metal.',
            'bin_color' => '#F59E0B',
            'icon' => 'can',
            'is_active' => true,
        ]);
        $question = $this->createQuestion($metal, 'easy', 10);
        $this->actingAs($householdUser, 'api');

        $sessionId = $this->postJson('/api/v1/game/start', ['mode' => 'easy'])
            ->assertCreated()
            ->json('data.id');

        $this->postJson('/api/v1/game/answer', [
            'game_session_id' => $sessionId,
            'game_question_id' => $question->id,
            'selected_bin' => 'recyclable',
        ])->assertOk()
            ->assertJsonPath('data.is_correct', true)
            ->assertJsonPath('data.points_earned', 10);

        $this->assertDatabaseHas('game_answers', [
            'game_session_id' => $sessionId,
            'game_question_id' => $question->id,
            'selected_bin' => 'recyclable',
            'is_correct' => true,
        ]);
    }

    public function test_bin_catcher_records_a_missed_item_as_incorrect_without_points(): void
    {
        $householdUser = $this->createHousehold(1);
        $category = $this->createCategory();
        $question = $this->createQuestion($category, 'easy', 10);
        $this->actingAs($householdUser, 'api');

        $sessionId = $this->postJson('/api/v1/game/start', ['mode' => 'easy'])
            ->assertCreated()
            ->json('data.id');

        $this->postJson('/api/v1/game/answer', [
            'game_session_id' => $sessionId,
            'game_question_id' => $question->id,
            'selected_bin' => 'missed',
        ])->assertOk()
            ->assertJsonPath('data.is_correct', false)
            ->assertJsonPath('data.points_earned', 0);

        $this->assertDatabaseHas('game_answers', [
            'game_session_id' => $sessionId,
            'game_question_id' => $question->id,
            'selected_bin' => 'missed',
            'is_correct' => false,
        ]);
    }

    private function createHousehold(int $level): User
    {
        $user = User::factory()->create(['role' => 'household']);
        Household::create([
            'user_id' => $user->id,
            'address' => 'Community Road',
            'barangay' => 'Dangay',
            'household_size' => 3,
            'level' => $level,
        ]);

        return $user;
    }

    private function createCategory(): WasteCategory
    {
        return WasteCategory::create([
            'name' => 'Special Waste',
            'slug' => 'special-waste',
            'description' => 'Requires special handling.',
            'bin_color' => '#dc2626',
            'icon' => 'alert-triangle',
            'is_active' => true,
        ]);
    }

    private function createQuestion(WasteCategory $category, string $difficulty, int $points): GameQuestion
    {
        return GameQuestion::create([
            'waste_category_id' => $category->id,
            'question' => 'How should this waste be sorted?',
            'waste_item' => 'Expired medicine',
            'explanation' => 'Follow the local special waste guidance.',
            'difficulty' => $difficulty,
            'points' => $points,
            'is_active' => true,
        ]);
    }
}
