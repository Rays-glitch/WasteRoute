<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)],
            'address' => ['required', 'string', 'max:255'],
            'barangay' => ['required', 'string', 'max:100'],
            'household_size' => ['nullable', 'integer', 'min:1'],
        ]);

        $user = DB::transaction(function () use ($validated) {
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'role' => 'household',
            ]);

            $user->household()->create([
                'address' => $validated['address'],
                'barangay' => $validated['barangay'],
                'household_size' => $validated['household_size'] ?? 1,
            ]);

            return $user;
        });

        return response()->json([
            'message' => 'Household registered successfully.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
            'household' => [
                'address' => $user->household->address,
                'barangay' => $user->household->barangay,
                'household_size' => $user->household->household_size,
            ],
        ], 201);
    }

    
public function login(Request $request)
{
    $validated = $request->validate([
        'email' => ['required', 'email'],
        'password' => ['required', 'string'],
    ]);

    $user = User::where('email', $validated['email'])->first();

    if (
        !$user ||
        !Hash::check($validated['password'], $user->password)
    ) {
        return response()->json([
            'message' => 'Invalid email or password.',
        ], 401);
    }

    $token = $user->createToken('wasteroute-web')->plainTextToken;

    return response()->json([
        'message' => 'Login successful.',
        'token' => $token,
        'user' => [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
        ],
    ]);
}


public function logout(Request $request)
{
    $request->user()->currentAccessToken()->delete();

    return response()->json([
        'message' => 'Logged out successfully.',
    ]);
}


}
