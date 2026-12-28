<?php

namespace Tests\Feature\Quiz;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\LessonMessages;
use App\Constants\QuizMessages;
use App\Constants\Roles;
use App\Modules\Grade\Grade;
use App\Modules\Lesson\Lesson;
use App\Modules\Quiz\Question;
use App\Modules\Quiz\QuestionOption;
use App\Modules\Topic\Topic;
use App\Utils\JwtHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuizQuestionCrudTest extends TestCase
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

    public function test_public_take_quiz_endpoint_hides_answers_and_only_serves_published_lessons(): void
    {
        [$publishedLesson, $draftLesson] = $this->seedLessons();

        $q2 = Question::create([
            'lesson_id' => $publishedLesson->id,
            'content' => 'Câu 2',
            'explanation' => 'Giải thích câu 2',
            'order_index' => 2,
        ]);
        QuestionOption::create(['question_id' => $q2->id, 'option_text' => 'Đúng 2', 'is_correct' => true]);
        QuestionOption::create(['question_id' => $q2->id, 'option_text' => 'Sai 2', 'is_correct' => false]);

        $q1 = Question::create([
            'lesson_id' => $publishedLesson->id,
            'content' => 'Câu 1',
            'explanation' => 'Giải thích câu 1',
            'order_index' => 1,
        ]);
        QuestionOption::create(['question_id' => $q1->id, 'option_text' => 'Sai 1', 'is_correct' => false]);
        QuestionOption::create(['question_id' => $q1->id, 'option_text' => 'Đúng 1', 'is_correct' => true]);

        $draftQuestion = Question::create([
            'lesson_id' => $draftLesson->id,
            'content' => 'Câu bài nháp',
            'explanation' => 'Giải thích nháp',
            'order_index' => 1,
        ]);
        QuestionOption::create(['question_id' => $draftQuestion->id, 'option_text' => 'A', 'is_correct' => true]);
        QuestionOption::create(['question_id' => $draftQuestion->id, 'option_text' => 'B', 'is_correct' => false]);

        // Public endpoint returns ordered questions of published lesson WITHOUT is_correct or explanation
        $guestRes = $this->getJson("/api/v1/quizzes/lessons/{$publishedLesson->id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => QuizMessages::GET_QUIZ_SUCCESS,
                'data' => [
                    'lesson_id' => $publishedLesson->id,
                    'total_questions' => 2,
                    'pass_score' => 5,
                ],
            ]);

        $questions = $guestRes->json('data.questions');
        $this->assertSame([$q1->id, $q2->id], array_column($questions, 'id'));

        foreach ($questions as $question) {
            $this->assertArrayNotHasKey('explanation', $question);
            foreach ($question['options'] as $option) {
                $this->assertArrayNotHasKey('is_correct', $option);
                $this->assertSame(['id', 'option_text'], array_keys($option));
            }
        }

        // Draft lesson returns 404 on public take-quiz endpoint for everyone (including admin)
        $this->getJson("/api/v1/quizzes/lessons/{$draftLesson->id}")
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->getJson("/api/v1/quizzes/lessons/{$draftLesson->id}")
            ->assertStatus(404);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson("/api/v1/quizzes/lessons/{$draftLesson->id}")
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);
    }

    public function test_admin_question_endpoints_require_authentication_and_admin_role(): void
    {
        $this->getJson('/api/v1/quizzes/lessons/1/questions')
            ->assertStatus(401)
            ->assertJson(['message' => AuthMessages::UNAUTHORIZED]);

        $this->postJson('/api/v1/quizzes/lessons/1/questions/bulk', [])->assertStatus(401);
        $this->getJson('/api/v1/quizzes/questions/1')->assertStatus(401);
        $this->postJson('/api/v1/quizzes/questions', [])->assertStatus(401);
        $this->patchJson('/api/v1/quizzes/questions/1', [])->assertStatus(401);
        $this->deleteJson('/api/v1/quizzes/questions/1')->assertStatus(401);

        $studentToken = $this->studentToken();

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->getJson('/api/v1/quizzes/lessons/1/questions')
            ->assertStatus(403)
            ->assertJson(['message' => CommonMessages::FORBIDDEN_DEFAULT]);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->postJson('/api/v1/quizzes/lessons/1/questions/bulk', [])
            ->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->getJson('/api/v1/quizzes/questions/1')
            ->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->postJson('/api/v1/quizzes/questions', [])
            ->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->patchJson('/api/v1/quizzes/questions/1', [])
            ->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->deleteJson('/api/v1/quizzes/questions/1')
            ->assertStatus(403);
    }

    public function test_admin_full_question_crud_lifecycle_with_options_sync_and_cascade_delete(): void
    {
        [$lesson1, $lesson2] = $this->seedLessons();
        $adminToken = $this->adminToken();

        // Create Q1 (auto order_index = 1)
        $create1 = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/quizzes/questions', [
                'lesson_id' => $lesson1->id,
                'content' => '  Chất rắn có đặc điểm nào?  ',
                'explanation' => '  Phân tử chất rắn liên kết chặt chẽ.  ',
                'options' => [
                    ['option_text' => 'Có hình dạng xác định', 'is_correct' => true],
                    ['option_text' => 'Không có thể tích xác định', 'is_correct' => false],
                    ['option_text' => 'Chảy tràn tự do', 'is_correct' => false],
                ],
            ])
            ->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => QuizMessages::CREATE_QUESTION_SUCCESS,
                'data' => [
                    'lesson_id' => $lesson1->id,
                    'content' => 'Chất rắn có đặc điểm nào?',
                    'explanation' => 'Phân tử chất rắn liên kết chặt chẽ.',
                    'order_index' => 1,
                ],
            ]);

        $q1Id = $create1->json('data.id');
        $this->assertCount(3, $create1->json('data.options'));
        $this->assertTrue($create1->json('data.options.0.is_correct'));

        // Create Q2 on lesson1 (auto order_index = 2)
        $create2 = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/quizzes/questions', [
                'lesson_id' => $lesson1->id,
                'content' => 'Nhiệt độ sôi của nước là bao nhiêu?',
                'options' => [
                    ['option_text' => '50°C', 'is_correct' => false],
                    ['option_text' => '100°C', 'is_correct' => true],
                ],
            ])
            ->assertStatus(201);

        $q2Id = $create2->json('data.id');
        $this->assertSame(2, $create2->json('data.order_index'));

        // Create Q3 on draft lesson2 (order_index = 5)
        $create3 = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/quizzes/questions', [
                'lesson_id' => $lesson2->id,
                'content' => 'Câu hỏi bài nháp',
                'order_index' => 5,
                'options' => [
                    ['option_text' => 'Đúng', 'is_correct' => true],
                    ['option_text' => 'Sai', 'is_correct' => false],
                ],
            ])
            ->assertStatus(201);

        $q3Id = $create3->json('data.id');

        // Per-lesson question bank for published lesson1 (includes answers & explanation)
        $lesson1Questions = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/lessons/{$lesson1->id}/questions")
            ->assertOk()
            ->assertJson(['message' => QuizMessages::GET_QUESTIONS_SUCCESS]);

        $this->assertSame([$q1Id, $q2Id], array_column($lesson1Questions->json('data'), 'id'));
        $this->assertTrue($lesson1Questions->json('data.0.options.0.is_correct'));
        $this->assertSame('Phân tử chất rắn liên kết chặt chẽ.', $lesson1Questions->json('data.0.explanation'));

        // Per-lesson question bank works for draft lesson2 as well
        $lesson2Questions = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/lessons/{$lesson2->id}/questions")
            ->assertOk();

        $this->assertSame([$q3Id], array_column($lesson2Questions->json('data'), 'id'));

        // Get detail
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/questions/{$q1Id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => QuizMessages::GET_QUESTION_DETAIL_SUCCESS,
                'data' => [
                    'id' => $q1Id,
                    'explanation' => 'Phân tử chất rắn liên kết chặt chẽ.',
                ],
            ]);

        // Patch Q2: move to lesson2 (auto order_index = 6), clear explanation, replace options
        $oldOptionIds = QuestionOption::where('question_id', $q2Id)->pluck('id')->all();

        $patched = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/v1/quizzes/questions/{$q2Id}", [
                'lesson_id' => $lesson2->id,
                'content' => 'Nhiệt độ sôi của nước ở 1 atm?',
                'explanation' => null,
                'options' => [
                    ['option_text' => '0°C', 'is_correct' => false],
                    ['option_text' => '100°C', 'is_correct' => true],
                    ['option_text' => '212°C', 'is_correct' => false],
                ],
            ])
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => QuizMessages::UPDATE_QUESTION_SUCCESS,
                'data' => [
                    'id' => $q2Id,
                    'lesson_id' => $lesson2->id,
                    'content' => 'Nhiệt độ sôi của nước ở 1 atm?',
                    'explanation' => null,
                    'order_index' => 6,
                ],
            ]);

        $this->assertCount(3, $patched->json('data.options'));
        foreach ($oldOptionIds as $oldId) {
            $this->assertDatabaseMissing('question_options', ['id' => $oldId]);
        }

        // Patch with empty payload is idempotent
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/v1/quizzes/questions/{$q2Id}", [])
            ->assertOk()
            ->assertJson(['data' => ['id' => $q2Id, 'order_index' => 6]]);

        // Delete Q2 cascades its options
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->deleteJson("/api/v1/quizzes/questions/{$q2Id}")
            ->assertOk()
            ->assertJson(['success' => true, 'message' => QuizMessages::DELETE_QUESTION_SUCCESS]);

        $this->assertDatabaseMissing('questions', ['id' => $q2Id]);
        $this->assertDatabaseCount('question_options', 5); // 3 from Q1 + 2 from Q3
    }

    public function test_admin_can_bulk_create_questions_atomically_for_a_lesson(): void
    {
        [$lesson] = $this->seedLessons();
        $adminToken = $this->adminToken();

        // Seed 1 existing question with order_index = 2
        $existing = Question::create([
            'lesson_id' => $lesson->id,
            'content' => 'Câu đã có sẵn',
            'order_index' => 2,
        ]);
        QuestionOption::create(['question_id' => $existing->id, 'option_text' => 'A', 'is_correct' => true]);
        QuestionOption::create(['question_id' => $existing->id, 'option_text' => 'B', 'is_correct' => false]);

        // Bulk create 3 questions (auto -> 3, explicit -> 7, auto -> 8)
        $bulkRes = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson->id}/questions/bulk", [
                'questions' => [
                    [
                        'content' => '  Câu bulk 1  ',
                        'explanation' => '  Giải thích 1 ',
                        'options' => [
                            ['option_text' => 'Đúng 1', 'is_correct' => true],
                            ['option_text' => 'Sai 1', 'is_correct' => false],
                        ],
                    ],
                    [
                        'content' => 'Câu bulk 2',
                        'order_index' => 7,
                        'options' => [
                            ['option_text' => 'Sai 2', 'is_correct' => false],
                            ['option_text' => 'Đúng 2', 'is_correct' => true],
                        ],
                    ],
                    [
                        'content' => 'Câu bulk 3',
                        'options' => [
                            ['option_text' => 'Đúng 3', 'is_correct' => true],
                            ['option_text' => 'Sai 3', 'is_correct' => false],
                            ['option_text' => 'Sai 3b', 'is_correct' => false],
                        ],
                    ],
                ],
            ])
            ->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => QuizMessages::CREATE_QUESTIONS_BULK_SUCCESS,
            ]);

        $created = $bulkRes->json('data');
        $this->assertCount(3, $created);
        $this->assertSame([3, 7, 8], array_column($created, 'order_index'));
        $this->assertSame('Câu bulk 1', $created[0]['content']);
        $this->assertSame('Giải thích 1', $created[0]['explanation']);
        $this->assertCount(3, $created[2]['options']);
        $this->assertDatabaseCount('questions', 4);
        $this->assertDatabaseCount('question_options', 9);

        // Atomic failure: if 2nd question has 0 correct options, 1st question must NOT be created
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson->id}/questions/bulk", [
                'questions' => [
                    [
                        'content' => 'Câu hợp lệ nhưng sẽ bị hủy',
                        'options' => [
                            ['option_text' => 'A', 'is_correct' => true],
                            ['option_text' => 'B', 'is_correct' => false],
                        ],
                    ],
                    [
                        'content' => 'Câu lỗi không có đáp án đúng',
                        'options' => [
                            ['option_text' => 'C', 'is_correct' => false],
                            ['option_text' => 'D', 'is_correct' => false],
                        ],
                    ],
                ],
            ])
            ->assertStatus(422)
            ->assertJson(['message' => QuizMessages::EXACTLY_ONE_CORRECT_OPTION]);

        $this->assertDatabaseCount('questions', 4);
        $this->assertDatabaseMissing('questions', ['content' => 'Câu hợp lệ nhưng sẽ bị hủy']);

        // Empty questions list -> 422 validation error
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson->id}/questions/bulk", [
                'questions' => [],
            ])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['questions']]);

        // Nonexistent lesson -> 404
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/quizzes/lessons/99999/questions/bulk', [
                'questions' => [
                    [
                        'content' => 'Câu cho bài không tồn tại',
                        'options' => [
                            ['option_text' => 'A', 'is_correct' => true],
                            ['option_text' => 'B', 'is_correct' => false],
                        ],
                    ],
                ],
            ])
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);
    }

    public function test_admin_question_validation_and_domain_errors(): void
    {
        [$lesson] = $this->seedLessons();
        $adminToken = $this->adminToken();

        // Missing/invalid fields -> 422
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/quizzes/questions', [
                'lesson_id' => 0,
                'content' => 'A',
                'options' => [
                    ['option_text' => 'Chỉ 1 đáp án', 'is_correct' => true],
                ],
            ])
            ->assertStatus(422)
            ->assertJson(['message' => CommonMessages::VALIDATION_ERROR])
            ->assertJsonStructure(['errors' => ['lesson_id', 'content', 'options']]);

        // Zero correct options -> 422 domain error
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/quizzes/questions', [
                'lesson_id' => $lesson->id,
                'content' => 'Câu không có đáp án đúng',
                'options' => [
                    ['option_text' => 'A', 'is_correct' => false],
                    ['option_text' => 'B', 'is_correct' => false],
                ],
            ])
            ->assertStatus(422)
            ->assertJson(['message' => QuizMessages::EXACTLY_ONE_CORRECT_OPTION]);

        // Multiple correct options -> 422 domain error
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/quizzes/questions', [
                'lesson_id' => $lesson->id,
                'content' => 'Câu có 2 đáp án đúng',
                'options' => [
                    ['option_text' => 'A', 'is_correct' => true],
                    ['option_text' => 'B', 'is_correct' => true],
                ],
            ])
            ->assertStatus(422)
            ->assertJson(['message' => QuizMessages::EXACTLY_ONE_CORRECT_OPTION]);

        // Duplicate option_text -> 422 domain error
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/quizzes/questions', [
                'lesson_id' => $lesson->id,
                'content' => 'Câu có đáp án trùng',
                'options' => [
                    ['option_text' => 'Nước lỏng', 'is_correct' => true],
                    ['option_text' => 'nước lỏng', 'is_correct' => false],
                ],
            ])
            ->assertStatus(422)
            ->assertJson(['message' => QuizMessages::DUPLICATE_OPTION_TEXT]);

        // Nonexistent lesson -> 404
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/quizzes/questions', [
                'lesson_id' => 99999,
                'content' => 'Câu cho bài không tồn tại',
                'options' => [
                    ['option_text' => 'A', 'is_correct' => true],
                    ['option_text' => 'B', 'is_correct' => false],
                ],
            ])
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);

        // Nonexistent question -> 404
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/questions/99999')
            ->assertStatus(404)
            ->assertJson(['message' => QuizMessages::QUESTION_NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->deleteJson('/api/v1/quizzes/questions/99999')
            ->assertStatus(404)
            ->assertJson(['message' => QuizMessages::QUESTION_NOT_FOUND]);

        // Per-lesson admin question bank for nonexistent lesson -> 404
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/lessons/99999/questions')
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);
    }

    /**
     * @return array{0: Lesson, 1: Lesson}
     */
    private function seedLessons(): array
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);

        $publishedLesson = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài 1: Các thể của chất',
            'slug' => 'bai-1-cac-the-cua-chat',
            'is_published' => true,
            'order_index' => 1,
        ]);

        $draftLesson = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài 2: Nháp',
            'slug' => 'bai-2-nhap',
            'is_published' => false,
            'order_index' => 2,
        ]);

        return [$publishedLesson, $draftLesson];
    }

    private function adminToken(): string
    {
        return JwtHelper::generateAccessToken(['sub' => 1, 'role' => Roles::ADMIN]);
    }

    private function studentToken(): string
    {
        return JwtHelper::generateAccessToken(['sub' => 2, 'role' => Roles::STUDENT]);
    }
}
