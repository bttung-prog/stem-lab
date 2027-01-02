<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            AdminSeeder::class,
            GradeSeeder::class,
            Grade6LessonSeeder::class,
            Grade6QuizSeeder::class,
        ]);
    }
}
