<?php

namespace Database\Seeders;

use App\Models\WasteCategory;
use Illuminate\Database\Seeder;

class WasteCategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'name' => 'Biodegradable',
                'slug' => 'biodegradable',
                'description' => 'Organic waste that can naturally decompose.',
                'bin_color' => '#16A34A',
                'icon' => 'leaf',
            ],
            [
                'name' => 'Plastic',
                'slug' => 'plastic',
                'description' => 'Plastic waste such as bottles and containers.',
                'bin_color' => '#2563EB',
                'icon' => 'recycle',
            ],
            [
                'name' => 'Metal',
                'slug' => 'metal',
                'description' => 'Recyclable metal waste such as aluminum cans.',
                'bin_color' => '#F59E0B',
                'icon' => 'can',
            ],
            [
                'name' => 'Paper',
                'slug' => 'paper',
                'description' => 'Clean and recyclable paper materials.',
                'bin_color' => '#0EA5E9',
                'icon' => 'file-text',
            ],
            [
                'name' => 'Residual',
                'slug' => 'residual',
                'description' => 'Waste that cannot be recycled or composted.',
                'bin_color' => '#374151',
                'icon' => 'trash-2',
            ],
            [
                'name' => 'Special Waste',
                'slug' => 'special-waste',
                'description' => 'Waste requiring special handling and disposal.',
                'bin_color' => '#DC2626',
                'icon' => 'alert-triangle',
            ],
        ];

        foreach ($categories as $category) {
            WasteCategory::updateOrCreate(
                ['slug' => $category['slug']],
                $category + ['is_active' => true]
            );
        }
    }
}