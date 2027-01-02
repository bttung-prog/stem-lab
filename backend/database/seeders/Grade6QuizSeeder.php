<?php

namespace Database\Seeders;

use App\Modules\Lesson\Lesson;
use App\Modules\Quiz\Question;
use App\Modules\Quiz\QuestionOption;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class Grade6QuizSeeder extends Seeder
{
    public function run(): void
    {
        $dataPath = database_path('seeders/data/quiz_grade_6.json');

        if (! is_file($dataPath)) {
            throw new RuntimeException("Không tìm thấy file dữ liệu seed câu hỏi Lớp 6 tại: {$dataPath}");
        }

        $raw = file_get_contents($dataPath);
        if ($raw === false) {
            throw new RuntimeException("Không thể đọc file dữ liệu seed câu hỏi Lớp 6 tại: {$dataPath}");
        }

        $payload = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        $lessonsData = $payload['lessons'] ?? [];

        if (! is_array($lessonsData) || $lessonsData === []) {
            throw new RuntimeException("File dữ liệu seed câu hỏi Lớp 6 không có danh sách bài học hợp lệ: {$dataPath}");
        }

        DB::transaction(function () use ($lessonsData): void {
            foreach ($lessonsData as $lessonData) {
                $lessonSlug = trim((string) ($lessonData['id'] ?? ''));

                if ($lessonSlug === '') {
                    throw new RuntimeException('Thiếu mã slug (id) của bài học trong file dữ liệu seed câu hỏi Lớp 6.');
                }

                $lesson = Lesson::where('slug', $lessonSlug)->first();

                if (! $lesson) {
                    throw new RuntimeException("Không tìm thấy bài học '{$lessonSlug}'. Hãy chạy Grade6LessonSeeder trước.");
                }

                $questionsData = $lessonData['questions'] ?? [];
                if (! is_array($questionsData) || $questionsData === []) {
                    continue;
                }

                foreach (array_values($questionsData) as $index => $questionData) {
                    $orderIndex = $index + 1;
                    $content = trim((string) ($questionData['question'] ?? ''));

                    if ($content === '') {
                        throw new RuntimeException("Nội dung câu hỏi #{$orderIndex} của bài '{$lessonSlug}' bị trống.");
                    }

                    $rawExplanation = isset($questionData['explanation'])
                        ? trim((string) $questionData['explanation'])
                        : '';
                    $explanation = $rawExplanation !== '' ? $rawExplanation : null;

                    $rawOptions = $questionData['options'] ?? null;
                    $correctAnswer = trim((string) ($questionData['correct_answer'] ?? ''));

                    if (! is_array($rawOptions) || count($rawOptions) < 2) {
                        throw new RuntimeException("Câu hỏi #{$orderIndex} của bài '{$lessonSlug}' phải có ít nhất 2 đáp án.");
                    }

                    $optionRows = [];
                    $correctCount = 0;

                    foreach ($rawOptions as $optionKey => $optionText) {
                        $cleanOptionText = trim((string) $optionText);

                        if ($cleanOptionText === '') {
                            throw new RuntimeException("Đáp án '{$optionKey}' ở câu #{$orderIndex} của bài '{$lessonSlug}' bị trống.");
                        }

                        $isCorrect = (string) $optionKey === $correctAnswer;
                        if ($isCorrect) {
                            $correctCount++;
                        }

                        $optionRows[] = [
                            'option_text' => $cleanOptionText,
                            'is_correct' => $isCorrect,
                        ];
                    }

                    if ($correctCount !== 1) {
                        throw new RuntimeException("Câu hỏi #{$orderIndex} của bài '{$lessonSlug}' phải có đúng 1 đáp án đúng (correct_answer='{$correctAnswer}').");
                    }

                    $question = Question::updateOrCreate(
                        [
                            'lesson_id' => $lesson->id,
                            'order_index' => $orderIndex,
                        ],
                        [
                            'content' => $content,
                            'explanation' => $explanation,
                        ]
                    );

                    $existingOptions = $question->options()
                        ->orderBy('id')
                        ->get(['option_text', 'is_correct'])
                        ->map(static fn (QuestionOption $option): array => [
                            'option_text' => (string) $option->option_text,
                            'is_correct' => (bool) $option->is_correct,
                        ])
                        ->all();

                    if ($existingOptions !== $optionRows) {
                        $question->options()->delete();
                        $question->options()->createMany($optionRows);
                    }
                }
            }
        });
    }
}
