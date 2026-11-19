<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Tymon\JWTAuth\JWTAuth;

class JwtAbilityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['jwt.secret' => 'test-jwt-secret-for-feature-tests']);
    }

    public function test_jwt_contains_role_abilities_and_authorizes_matching_routes(): void
    {
        $user = User::factory()->create([
            'role' => 'household',
            'password' => 'correct-password',
        ]);
        $user->household()->create([
            'address' => '12 Green Street',
            'barangay' => config('roxas.barangays')[0],
            'household_size' => 2,
        ]);

        $response = $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'correct-password',
        ])->assertOk()
            ->assertJsonPath('abilities.0', 'profile:read');

        $token = $response->json('token');
        $abilities = app(JWTAuth::class)
            ->setToken($token)
            ->getPayload()
            ->get('abilities');

        $this->assertContains('household:read', $abilities);
        $this->assertContains('waste-reports:create', $abilities);
        $this->assertNotContains('collection-schedules:delete', $abilities);

        $this->withToken($token)
            ->getJson('/api/v1/household')
            ->assertOk();
    }

    public function test_jwt_without_a_required_ability_is_forbidden(): void
    {
        config(['api_abilities.roles.household' => ['profile:read', 'auth:logout']]);

        $user = User::factory()->create([
            'role' => 'household',
            'password' => 'correct-password',
        ]);
        $user->household()->create([
            'address' => '12 Green Street',
            'barangay' => config('roxas.barangays')[0],
            'household_size' => 2,
        ]);

        $token = $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'correct-password',
        ])->assertOk()->json('token');

        $this->withToken($token)
            ->getJson('/api/v1/household')
            ->assertForbidden()
            ->assertJsonPath('message', 'This token does not have the required ability.');
    }

    public function test_menro_and_collector_tokens_receive_role_specific_abilities(): void
    {
        $menro = User::factory()->create(['role' => 'menro']);
        $collector = User::factory()->create(['role' => 'collector']);

        $menroAbilities = $this->tokenAbilities($this->loginToken($menro));
        $collectorAbilities = $this->tokenAbilities($this->loginToken($collector));

        $this->assertContains('collection-schedules:create', $menroAbilities);
        $this->assertContains('collectors:read', $menroAbilities);
        $this->assertContains('waste-reports:review', $menroAbilities);
        $this->assertNotContains('game:play', $menroAbilities);
        $this->assertContains('collection-schedules:read-assigned', $collectorAbilities);
        $this->assertContains('collection-schedules:share-location', $collectorAbilities);
        $this->assertContains('collection-schedules:complete-assigned', $collectorAbilities);
        $this->assertNotContains('collection-schedules:delete', $collectorAbilities);
    }

    private function loginToken(User $user): string
    {
        return $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->json('token');
    }

    private function tokenAbilities(string $token): array
    {
        return app(JWTAuth::class)
            ->setToken($token)
            ->getPayload()
            ->get('abilities');
    }
}
