<?php

namespace Database\Seeders;

use App\Modules\Grade\Grade;
use Illuminate\Database\Seeder;

class GradeSeeder extends Seeder
{
    public function run(): void
    {
        $grades = [
            ['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1],
            ['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2],
            ['name' => 'Lớp 8', 'slug' => 'lop-8', 'order_index' => 3],
            ['name' => 'Lớp 9', 'slug' => 'lop-9', 'order_index' => 4],
        ];

        foreach ($grades as $grade) {
            Grade::firstOrCreate(
                ['slug' => $grade['slug']],
                [
                    'name' => $grade['name'],
                    'order_index' => $grade['order_index'],
                ]
            );
        }
    }
}
