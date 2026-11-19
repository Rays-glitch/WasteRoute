<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use LogicException;
use Symfony\Component\HttpFoundation\Response;

class EnsureTokenHasAbility
{
    public function handle(
        Request $request,
        Closure $next,
        string ...$requiredAbilities
    ): Response {
        if ($requiredAbilities === []) {
            throw new LogicException('The ability middleware requires at least one ability.');
        }

        $tokenAbilities = auth('api')->payload()->get('abilities', []);

        foreach ($requiredAbilities as $ability) {
            if (! is_array($tokenAbilities) || ! in_array($ability, $tokenAbilities, true)) {
                return response()->json([
                    'message' => 'This token does not have the required ability.',
                ], 403);
            }
        }

        return $next($request);
    }
}
