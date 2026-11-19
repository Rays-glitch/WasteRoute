<?php

namespace Tests\Feature;

use App\Models\CollectionSchedule;
use App\Models\Household;
use App\Models\MRF;
use App\Models\User;
use App\Policies\HouseholdPolicy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Tests\TestCase;

class ResourcePolicyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['jwt.secret' => 'test-jwt-secret-for-feature-tests']);
    }

    public function test_household_policy_prevents_reading_another_households_reports(): void
    {
        $owner = User::factory()->create(['role' => 'household']);
        $otherHousehold = User::factory()->create(['role' => 'household']);
        $ownerHousehold = $owner->household()->create([
            'address' => 'Owner address',
            'barangay' => config('roxas.barangays')[0],
            'household_size' => 2,
        ]);
        $otherHousehold->household()->create([
            'address' => 'Other address',
            'barangay' => config('roxas.barangays')[1],
            'household_size' => 3,
        ]);

        $this->assertInstanceOf(HouseholdPolicy::class, Gate::getPolicyFor(Household::class));
        $this->assertSame($owner->id, $ownerHousehold->user_id);
        $this->assertTrue((new HouseholdPolicy())->viewHouseholdReports($owner, $ownerHousehold));
        $this->assertTrue(Gate::forUser($owner)->allows('viewHouseholdReports', $ownerHousehold));

        $this->withToken($this->loginToken($otherHousehold))
            ->getJson("/api/v1/households/{$ownerHousehold->id}/waste-reports")
            ->assertForbidden();

        $this->withToken($this->loginToken($owner))
            ->getJson("/api/v1/households/{$ownerHousehold->id}/waste-reports")
            ->assertOk();
    }

    public function test_resource_policies_allow_menro_management_and_assigned_collector_reads(): void
    {
        $menro = User::factory()->create(['role' => 'menro']);
        $collector = User::factory()->create(['role' => 'collector']);
        $otherCollector = User::factory()->create(['role' => 'collector']);
        $schedule = CollectionSchedule::create([
            'title' => 'Schedule',
            'description' => null,
            'barangay' => config('roxas.barangays')[0],
            'address' => null,
            'collection_date' => '2026-12-01',
            'collection_time' => null,
            'collector_id' => $collector->id,
            'status' => 'scheduled',
            'created_by' => $menro->id,
        ]);
        $mrf = MRF::create([
            'name' => 'MRF',
            'barangay' => config('roxas.barangays')[0],
            'address' => 'Address',
            'latitude' => 13.0,
            'longitude' => 121.0,
            'contact_person' => null,
            'contact_number' => null,
            'description' => null,
            'status' => 'active',
            'created_by' => $menro->id,
        ]);

        $this->assertTrue(Gate::forUser($menro)->allows('create', CollectionSchedule::class));
        $this->assertTrue(Gate::forUser($menro)->allows('delete', $mrf));
        $this->assertTrue(Gate::forUser($collector)->allows('view', $schedule));
        $this->assertFalse(Gate::forUser($otherCollector)->allows('view', $schedule));
        $this->assertFalse(Gate::forUser($collector)->allows('update', $mrf));
    }

    private function loginToken(User $user): string
    {
        return $this->postJson('/api/v1/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->json('token');
    }
}
