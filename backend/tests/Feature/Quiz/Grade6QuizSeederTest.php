<?php

namespace Tests\Feature\Quiz;

use App\Constants\Roles;
use App\Modules\Lesson\Lesson;
use App\Modules\Quiz\Question;
use App\Modules\Quiz\QuestionOption;
use App\Utils\JwtHelper;
use Database\Seeders\Grade6LessonSeeder;
use Database\Seeders\Grade6QuizSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Grade6QuizSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'jwt.access_secret' => str_repeat('a', 64),
            'jwt.refresh_secret' => str_repeat('b', 64),
            'jwt.access_ttl' => 900,
            'jwt.refresh_ttl' => 604800,
            'jwt.issuer' => 'https://example.test',
        ]);
    }

    public function test_seeder_imports_grade6_quizzes_idempotently_and_matches_quiz_apis(): void
    {
        $this->seed(Grade6LessonSeeder::class);
        $this->seed(Grade6QuizSeeder::class);

        $expectedSlugs = [
            'khtn6-phep-do',
            'khtn6-chuyen-the',
            'khtn6-luc-nang-luong',
            'khtn6-oxygen-khong-khi',
            'khtn6-hoa-tan-tach-chat',
            'khtn6-kinh-hien-vi',
            'khtn6-quan-sat-te-bao',
            'khtn6-vi-khuan-nguyen-sinh',
            'toan6-tinh-doi-xung',
            'toan6-xac-suat-thuc-nghiem',
        ];

        $this->assertSame(100, Question::count());
        $this->assertSame(400, QuestionOption::count());

        foreach ($expectedSlugs as $slug) {
            $lesson = Lesson::where('slug', $slug)->firstOrFail();
            $questions = Question::where('lesson_id', $lesson->id)
                ->with(['options' => static fn ($query) => $query->orderBy('id')])
                ->orderBy('order_index')
                ->get();

            $this->assertCount(10, $questions);
            $this->assertSame(range(1, 10), $questions->pluck('order_index')->all());

            foreach ($questions as $question) {
                $this->assertNotEmpty($question->content);
                $this->assertNotEmpty($question->explanation);
                $this->assertCount(4, $question->options);
                $this->assertSame(1, $question->options->where('is_correct', true)->count());
            }
        }

        // Re-running without changes preserves existing option IDs and counts
        $firstLesson = Lesson::where('slug', 'khtn6-phep-do')->firstOrFail();
        $firstQuestion = Question::where('lesson_id', $firstLesson->id)
            ->where('order_index', 1)
            ->firstOrFail();
        $originalOptionIds = $firstQuestion->options()->orderBy('id')->pluck('id')->all();

        $this->seed(Grade6QuizSeeder::class);

        $this->assertSame(100, Question::count());
        $this->assertSame(400, QuestionOption::count());
        $this->assertSame(
            $originalOptionIds,
            $firstQuestion->options()->orderBy('id')->pluck('id')->all()
        );

        // Tamper one question and its options, then re-seed to verify refresh without duplicates
        $firstQuestion->update(['content' => 'Nội dung tạm sửa', 'explanation' => null]);
        $firstQuestion->options()->update(['is_correct' => false]);

        $this->seed(Grade6QuizSeeder::class);

        $this->assertSame(100, Question::count());
        $this->assertSame(400, QuestionOption::count());

        $firstQuestion->refresh();
        $this->assertStringStartsWith('Trước khi đo chiều dài', $firstQuestion->content);
        $this->assertNotNull($firstQuestion->explanation);
        $this->assertSame(1, $firstQuestion->options()->where('is_correct', true)->count());

        // Public take-quiz API serves 10 questions cleanly without exposing answers
        $publicRes = $this->getJson("/api/v1/quizzes/lessons/{$firstLesson->id}")
            ->assertOk()
            ->assertJsonPath('data.lesson_id', $firstLesson->id)
            ->assertJsonPath('data.total_questions', 10);

        $this->assertCount(10, $publicRes->json('data.questions'));
        $this->assertCount(4, $publicRes->json('data.questions.0.options'));
        $this->assertArrayNotHasKey('explanation', $publicRes->json('data.questions.0'));
        $this->assertArrayNotHasKey('is_correct', $publicRes->json('data.questions.0.options.0'));

        // Admin question listing API returns explanations and correct flags
        $adminToken = JwtHelper::generateAccessToken([
            'sub' => 1,
            'role' => Roles::ADMIN,
        ]);

        $adminRes = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/lessons/{$firstLesson->id}/questions")
            ->assertOk();

        $this->assertCount(10, $adminRes->json('data'));
        $this->assertNotEmpty($adminRes->json('data.0.explanation'));
        $this->assertFalse($adminRes->json('data.0.options.0.is_correct'));
        $this->assertTrue($adminRes->json('data.0.options.1.is_correct'));
    }
}
