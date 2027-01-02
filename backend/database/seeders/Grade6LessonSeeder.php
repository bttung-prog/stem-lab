<?php

namespace Database\Seeders;

use App\Modules\Grade\Grade;
use App\Modules\Lesson\Lesson;
use App\Modules\Topic\Topic;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class Grade6LessonSeeder extends Seeder
{
    public function run(): void
    {
        $dataPath = database_path('seeders/data/grade6_lessons.json');

        if (! is_file($dataPath)) {
            throw new RuntimeException("Không tìm thấy file dữ liệu seed Lớp 6 tại: {$dataPath}");
        }

        $raw = file_get_contents($dataPath);
        if ($raw === false) {
            throw new RuntimeException("Không thể đọc file dữ liệu seed Lớp 6 tại: {$dataPath}");
        }

        $payload = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        $gradeSlug = (string) ($payload['grade_slug'] ?? 'lop-6');
        $topicsData = $payload['topics'] ?? [];
        $lessonsData = $payload['lessons'] ?? [];

        DB::transaction(function () use ($gradeSlug, $topicsData, $lessonsData): void {
            $grade = Grade::firstOrCreate(
                ['slug' => $gradeSlug],
                [
                    'name' => 'Lớp 6',
                    'order_index' => 1,
                ]
            );

            $topicMap = [];

            foreach ($topicsData as $topicData) {
                $topic = Topic::updateOrCreate(
                    [
                        'grade_id' => $grade->id,
                        'slug' => $topicData['slug'],
                    ],
                    [
                        'name' => $topicData['name'],
                        'description' => $topicData['description'] ?? null,
                        'highlights' => $topicData['highlights'] ?? null,
                        'order_index' => (int) ($topicData['order_index'] ?? 0),
                    ]
                );

                $topicMap[$topic->slug] = $topic;
            }

            foreach ($lessonsData as $lessonData) {
                $topicSlug = $lessonData['topic_slug'] ?? null;

                if (! is_string($topicSlug) || ! isset($topicMap[$topicSlug])) {
                    throw new RuntimeException("Không tìm thấy chủ đề '{$topicSlug}' cho bài học '{$lessonData['slug']}'.");
                }

                Lesson::updateOrCreate(
                    ['slug' => $lessonData['slug']],
                    [
                        'topic_id' => $topicMap[$topicSlug]->id,
                        'title' => $lessonData['title'],
                        'description' => $lessonData['description'] ?? null,
                        'thumbnail' => $lessonData['thumbnail'] ?? null,
                        'objectives' => $lessonData['objectives'] ?? null,
                        'theory_content' => $lessonData['theory_content'] ?? null,
                        'tools_materials' => $lessonData['tools_materials'] ?? null,
                        'activities' => $lessonData['activities'] ?? null,
                        'is_published' => (bool) ($lessonData['is_published'] ?? true),
                        'order_index' => (int) ($lessonData['order_index'] ?? 0),
                    ]
                );
            }
        });
    }
}
