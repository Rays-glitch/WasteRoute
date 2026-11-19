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
                'waste_item' => 'Eggshells',
                'question' => 'Which category is best for clean eggshells?',
                'category' => 'biodegradable',
                'explanation' => 'Eggshells are organic scraps and can be composted.',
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
            [
                'waste_item' => 'Greasy Pizza Box',
                'question' => 'Where should a heavily food-stained pizza box go?',
                'category' => 'residual',
                'explanation' => 'Heavy food and grease contamination can make cardboard unsuitable for recycling.',
                'difficulty' => 'medium',
                'points' => 15,
            ],
            [
                'waste_item' => 'Clean Plastic Container',
                'question' => 'Where should a clean plastic container go?',
                'category' => 'plastic',
                'explanation' => 'Clean plastic containers can be recycled where the local collection program accepts them.',
                'difficulty' => 'medium',
                'points' => 15,
            ],
            [
                'waste_item' => 'Expired Medicine',
                'question' => 'How should expired medicine be sorted?',
                'category' => 'special-waste',
                'explanation' => 'Medicine should not be placed in compost or ordinary recyclables. Ask the local health unit about safe collection.',
                'difficulty' => 'hard',
                'points' => 30,
            ],
            [
                'waste_item' => 'Used Cooking Oil',
                'question' => 'How should cooled used cooking oil be handled?',
                'category' => 'special-waste',
                'explanation' => 'Never pour oil into drains. Keep it contained and follow local special-waste guidance.',
                'difficulty' => 'hard',
                'points' => 30,
            ],
            [
                'waste_item' => 'Broken Ceramic Plate',
                'question' => 'Which category is safest for broken ceramic pieces?',
                'category' => 'residual',
                'explanation' => 'Ceramics are not accepted as ordinary glass recyclables in many local programs. Wrap sharp pieces before disposal.',
                'difficulty' => 'hard',
                'points' => 30,
            ],
            [
                'waste_item' => 'Oil-Stained Cardboard',
                'question' => 'Where should cardboard soaked with oil go?',
                'category' => 'residual',
                'explanation' => 'Oil contamination can prevent cardboard from being recycled. Keep it separate from clean paper.',
                'difficulty' => 'hard',
                'points' => 30,
            ],
            [
                'waste_item' => 'Aerosol Can',
                'question' => 'How should a pressurized aerosol can be handled?',
                'category' => 'special-waste',
                'explanation' => 'Aerosol containers can be hazardous even when empty. Follow local collection instructions and do not puncture them.',
                'difficulty' => 'hard',
                'points' => 30,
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