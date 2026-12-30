<?php

namespace Tests\Feature\Quiz;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\GradeMessages;
use App\Constants\LessonMessages;
use App\Constants\QuizMessages;
use App\Constants\Roles;
use App\Constants\TopicMessages;
use App\Constants\UserMessages;
use App\Constants\UserStatuses;
use App\Modules\Grade\Grade;
use App\Modules\Lesson\Lesson;
use App\Modules\LessonProgress\LessonProgress;
use App\Modules\Quiz\Question;
use App\Modules\Quiz\QuestionOption;
use App\Modules\Quiz\QuizAttempt;
use App\Modules\Topic\Topic;
use App\Modules\User\User;
use App\Utils\JwtHelper;
use App\Utils\PasswordHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class QuizAttemptTest extends TestCase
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

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_submit_and_attempt_endpoints_require_authentication_and_roles(): void
    {
        $this->postJson('/api/v1/quizzes/lessons/1/submit', ['answers' => []])
            ->assertStatus(401)
            ->assertJson(['message' => AuthMessages::UNAUTHORIZED]);

        $this->getJson('/api/v1/quizzes/attempts/me')->assertStatus(401);
        $this->getJson('/api/v1/quizzes/attempts/me/1')->assertStatus(401);
        $this->getJson('/api/v1/quizzes/users/1/attempts')->assertStatus(401);
        $this->getJson('/api/v1/quizzes/users/1/attempts/1')->assertStatus(401);

        $student = $this->createUser('student_auth', 'student_auth@example.com', Roles::STUDENT);
        $studentToken = $this->tokenFor($student);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->getJson("/api/v1/quizzes/users/{$student->id}/attempts")
            ->assertStatus(403)
            ->assertJson(['message' => CommonMessages::FORBIDDEN_DEFAULT]);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->getJson("/api/v1/quizzes/users/{$student->id}/attempts/1")
            ->assertStatus(403)
            ->assertJson(['message' => CommonMessages::FORBIDDEN_DEFAULT]);
    }

    public function test_student_submit_lifecycle_scoring_threshold_and_monotonic_lesson_progress(): void
    {
        $student = $this->createUser('student_01', 'student1@example.com', Roles::STUDENT);
        $token = $this->tokenFor($student);

        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $lesson = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài 1: Các thể của chất',
            'slug' => 'bai-1-cac-the-cua-chat',
            'is_published' => true,
            'order_index' => 1,
        ]);

        [$q1, $q1Correct, $q1Wrong] = $this->createQuestionWithOptions($lesson, 'Câu 1', 'Giải thích 1', 1);
        [$q2, $q2Correct, $q2Wrong] = $this->createQuestionWithOptions($lesson, 'Câu 2', 'Giải thích 2', 2);
        [$q3, $q3Correct, $q3Wrong] = $this->createQuestionWithOptions($lesson, 'Câu 3', null, 3);

        // Student already completed theory and simulation (67%)
        LessonProgress::create([
            'user_id' => $student->id,
            'lesson_id' => $lesson->id,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => false,
            'completed_at' => null,
        ]);

        // Attempt 1: empty answers list -> allowed, score 0, passed=false, progress untouched
        $emptyRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson->id}/submit", [
                'answers' => [],
            ])
            ->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => QuizMessages::SUBMIT_SUCCESS,
                'data' => [
                    'user_id' => $student->id,
                    'lesson_id' => $lesson->id,
                    'score' => 0,
                    'correct_count' => 0,
                    'total_questions' => 3,
                    'pass_score' => 5,
                    'passed' => false,
                    'lesson_progress' => null,
                ],
            ]);

        $this->assertCount(3, $emptyRes->json('data.answers_detail'));
        $this->assertFalse(LessonProgress::first()->quiz_completed);

        // Attempt 2: 1/3 correct -> score 3.33, passed=false, progress still false
        $failRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson->id}/submit", [
                'answers' => [
                    ['question_id' => $q1->id, 'selected_option_id' => $q1Correct->id],
                    ['question_id' => $q2->id, 'selected_option_id' => $q2Wrong->id],
                    ['question_id' => $q3->id, 'selected_option_id' => null],
                ],
            ])
            ->assertStatus(201)
            ->assertJson([
                'data' => [
                    'score' => 3.33,
                    'correct_count' => 1,
                    'total_questions' => 3,
                    'passed' => false,
                    'lesson_progress' => null,
                ],
            ]);

        $this->assertTrue($failRes->json('data.answers_detail.0.is_correct'));
        $this->assertFalse($failRes->json('data.answers_detail.1.is_correct'));
        $this->assertFalse($failRes->json('data.answers_detail.2.is_correct'));
        $this->assertNull($failRes->json('data.answers_detail.2.selected_option_id'));
        $this->assertFalse(LessonProgress::first()->quiz_completed);

        // Attempt 3: 2/3 correct (leaving q3 omitted) -> score 6.67 >= 5.0, passed=true, completes lesson!
        $completedAt = Carbon::parse('2026-12-28 05:00:00', 'UTC');
        Carbon::setTestNow($completedAt);

        $passRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson->id}/submit", [
                'answers' => [
                    ['question_id' => $q1->id, 'selected_option_id' => $q1Correct->id],
                    ['question_id' => $q2->id, 'selected_option_id' => $q2Correct->id],
                ],
            ])
            ->assertStatus(201)
            ->assertJson([
                'data' => [
                    'score' => 6.67,
                    'correct_count' => 2,
                    'total_questions' => 3,
                    'passed' => true,
                    'lesson_progress' => [
                        'theory_read' => true,
                        'simulation_completed' => true,
                        'quiz_completed' => true,
                        'is_completed' => true,
                        'progress_percent' => 100,
                        'completed_at' => $completedAt->toJSON(),
                    ],
                ],
            ]);

        $this->assertCount(3, $passRes->json('data.answers_detail'));
        $this->assertSame($q3Correct->id, $passRes->json('data.answers_detail.2.correct_option_id'));

        // Attempt 4: retry and fail later -> quiz_completed & completed_at stay monotonically preserved
        Carbon::setTestNow(Carbon::parse('2026-12-28 06:00:00', 'UTC'));

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson->id}/submit", [
                'answers' => [
                    ['question_id' => $q1->id, 'selected_option_id' => $q1Wrong->id],
                ],
            ])
            ->assertStatus(201)
            ->assertJson([
                'data' => [
                    'score' => 0,
                    'passed' => false,
                    'lesson_progress' => null,
                ],
            ]);

        $progress = LessonProgress::first();
        $this->assertTrue($progress->quiz_completed);
        $this->assertSame($completedAt->toJSON(), $progress->completed_at->toJSON());
        $this->assertDatabaseCount('quiz_attempts', 4);
    }

    public function test_submit_rejects_cheating_and_invalid_payloads(): void
    {
        $student = $this->createUser('student_02', 'student2@example.com', Roles::STUDENT);
        $token = $this->tokenFor($student);

        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);

        $lesson1 = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài 1', 'slug' => 'bai-1', 'is_published' => true, 'order_index' => 1]);
        $lesson2 = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài 2', 'slug' => 'bai-2', 'is_published' => true, 'order_index' => 2]);
        $emptyLesson = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài trống', 'slug' => 'bai-trong', 'is_published' => true, 'order_index' => 3]);
        $draftLesson = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài nháp', 'slug' => 'bai-nhap', 'is_published' => false, 'order_index' => 4]);

        [$q1, $q1Correct, $q1Wrong] = $this->createQuestionWithOptions($lesson1, 'L1 Q1', null, 1);
        [$q2, $q2Correct] = $this->createQuestionWithOptions($lesson2, 'L2 Q1', null, 1);

        // Missing answers key -> 422
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson1->id}/submit", [])
            ->assertStatus(422)
            ->assertJson(['message' => CommonMessages::VALIDATION_ERROR])
            ->assertJsonStructure(['errors' => ['answers']]);

        // Missing selected_option_id key -> 422
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson1->id}/submit", [
                'answers' => [
                    ['question_id' => $q1->id],
                ],
            ])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['answers.0.selected_option_id']]);

        // Duplicate question_id -> 422
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson1->id}/submit", [
                'answers' => [
                    ['question_id' => $q1->id, 'selected_option_id' => $q1Correct->id],
                    ['question_id' => $q1->id, 'selected_option_id' => $q1Correct->id],
                ],
            ])
            ->assertStatus(422)
            ->assertJson(['message' => QuizMessages::DUPLICATE_ANSWER_QUESTION]);

        // Question from another lesson -> 422
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson1->id}/submit", [
                'answers' => [
                    ['question_id' => $q2->id, 'selected_option_id' => $q2Correct->id],
                ],
            ])
            ->assertStatus(422)
            ->assertJson(['message' => QuizMessages::QUESTION_NOT_IN_LESSON]);

        // Option from another question -> 422
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson1->id}/submit", [
                'answers' => [
                    ['question_id' => $q1->id, 'selected_option_id' => $q2Correct->id],
                ],
            ])
            ->assertStatus(422)
            ->assertJson(['message' => QuizMessages::OPTION_NOT_IN_QUESTION]);

        // Lesson with 0 questions -> 422
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/quizzes/lessons/{$emptyLesson->id}/submit", ['answers' => []])
            ->assertStatus(422)
            ->assertJson(['message' => QuizMessages::LESSON_HAS_NO_QUESTIONS]);

        // Unpublished lesson -> 404
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/quizzes/lessons/{$draftLesson->id}/submit", ['answers' => []])
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);

        // Tampered score/user_id fields are ignored, graded strictly server-side
        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson1->id}/submit", [
                'user_id' => 99999,
                'score' => 10.0,
                'correct_count' => 99,
                'answers' => [
                    ['question_id' => $q1->id, 'selected_option_id' => $q1Wrong->id],
                ],
            ])
            ->assertStatus(201)
            ->assertJson([
                'data' => [
                    'user_id' => $student->id,
                    'score' => 0,
                    'correct_count' => 0,
                    'total_questions' => 1,
                    'passed' => false,
                ],
            ]);

        // Ghost user token -> 404
        $ghostToken = JwtHelper::generateAccessToken(['sub' => 99999, 'role' => Roles::STUDENT]);
        $this->withHeader('Authorization', "Bearer {$ghostToken}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson1->id}/submit", ['answers' => []])
            ->assertStatus(404)
            ->assertJson(['message' => UserMessages::NOT_FOUND]);
    }

    public function test_attempt_snapshot_remains_immutable_after_admin_edits_or_deletes_questions(): void
    {
        $admin = $this->createUser('admin_snap', 'admin_snap@example.com', Roles::ADMIN);
        $student = $this->createUser('student_snap', 'student_snap@example.com', Roles::STUDENT);

        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $lesson = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài 1', 'slug' => 'bai-1', 'is_published' => true, 'order_index' => 1]);

        [$q1, $q1Correct] = $this->createQuestionWithOptions($lesson, 'Nội dung gốc Q1', 'Giải thích gốc Q1', 1);
        [$q2, $q2Correct] = $this->createQuestionWithOptions($lesson, 'Nội dung gốc Q2', 'Giải thích gốc Q2', 2);

        $submitRes = $this->withHeader('Authorization', "Bearer {$this->tokenFor($student)}")
            ->postJson("/api/v1/quizzes/lessons/{$lesson->id}/submit", [
                'answers' => [
                    ['question_id' => $q1->id, 'selected_option_id' => $q1Correct->id],
                    ['question_id' => $q2->id, 'selected_option_id' => $q2Correct->id],
                ],
            ])
            ->assertStatus(201);

        $attemptId = $submitRes->json('data.id');

        // Admin edits Q1 and replaces its options, and deletes Q2 completely
        $this->withHeader('Authorization', "Bearer {$this->tokenFor($admin)}")
            ->patchJson("/api/v1/quizzes/questions/{$q1->id}", [
                'content' => 'Nội dung đã đổi hoàn toàn',
                'explanation' => 'Giải thích mới',
                'options' => [
                    ['option_text' => 'Lựa chọn mới A', 'is_correct' => true],
                    ['option_text' => 'Lựa chọn mới B', 'is_correct' => false],
                ],
            ])
            ->assertOk();

        $this->withHeader('Authorization', "Bearer {$this->tokenFor($admin)}")
            ->deleteJson("/api/v1/quizzes/questions/{$q2->id}")
            ->assertOk();

        // Student's historical attempt detail still reflects exact original snapshot
        $detailRes = $this->withHeader('Authorization', "Bearer {$this->tokenFor($student)}")
            ->getJson("/api/v1/quizzes/attempts/me/{$attemptId}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => QuizMessages::GET_ATTEMPT_DETAIL_SUCCESS,
                'data' => [
                    'id' => $attemptId,
                    'score' => 10,
                    'passed' => true,
                ],
            ]);

        $this->assertSame('Nội dung gốc Q1', $detailRes->json('data.answers_detail.0.question_content'));
        $this->assertSame('Đáp án đúng', $detailRes->json('data.answers_detail.0.selected_option_text'));
        $this->assertSame('Giải thích gốc Q1', $detailRes->json('data.answers_detail.0.explanation'));
        $this->assertSame('Nội dung gốc Q2', $detailRes->json('data.answers_detail.1.question_content'));
        $this->assertSame('Giải thích gốc Q2', $detailRes->json('data.answers_detail.1.explanation'));
    }

    public function test_my_attempts_pagination_filters_meta_stats_and_privacy_isolation(): void
    {
        $student = $this->createUser('student_03', 'student3@example.com', Roles::STUDENT);
        $otherStudent = $this->createUser('student_04', 'student4@example.com', Roles::STUDENT);
        $token = $this->tokenFor($student);

        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade7 = Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        $g6Topic1 = Topic::create(['grade_id' => $grade6->id, 'name' => 'G6 T1', 'slug' => 'g6-t1', 'order_index' => 1]);
        $g7Topic1 = Topic::create(['grade_id' => $grade7->id, 'name' => 'G7 T1', 'slug' => 'g7-t1', 'order_index' => 1]);

        $lessonG6 = Lesson::create(['topic_id' => $g6Topic1->id, 'title' => 'Bài G6', 'slug' => 'bai-g6', 'thumbnail' => '/img/g6.png', 'is_published' => true, 'order_index' => 1]);
        $lessonG7 = Lesson::create(['topic_id' => $g7Topic1->id, 'title' => 'Bài G7', 'slug' => 'bai-g7', 'is_published' => true, 'order_index' => 1]);
        $draftLesson = Lesson::create(['topic_id' => $g6Topic1->id, 'title' => 'Bài ẩn', 'slug' => 'bai-an', 'is_published' => false, 'order_index' => 2]);

        Carbon::setTestNow(Carbon::parse('2026-12-28 01:00:00', 'UTC'));
        $attempt1 = QuizAttempt::create([
            'user_id' => $student->id,
            'lesson_id' => $lessonG6->id,
            'score' => 4.0,
            'correct_count' => 2,
            'total_questions' => 5,
            'answers_detail' => [['question_id' => 1]],
        ]);

        Carbon::setTestNow(Carbon::parse('2026-12-28 02:00:00', 'UTC'));
        $attempt2 = QuizAttempt::create([
            'user_id' => $student->id,
            'lesson_id' => $lessonG6->id,
            'score' => 9.0,
            'correct_count' => 9,
            'total_questions' => 10,
            'answers_detail' => [['question_id' => 1]],
        ]);

        Carbon::setTestNow(Carbon::parse('2026-12-28 03:00:00', 'UTC'));
        $attempt3 = QuizAttempt::create([
            'user_id' => $student->id,
            'lesson_id' => $lessonG7->id,
            'score' => 7.5,
            'correct_count' => 3,
            'total_questions' => 4,
            'answers_detail' => [['question_id' => 2]],
        ]);

        // Unpublished lesson attempt (hidden from student /me)
        Carbon::setTestNow(Carbon::parse('2026-12-28 04:00:00', 'UTC'));
        $draftAttempt = QuizAttempt::create([
            'user_id' => $student->id,
            'lesson_id' => $draftLesson->id,
            'score' => 10.0,
            'correct_count' => 5,
            'total_questions' => 5,
            'answers_detail' => [['question_id' => 3]],
        ]);

        // Another student's attempt (never leaks)
        $otherAttempt = QuizAttempt::create([
            'user_id' => $otherStudent->id,
            'lesson_id' => $lessonG6->id,
            'score' => 10.0,
            'correct_count' => 5,
            'total_questions' => 5,
            'answers_detail' => [['question_id' => 1]],
        ]);

        // Page 1, per_page 2 -> newest first [attempt3, attempt2], meta stats reflect all 3 published attempts
        $page1 = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/quizzes/attempts/me?page=1&per_page=2')
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => QuizMessages::GET_ATTEMPTS_SUCCESS,
                'meta' => [
                    'total_attempts' => 3,
                    'best_score' => 9,
                    'pagination' => [
                        'current_page' => 1,
                        'per_page' => 2,
                        'total' => 3,
                        'last_page' => 2,
                    ],
                ],
            ]);

        $this->assertSame([$attempt3->id, $attempt2->id], array_column($page1->json('data'), 'id'));
        $this->assertArrayNotHasKey('answers_detail', $page1->json('data.0'));
        $this->assertSame('/img/g6.png', $page1->json('data.1.lesson.thumbnail'));

        // Page 2, per_page 2 -> [attempt1]
        $page2 = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/quizzes/attempts/me?page=2&per_page=2')
            ->assertOk();

        $this->assertSame([$attempt1->id], array_column($page2->json('data'), 'id'));

        // Filter by grade_id, topic_id, lesson_id
        $byGrade7 = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/v1/quizzes/attempts/me?grade_id={$grade7->id}")
            ->assertOk();
        $this->assertSame([$attempt3->id], array_column($byGrade7->json('data'), 'id'));
        $this->assertSame(7.5, $byGrade7->json('meta.best_score'));

        $byTopic = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/v1/quizzes/attempts/me?topic_id={$g6Topic1->id}")
            ->assertOk();
        $this->assertSame([$attempt2->id, $attempt1->id], array_column($byTopic->json('data'), 'id'));

        $byLesson = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/v1/quizzes/attempts/me?lesson_id={$lessonG6->id}")
            ->assertOk();
        $this->assertSame([$attempt2->id, $attempt1->id], array_column($byLesson->json('data'), 'id'));

        // Privacy & unpublished isolation on detail and filter
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/v1/quizzes/attempts/me/{$otherAttempt->id}")
            ->assertStatus(404)
            ->assertJson(['message' => QuizMessages::ATTEMPT_NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/v1/quizzes/attempts/me/{$draftAttempt->id}")
            ->assertStatus(404)
            ->assertJson(['message' => QuizMessages::ATTEMPT_NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/v1/quizzes/attempts/me?lesson_id={$draftLesson->id}")
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);

        // Nonexistent filter IDs -> 404
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/quizzes/attempts/me?grade_id=99999')
            ->assertStatus(404)
            ->assertJson(['message' => GradeMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/quizzes/attempts/me?topic_id=99999')
            ->assertStatus(404)
            ->assertJson(['message' => TopicMessages::NOT_FOUND]);

        // Invalid query params -> 422
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/quizzes/attempts/me?page=0&per_page=101&lesson_id=abc')
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['page', 'per_page', 'lesson_id']]);
    }

    public function test_admin_can_view_user_attempts_including_unpublished_and_delete_endpoint_not_exposed(): void
    {
        $admin = $this->createUser('admin_01', 'admin1@example.com', Roles::ADMIN);
        $student = $this->createUser('student_05', 'student5@example.com', Roles::STUDENT);
        $otherStudent = $this->createUser('student_06', 'student6@example.com', Roles::STUDENT);

        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $publishedLesson = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài công khai', 'slug' => 'bai-cong-khai', 'is_published' => true, 'order_index' => 1]);
        $draftLesson = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài ẩn', 'slug' => 'bai-an', 'is_published' => false, 'order_index' => 2]);

        Carbon::setTestNow(Carbon::parse('2026-12-28 01:00:00', 'UTC'));
        $pubAttempt = QuizAttempt::create([
            'user_id' => $student->id,
            'lesson_id' => $publishedLesson->id,
            'score' => 6.0,
            'correct_count' => 3,
            'total_questions' => 5,
            'answers_detail' => [['question_id' => 1]],
        ]);

        Carbon::setTestNow(Carbon::parse('2026-12-28 02:00:00', 'UTC'));
        $draftAttempt = QuizAttempt::create([
            'user_id' => $student->id,
            'lesson_id' => $draftLesson->id,
            'score' => 10.0,
            'correct_count' => 5,
            'total_questions' => 5,
            'answers_detail' => [['question_id' => 2, 'question_content' => 'Câu nháp']],
        ]);

        $adminToken = $this->tokenFor($admin);

        // Admin sees both published and unpublished attempts + best_score includes unpublished
        $listRes = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/users/{$student->id}/attempts")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => QuizMessages::GET_ATTEMPTS_SUCCESS,
                'meta' => [
                    'total_attempts' => 2,
                    'best_score' => 10,
                    'pagination' => [
                        'current_page' => 1,
                        'per_page' => 20,
                        'total' => 2,
                        'last_page' => 1,
                    ],
                ],
            ]);

        $this->assertSame([$draftAttempt->id, $pubAttempt->id], array_column($listRes->json('data'), 'id'));

        // Admin can filter by unpublished lesson_id
        $filtered = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/users/{$student->id}/attempts?lesson_id={$draftLesson->id}")
            ->assertOk();
        $this->assertSame([$draftAttempt->id], array_column($filtered->json('data'), 'id'));

        // Admin can view unpublished attempt detail
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/users/{$student->id}/attempts/{$draftAttempt->id}")
            ->assertOk()
            ->assertJson([
                'data' => [
                    'id' => $draftAttempt->id,
                    'answers_detail' => [['question_id' => 2, 'question_content' => 'Câu nháp']],
                ],
            ]);

        // Mismatched userId/attemptId -> 404
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/users/{$otherStudent->id}/attempts/{$draftAttempt->id}")
            ->assertStatus(404)
            ->assertJson(['message' => QuizMessages::ATTEMPT_NOT_FOUND]);

        // Nonexistent user -> 404
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/users/99999/attempts')
            ->assertStatus(404)
            ->assertJson(['message' => UserMessages::NOT_FOUND]);

        // Delete attempt endpoints are not exposed
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->deleteJson("/api/v1/quizzes/attempts/me/{$pubAttempt->id}")
            ->assertStatus(405);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->deleteJson("/api/v1/quizzes/users/{$student->id}/attempts/{$pubAttempt->id}")
            ->assertStatus(405);
    }

    public function test_admin_all_attempts_and_direct_detail_require_admin_and_support_filters_and_pagination(): void
    {
        $this->getJson('/api/v1/quizzes/attempts')
            ->assertStatus(401)
            ->assertJson(['message' => AuthMessages::UNAUTHORIZED]);

        $this->getJson('/api/v1/quizzes/attempts/1')
            ->assertStatus(401)
            ->assertJson(['message' => AuthMessages::UNAUTHORIZED]);

        $admin = $this->createUser('admin_all_att', 'admin_all@example.com', Roles::ADMIN);
        $studentA = $this->createUser('student_a', 'student_a@example.com', Roles::STUDENT);
        $studentB = $this->createUser('student_b', 'student_b@example.com', Roles::STUDENT);

        $studentToken = $this->tokenFor($studentA);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->getJson('/api/v1/quizzes/attempts')
            ->assertStatus(403)
            ->assertJson(['message' => CommonMessages::FORBIDDEN_DEFAULT]);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->getJson('/api/v1/quizzes/attempts/1')
            ->assertStatus(403)
            ->assertJson(['message' => CommonMessages::FORBIDDEN_DEFAULT]);

        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade7 = Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        $g6Topic = Topic::create(['grade_id' => $grade6->id, 'name' => 'G6 Topic', 'slug' => 'g6-topic', 'order_index' => 1]);
        $g7Topic = Topic::create(['grade_id' => $grade7->id, 'name' => 'G7 Topic', 'slug' => 'g7-topic', 'order_index' => 1]);

        $g6Published = Lesson::create(['topic_id' => $g6Topic->id, 'title' => 'Bài G6 Pub', 'slug' => 'bai-g6-pub', 'is_published' => true, 'order_index' => 1]);
        $g6Draft = Lesson::create(['topic_id' => $g6Topic->id, 'title' => 'Bài G6 Draft', 'slug' => 'bai-g6-draft', 'is_published' => false, 'order_index' => 2]);
        $g7Published = Lesson::create(['topic_id' => $g7Topic->id, 'title' => 'Bài G7 Pub', 'slug' => 'bai-g7-pub', 'is_published' => true, 'order_index' => 1]);

        Carbon::setTestNow(Carbon::parse('2026-12-28 01:00:00', 'UTC'));
        $att1 = QuizAttempt::create([
            'user_id' => $studentA->id,
            'lesson_id' => $g6Published->id,
            'score' => 4.99,
            'correct_count' => 2,
            'total_questions' => 5,
            'answers_detail' => [['question_id' => 1]],
        ]);

        Carbon::setTestNow(Carbon::parse('2026-12-28 02:00:00', 'UTC'));
        $att2 = QuizAttempt::create([
            'user_id' => $studentB->id,
            'lesson_id' => $g6Draft->id,
            'score' => 5.0,
            'correct_count' => 5,
            'total_questions' => 10,
            'answers_detail' => [['question_id' => 2, 'question_content' => 'Câu nháp B']],
        ]);

        Carbon::setTestNow(Carbon::parse('2026-12-28 03:00:00', 'UTC'));
        $att3 = QuizAttempt::create([
            'user_id' => $studentA->id,
            'lesson_id' => $g7Published->id,
            'score' => 9.0,
            'correct_count' => 9,
            'total_questions' => 10,
            'answers_detail' => [['question_id' => 3]],
        ]);

        $adminToken = $this->tokenFor($admin);

        // Page 1, per_page 2 -> newest first [att3, att2], includes user & lesson, omits answers_detail
        $page1 = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/attempts?page=1&per_page=2')
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => QuizMessages::GET_ATTEMPTS_SUCCESS,
                'meta' => [
                    'pagination' => [
                        'current_page' => 1,
                        'per_page' => 2,
                        'total' => 3,
                        'last_page' => 2,
                    ],
                ],
            ]);

        $this->assertSame([$att3->id, $att2->id], array_column($page1->json('data'), 'id'));
        $this->assertArrayNotHasKey('answers_detail', $page1->json('data.0'));
        $this->assertSame([
            'id' => $studentA->id,
            'username' => 'student_a',
            'fullname' => 'Test User',
            'email' => 'student_a@example.com',
        ], $page1->json('data.0.user'));
        $this->assertArrayNotHasKey('password', $page1->json('data.0.user'));
        $this->assertSame('Bài G7 Pub', $page1->json('data.0.lesson.title'));

        // Page 2 -> [att1]
        $page2 = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/attempts?page=2&per_page=2')
            ->assertOk();
        $this->assertSame([$att1->id], array_column($page2->json('data'), 'id'));

        // Filter by user_id
        $byUserB = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/attempts?user_id={$studentB->id}")
            ->assertOk();
        $this->assertSame([$att2->id], array_column($byUserB->json('data'), 'id'));

        // Filter by grade_id, topic_id, draft lesson_id
        $byGrade6 = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/attempts?grade_id={$grade6->id}")
            ->assertOk();
        $this->assertSame([$att2->id, $att1->id], array_column($byGrade6->json('data'), 'id'));

        $byTopic7 = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/attempts?topic_id={$g7Topic->id}")
            ->assertOk();
        $this->assertSame([$att3->id], array_column($byTopic7->json('data'), 'id'));

        $byDraftLesson = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/attempts?lesson_id={$g6Draft->id}")
            ->assertOk();
        $this->assertSame([$att2->id], array_column($byDraftLesson->json('data'), 'id'));

        // Filter by passed boundary (5.0 passes, 4.99 fails)
        $passedOnly = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/attempts?passed=true')
            ->assertOk();
        $this->assertSame([$att3->id, $att2->id], array_column($passedOnly->json('data'), 'id'));

        $failedOnly = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/attempts?passed=0')
            ->assertOk();
        $this->assertSame([$att1->id], array_column($failedOnly->json('data'), 'id'));

        // Direct detail by attemptId (including unpublished lesson attempt)
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/quizzes/attempts/{$att2->id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => QuizMessages::GET_ATTEMPT_DETAIL_SUCCESS,
                'data' => [
                    'id' => $att2->id,
                    'score' => 5,
                    'passed' => true,
                    'answers_detail' => [['question_id' => 2, 'question_content' => 'Câu nháp B']],
                    'user' => [
                        'id' => $studentB->id,
                        'username' => 'student_b',
                        'fullname' => 'Test User',
                        'email' => 'student_b@example.com',
                    ],
                    'lesson' => [
                        'id' => $g6Draft->id,
                        'title' => 'Bài G6 Draft',
                    ],
                ],
            ]);

        // 404 cases
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/attempts/99999')
            ->assertStatus(404)
            ->assertJson(['message' => QuizMessages::ATTEMPT_NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/attempts?user_id=99999')
            ->assertStatus(404)
            ->assertJson(['message' => UserMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/attempts?grade_id=99999')
            ->assertStatus(404)
            ->assertJson(['message' => GradeMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/attempts?topic_id=99999')
            ->assertStatus(404)
            ->assertJson(['message' => TopicMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/attempts?lesson_id=99999')
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);

        // 422 validation errors
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/quizzes/attempts?user_id=0&passed=maybe&page=0&per_page=101')
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['user_id', 'passed', 'page', 'per_page']]);

        // Delete endpoint is not exposed
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->deleteJson("/api/v1/quizzes/attempts/{$att1->id}")
            ->assertStatus(405);
    }

    /**
     * @return array{0: Question, 1: QuestionOption, 2: QuestionOption}
     */
    private function createQuestionWithOptions(Lesson $lesson, string $content, ?string $explanation, int $orderIndex): array
    {
        $question = Question::create([
            'lesson_id' => $lesson->id,
            'content' => $content,
            'explanation' => $explanation,
            'order_index' => $orderIndex,
        ]);

        $correct = QuestionOption::create([
            'question_id' => $question->id,
            'option_text' => 'Đáp án đúng',
            'is_correct' => true,
        ]);

        $wrong = QuestionOption::create([
            'question_id' => $question->id,
            'option_text' => 'Đáp án sai',
            'is_correct' => false,
        ]);

        return [$question, $correct, $wrong];
    }

    private function createUser(string $username, string $email, string $role): User
    {
        return User::create([
            'username' => $username,
            'email' => $email,
            'password' => PasswordHelper::hashPassword('secret123'),
            'fullname' => 'Test User',
            'role' => $role,
            'status' => UserStatuses::ACTIVE,
        ]);
    }

    private function tokenFor(User $user): string
    {
        return JwtHelper::generateAccessToken([
            'sub' => $user->id,
            'role' => $user->role,
        ]);
    }
}
