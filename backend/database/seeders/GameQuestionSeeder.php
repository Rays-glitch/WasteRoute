<?php

namespace Database\Seeders;

use App\Models\GameQuestion;
use App\Models\WasteCategory;
use Illuminate\Database\Seeder;

class GameQuestionSeeder extends Seeder
{
    public function run(): void
    {
        $questions = [
            [
                'waste_item' => 'Banana Peel',
                'question' => 'Where should you put a banana peel?',
                'category' => 'biodegradable',
                'explanation' => 'Banana peels are organic waste that can decompose naturally.',
                'difficulty' => 'easy',
                'points' => 10,
            ],
            [
                'waste_item' => 'Plastic Water Bottle',
                'question' => 'Where should you put a plastic water bottle?',
                'category' => 'plastic',
                'explanation' => 'Empty and clean plastic bottles may be recyclable. Follow local collection rules.',
                'difficulty' => 'easy',
                'points' => 10,
            ],
            [
                'waste_item' => 'Aluminum Can',
                'question' => 'Where should you put an aluminum can?',
                'category' => 'metal',
                'explanation' => 'Aluminum cans are recyclable metal materials.',
                'difficulty' => 'easy',
                'points' => 10,
            ],
            [
                'waste_item' => 'Old Newspaper',
                'question' => 'Where should you put a clean old newspaper?',
                'category' => 'paper',
                'explanation' => 'Clean newspapers can be collected for paper recycling.',
                'difficulty' => 'easy',
                'points' => 10,
            ],
            [
                'waste_item' => 'Used Tissue',
                'question' => 'Where should you put a used tissue?',
                'category' => 'residual',
                'explanation' => 'Used tissues are generally classified as residual waste.',
                'difficulty' => 'medium',
                'points' => 15,
            ],
            [
                'waste_item' => 'Used Battery',
                'question' => 'Where should you put a used battery?',
                'category' => 'special-waste',
                'explanation' => 'Batteries require special handling and should not be mixed with ordinary waste.',
                'difficulty' => 'medium',
                'points' => 15,
            ],
        ];

        foreach ($questions as $question) {
            $category = WasteCategory::where(
                'slug',
                $question['category']
            )->firstOrFail();

            GameQuestion::updateOrCreate(
                ['waste_item' => $question['waste_item']],
                [
                    'waste_category_id' => $category->id,
                    'question' => $question['question'],
                    'explanation' => $question['explanation'],
                    'difficulty' => $question['difficulty'],
                    'points' => $question['points'],
                    'is_active' => true,
                ]
            );
        }
    }
}