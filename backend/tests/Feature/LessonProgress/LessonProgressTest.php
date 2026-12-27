<?php

namespace Tests\Feature\LessonProgress;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\GradeMessages;
use App\Constants\LessonMessages;
use App\Constants\LessonProgressMessages;
use App\Constants\Roles;
use App\Constants\TopicMessages;
use App\Constants\UserMessages;
use App\Constants\UserStatuses;
use App\Modules\Grade\Grade;
use App\Modules\Lesson\Lesson;
use App\Modules\LessonProgress\LessonProgress;
use App\Modules\LessonProgress\LessonProgressService;
use App\Modules\Topic\Topic;
use App\Modules\User\User;
use App\Utils\JwtHelper;
use App\Utils\PasswordHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class LessonProgressTest extends TestCase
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

    public function test_all_endpoints_require_authentication(): void
    {
        $this->getJson('/api/v1/lesson-progress/me')
            ->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::UNAUTHORIZED,
            ]);

        $this->getJson('/api/v1/lesson-progress/me/lessons/1')
            ->assertStatus(401);

        $this->patchJson('/api/v1/lesson-progress/me/lessons/1', ['theory_read' => true])
            ->assertStatus(401);

        $this->getJson('/api/v1/lesson-progress/users/1')
            ->assertStatus(401);

        $this->withHeader('Authorization', 'Bearer invalid-token')
            ->getJson('/api/v1/lesson-progress/me')
            ->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::INVALID_ACCESS_TOKEN,
            ]);
    }

    public function test_student_full_lesson_progress_lifecycle_is_monotonic_and_preserves_completed_at(): void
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

        // Unstarted lesson returns default payload without creating a DB row
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/v1/lesson-progress/me/lessons/{$lesson->id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => LessonProgressMessages::GET_DETAIL_SUCCESS,
                'data' => [
                    'id' => null,
                    'user_id' => $student->id,
                    'lesson_id' => $lesson->id,
                    'theory_read' => false,
                    'simulation_completed' => false,
                    'quiz_completed' => false,
                    'is_completed' => false,
                    'progress_percent' => 0,
                    'completed_at' => null,
                ],
            ]);
        $this->assertDatabaseCount('lesson_progress', 0);

        // Sending false on an unstarted lesson does not insert an empty row
        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/lesson-progress/me/lessons/{$lesson->id}", [
                'theory_read' => false,
            ])
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => LessonProgressMessages::UPDATE_SUCCESS,
                'data' => [
                    'id' => null,
                    'theory_read' => false,
                    'simulation_completed' => false,
                    'quiz_completed' => false,
                    'is_completed' => false,
                    'progress_percent' => 0,
                ],
            ]);
        $this->assertDatabaseCount('lesson_progress', 0);

        // Step 1: mark theory_read = true
        $step1 = $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/lesson-progress/me/lessons/{$lesson->id}", [
                'theory_read' => true,
                'simulation_completed' => false,
            ])
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => LessonProgressMessages::UPDATE_SUCCESS,
                'data' => [
                    'user_id' => $student->id,
                    'lesson_id' => $lesson->id,
                    'theory_read' => true,
                    'simulation_completed' => false,
                    'quiz_completed' => false,
                    'is_completed' => false,
                    'progress_percent' => 33,
                    'completed_at' => null,
                ],
            ]);
        $progressId = $step1->json('data.id');
        $this->assertNotNull($progressId);

        // Step 2: mark simulation_completed = true while sending theory_read = false (monotonic keeps theory_read = true)
        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/lesson-progress/me/lessons/{$lesson->id}", [
                'theory_read' => false,
                'simulation_completed' => true,
            ])
            ->assertOk()
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => $progressId,
                    'theory_read' => true,
                    'simulation_completed' => true,
                    'quiz_completed' => false,
                    'is_completed' => false,
                    'progress_percent' => 67,
                    'completed_at' => null,
                ],
            ]);

        // Step 3: internal markQuizCompleted sets completed_at and reaches 100%
        $completedTime = Carbon::parse('2026-12-27 10:00:00', 'UTC');
        Carbon::setTestNow($completedTime);

        $service = $this->app->make(LessonProgressService::class);
        $completedResult = $service->markQuizCompleted($student->id, $lesson->id);

        $this->assertTrue($completedResult['quiz_completed']);
        $this->assertTrue($completedResult['is_completed']);
        $this->assertSame(100, $completedResult['progress_percent']);
        $this->assertSame($completedTime->toJSON(), $completedResult['completed_at']);

        // Subsequent PATCH later must preserve completed_at and all flags
        Carbon::setTestNow(Carbon::parse('2026-12-28 15:30:00', 'UTC'));

        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/lesson-progress/me/lessons/{$lesson->id}", [
                'theory_read' => true,
            ])
            ->assertOk()
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => $progressId,
                    'theory_read' => true,
                    'simulation_completed' => true,
                    'quiz_completed' => true,
                    'is_completed' => true,
                    'progress_percent' => 100,
                    'completed_at' => $completedTime->toJSON(),
                ],
            ]);
    }

    public function test_patch_strips_disallowed_fields_and_validates_payload(): void
    {
        $student = $this->createUser('student_02', 'student2@example.com', Roles::STUDENT);
        $token = $this->tokenFor($student);

        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $lesson = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài 1',
            'slug' => 'bai-1',
            'is_published' => true,
            'order_index' => 1,
        ]);

        // Empty body -> 422
        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/lesson-progress/me/lessons/{$lesson->id}", [])
            ->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => LessonProgressMessages::AT_LEAST_ONE_FIELD_REQUIRED,
            ]);

        // Only quiz_completed sent -> stripped by ValidateRequest -> 422
        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/lesson-progress/me/lessons/{$lesson->id}", [
                'quiz_completed' => true,
            ])
            ->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => LessonProgressMessages::AT_LEAST_ONE_FIELD_REQUIRED,
            ]);

        // Invalid types -> 422 validation error
        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/lesson-progress/me/lessons/{$lesson->id}", [
                'theory_read' => null,
                'simulation_completed' => 'yes',
            ])
            ->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::VALIDATION_ERROR,
            ])
            ->assertJsonStructure(['errors' => ['theory_read', 'simulation_completed']]);

        // Valid theory_read mixed with disallowed fields -> only theory_read persisted
        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/lesson-progress/me/lessons/{$lesson->id}", [
                'user_id' => 9999,
                'theory_read' => true,
                'quiz_completed' => true,
                'completed_at' => '2026-12-01T00:00:00Z',
            ])
            ->assertOk()
            ->assertJson([
                'success' => true,
                'data' => [
                    'user_id' => $student->id,
                    'lesson_id' => $lesson->id,
                    'theory_read' => true,
                    'simulation_completed' => false,
                    'quiz_completed' => false,
                    'is_completed' => false,
                    'progress_percent' => 33,
                    'completed_at' => null,
                ],
            ]);
    }

    public function test_student_cannot_access_unpublished_or_nonexistent_lesson_or_deleted_user(): void
    {
        $student = $this->createUser('student_03', 'student3@example.com', Roles::STUDENT);
        $token = $this->tokenFor($student);

        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $draftLesson = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài nháp',
            'slug' => 'bai-nhap',
            'is_published' => false,
            'order_index' => 1,
        ]);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/v1/lesson-progress/me/lessons/{$draftLesson->id}")
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->patchJson("/api/v1/lesson-progress/me/lessons/{$draftLesson->id}", [
                'theory_read' => true,
            ])
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/lesson-progress/me/lessons/99999')
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);

        $ghostToken = JwtHelper::generateAccessToken(['sub' => 99999, 'role' => Roles::STUDENT]);

        $this->withHeader('Authorization', "Bearer {$ghostToken}")
            ->getJson('/api/v1/lesson-progress/me')
            ->assertStatus(404)
            ->assertJson(['message' => UserMessages::NOT_FOUND]);
    }

    public function test_get_my_progress_returns_ordered_published_records_and_supports_filters(): void
    {
        $student = $this->createUser('student_04', 'student4@example.com', Roles::STUDENT);
        $otherStudent = $this->createUser('student_05', 'student5@example.com', Roles::STUDENT);
        $token = $this->tokenFor($student);

        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade7 = Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        $g6Topic1 = Topic::create(['grade_id' => $grade6->id, 'name' => 'G6 Chủ đề 1', 'slug' => 'g6-chu-de-1', 'order_index' => 1]);
        $g6Topic2 = Topic::create(['grade_id' => $grade6->id, 'name' => 'G6 Chủ đề 2', 'slug' => 'g6-chu-de-2', 'order_index' => 2]);
        $g7Topic1 = Topic::create(['grade_id' => $grade7->id, 'name' => 'G7 Chủ đề 1', 'slug' => 'g7-chu-de-1', 'order_index' => 1]);

        $lessonG7 = Lesson::create(['topic_id' => $g7Topic1->id, 'title' => 'Bài G7-1', 'slug' => 'bai-g7-1', 'thumbnail' => '/img/g7.png', 'is_published' => true, 'order_index' => 1]);
        $lessonG6T2 = Lesson::create(['topic_id' => $g6Topic2->id, 'title' => 'Bài G6-T2', 'slug' => 'bai-g6-t2', 'is_published' => true, 'order_index' => 1]);
        $lessonG6T1 = Lesson::create(['topic_id' => $g6Topic1->id, 'title' => 'Bài G6-T1', 'slug' => 'bai-g6-t1', 'is_published' => true, 'order_index' => 1]);
        $draftLesson = Lesson::create(['topic_id' => $g6Topic1->id, 'title' => 'Bài ẩn', 'slug' => 'bai-an', 'is_published' => false, 'order_index' => 2]);

        LessonProgress::create([
            'user_id' => $student->id,
            'lesson_id' => $lessonG7->id,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => now(),
        ]);

        LessonProgress::create([
            'user_id' => $student->id,
            'lesson_id' => $lessonG6T2->id,
            'theory_read' => true,
            'simulation_completed' => false,
            'quiz_completed' => false,
            'completed_at' => null,
        ]);

        LessonProgress::create([
            'user_id' => $student->id,
            'lesson_id' => $lessonG6T1->id,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => now(),
        ]);

        // Unpublished lesson progress must be hidden from student /me
        LessonProgress::create([
            'user_id' => $student->id,
            'lesson_id' => $draftLesson->id,
            'theory_read' => true,
        ]);

        // Another student's progress must never leak
        LessonProgress::create([
            'user_id' => $otherStudent->id,
            'lesson_id' => $lessonG6T1->id,
            'theory_read' => true,
        ]);

        $allResponse = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/lesson-progress/me')
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => LessonProgressMessages::GET_LIST_SUCCESS,
            ]);

        $this->assertSame(
            [$lessonG6T1->id, $lessonG6T2->id, $lessonG7->id],
            array_column($allResponse->json('data'), 'lesson_id'),
        );
        $this->assertSame('/img/g7.png', $allResponse->json('data.2.lesson.thumbnail'));
        $this->assertSame(100, $allResponse->json('data.0.progress_percent'));
        $this->assertSame(33, $allResponse->json('data.1.progress_percent'));

        // Filter by grade_id
        $gradeFiltered = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/v1/lesson-progress/me?grade_id={$grade6->id}")
            ->assertOk();
        $this->assertSame(
            [$lessonG6T1->id, $lessonG6T2->id],
            array_column($gradeFiltered->json('data'), 'lesson_id'),
        );

        // Filter by topic_id
        $topicFiltered = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson("/api/v1/lesson-progress/me?topic_id={$g6Topic2->id}")
            ->assertOk();
        $this->assertSame([$lessonG6T2->id], array_column($topicFiltered->json('data'), 'lesson_id'));

        // Filter by completed=true and completed=false
        $completedOnly = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/lesson-progress/me?completed=true')
            ->assertOk();
        $this->assertSame([$lessonG6T1->id, $lessonG7->id], array_column($completedOnly->json('data'), 'lesson_id'));

        $inProgressOnly = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/lesson-progress/me?completed=0')
            ->assertOk();
        $this->assertSame([$lessonG6T2->id], array_column($inProgressOnly->json('data'), 'lesson_id'));

        // Invalid query params -> 422
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/lesson-progress/me?grade_id=abc&completed=maybe')
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['grade_id', 'completed']]);

        // Nonexistent grade_id / topic_id -> 404
        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/lesson-progress/me?grade_id=99999')
            ->assertStatus(404)
            ->assertJson(['message' => GradeMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/lesson-progress/me?topic_id=99999')
            ->assertStatus(404)
            ->assertJson(['message' => TopicMessages::NOT_FOUND]);
    }

    public function test_admin_can_view_user_progress_including_unpublished_while_student_is_forbidden(): void
    {
        $admin = $this->createUser('admin_01', 'admin1@example.com', Roles::ADMIN);
        $student = $this->createUser('student_06', 'student6@example.com', Roles::STUDENT);

        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $publishedLesson = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài công khai', 'slug' => 'bai-cong-khai', 'is_published' => true, 'order_index' => 1]);
        $unpublishedLesson = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài đã ẩn', 'slug' => 'bai-da-an', 'is_published' => false, 'order_index' => 2]);

        LessonProgress::create([
            'user_id' => $student->id,
            'lesson_id' => $publishedLesson->id,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => now(),
        ]);

        LessonProgress::create([
            'user_id' => $student->id,
            'lesson_id' => $unpublishedLesson->id,
            'theory_read' => true,
        ]);

        // Student cannot access admin endpoint
        $this->withHeader('Authorization', "Bearer {$this->tokenFor($student)}")
            ->getJson("/api/v1/lesson-progress/users/{$student->id}")
            ->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::FORBIDDEN_DEFAULT,
            ]);

        // Admin sees all progress including unpublished lessons
        $adminResponse = $this->withHeader('Authorization', "Bearer {$this->tokenFor($admin)}")
            ->getJson("/api/v1/lesson-progress/users/{$student->id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => LessonProgressMessages::GET_LIST_SUCCESS,
            ]);

        $this->assertSame(
            [$publishedLesson->id, $unpublishedLesson->id],
            array_column($adminResponse->json('data'), 'lesson_id'),
        );

        // Admin can filter by completed=false
        $filteredAdmin = $this->withHeader('Authorization', "Bearer {$this->tokenFor($admin)}")
            ->getJson("/api/v1/lesson-progress/users/{$student->id}?completed=false")
            ->assertOk();
        $this->assertSame([$unpublishedLesson->id], array_column($filteredAdmin->json('data'), 'lesson_id'));

        // Nonexistent user -> 404
        $this->withHeader('Authorization', "Bearer {$this->tokenFor($admin)}")
            ->getJson('/api/v1/lesson-progress/users/99999')
            ->assertStatus(404)
            ->assertJson(['message' => UserMessages::NOT_FOUND]);
    }

    public function test_delete_progress_endpoint_is_not_exposed(): void
    {
        $admin = $this->createUser('admin_02', 'admin2@example.com', Roles::ADMIN);

        $this->withHeader('Authorization', "Bearer {$this->tokenFor($admin)}")
            ->deleteJson('/api/v1/lesson-progress/users/1/lessons/1')
            ->assertStatus(404);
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
