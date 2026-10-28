<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GameQuestion;
use Illuminate\Http\JsonResponse;

class GameController extends Controller
{
    public function questions(): JsonResponse
    {
        $questions = GameQuestion::with('wasteCategory:id,name,slug,bin_color,icon')
            ->where('is_active', true)
            ->inRandomOrder()
            ->get()
            ->map(function ($question) {
                return [
                    'id' => $question->id,
                    'question' => $question->question,
                    'waste_item' => $question->waste_item,
                    'image' => $question->image,
                    'difficulty' => $question->difficulty,
                    'points' => $question->points,
                    'category' => [
                        'id' => $question->wasteCategory->id,
                        'name' => $question->wasteCategory->name,
                        'slug' => $question->wasteCategory->slug,
                        'bin_color' => $question->wasteCategory->bin_color,
                        'icon' => $question->wasteCategory->icon,
                    ],
                ];
            });

        return response()->json([
            'message' => 'Game questions retrieved successfully.',
            'data' => $questions,
        ]);
    }
}
