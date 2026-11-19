<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class JwtAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['jwt.secret' => 'test-jwt-secret-for-feature-tests']);
    }

    public function test_login_returns_a_jwt_that_authenticates_and_can_be_revoked(): void
    {
        $user = User::factory()->create([
            'role' => 'collector',
            'password' => 'correct-password',
        ]);

        $loginResponse = $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'correct-password',
        ]);

        $loginResponse->assertOk()
            ->assertJsonPath('token_type', 'bearer')
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('user.role', 'collector');

        $token = $loginResponse->json('token');

        $this->withToken($token)
            ->getJson('/api/v1/user')
            ->assertOk()
            ->assertJsonPath('id', $user->id);

        $this->withToken($token)
            ->postJson('/api/v1/logout')
            ->assertOk();

        $this->withToken($token)
            ->getJson('/api/v1/user')
            ->assertUnauthorized();
    }

    public function test_login_rejects_invalid_credentials(): void
    {
        $user = User::factory()->create(['password' => 'correct-password']);

        $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'incorrect-password',
        ])->assertUnauthorized()
            ->assertJsonPath('message', 'Invalid email or password.');
    }

    public function test_household_registration_persists_credentials_and_profile(): void
    {
        $barangay = config('roxas.barangays')[0];

        $response = $this->postJson('/api/v1/register', [
            'name' => 'Mobile Household',
            'email' => 'mobile-household@example.com',
            'password' => 'correct-password',
            'password_confirmation' => 'correct-password',
            'address' => '12 Green Street',
            'barangay' => $barangay,
            'household_size' => 3,
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.role', 'household')
            ->assertJsonPath('household.barangay', $barangay);

        $user = User::where('email', 'mobile-household@example.com')->firstOrFail();

        $this->assertTrue(password_verify('correct-password', $user->password));
        $this->assertDatabaseHas('households', [
            'user_id' => $user->id,
            'address' => '12 Green Street',
            'barangay' => $barangay,
            'household_size' => 3,
        ]);

        $this->postJson('/api/v1/login', [
            'email' => 'mobile-household@example.com',
            'password' => 'correct-password',
        ])->assertOk()
            ->assertJsonPath('user.id', $user->id);
    }

    public function test_jwt_authentication_preserves_household_role_permissions(): void
    {
        $user = User::factory()->create([
            'role' => 'household',
            'password' => 'correct-password',
        ]);
        $barangay = config('roxas.barangays')[0];
        $user->household()->create([
            'address' => '12 Green Street',
            'barangay' => $barangay,
            'household_size' => 2,
        ]);

        $token = $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'correct-password',
        ])->assertOk()->json('token');

        $this->withToken($token)
            ->getJson('/api/v1/household')
            ->assertOk()
            ->assertJsonPath('data.household.barangay', $barangay);

        $this->withToken($token)
            ->getJson('/api/v1/collector/collection-schedules')
            ->assertForbidden();
    }
}
