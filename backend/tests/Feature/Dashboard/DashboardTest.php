<?php

namespace Tests\Feature\Dashboard;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\DashboardMessages;
use App\Constants\Roles;
use App\Constants\UserStatuses;
use App\Modules\Grade\Grade;
use App\Modules\Lesson\Lesson;
use App\Modules\LessonProgress\LessonProgress;
use App\Modules\Quiz\Question;
use App\Modules\Quiz\QuizAttempt;
use App\Modules\Topic\Topic;
use App\Modules\User\User;
use App\Utils\JwtHelper;
use App\Utils\PasswordHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class DashboardTest extends TestCase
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

    public function test_dashboard_requires_authentication_and_admin_role(): void
    {
        $this->getJson('/api/v1/dashboard')
            ->assertStatus(401)
            ->assertJson(['message' => AuthMessages::UNAUTHORIZED]);

        $student = $this->createUser('student_dash', 'studentdash@example.com', Roles::STUDENT);

        $this->withHeader('Authorization', "Bearer {$this->tokenFor($student)}")
            ->getJson('/api/v1/dashboard')
            ->assertStatus(403)
            ->assertJson(['message' => CommonMessages::FORBIDDEN_DEFAULT]);
    }

    public function test_dashboard_returns_zeroed_overview_and_continuous_daily_series_on_empty_database(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-30 12:00:00', 'UTC'));

        $admin = $this->createUser('admin_empty', 'adminempty@example.com', Roles::ADMIN);

        $response = $this->withHeader('Authorization', "Bearer {$this->tokenFor($admin)}")
            ->getJson('/api/v1/dashboard')
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => DashboardMessages::GET_DASHBOARD_SUCCESS,
                'data' => [
                    'days' => 7,
                    'overview' => [
                        'students' => [
                            'total' => 0,
                            'active' => 0,
                            'inactive' => 0,
                            'new_in_period' => 0,
                        ],
                        'content' => [
                            'grades' => 0,
                            'topics' => 0,
                            'lessons_total' => 0,
                            'lessons_published' => 0,
                            'lessons_draft' => 0,
                            'questions' => 0,
                        ],
                        'learning' => [
                            'quiz_attempts_total' => 0,
                            'passed_quiz_attempts_total' => 0,
                            'average_quiz_score' => null,
                            'quiz_pass_rate' => null,
                            'lesson_completions_total' => 0,
                        ],
                    ],
                    'by_grade' => [],
                ],
            ]);

        $trends = $response->json('data.daily_trends');
        $this->assertCount(7, $trends);
        $this->assertSame('2026-12-24', $trends[0]['date']);
        $this->assertSame('2026-12-30', $trends[6]['date']);
        $this->assertSame(0, array_sum(array_column($trends, 'new_students')));
        $this->assertSame(0, array_sum(array_column($trends, 'quiz_attempts')));
        $this->assertSame(0, array_sum(array_column($trends, 'lesson_completions')));
    }

    public function test_dashboard_aggregates_overview_daily_trends_and_by_grade_for_7_and_30_days(): void
    {
        // Admin created today must NOT be counted in student KPIs or new_students trend
        Carbon::setTestNow(Carbon::parse('2026-12-30 09:00:00', 'UTC'));
        $admin = $this->createUser('admin_dash', 'admindash@example.com', Roles::ADMIN);

        // Students across different windows:
        // s1: today (in 7d & 30d), active
        Carbon::setTestNow(Carbon::parse('2026-12-30 08:00:00', 'UTC'));
        $s1 = $this->createUser('student_1', 's1@example.com', Roles::STUDENT, UserStatuses::ACTIVE);

        // s2: 3 days ago (in 7d & 30d), inactive
        Carbon::setTestNow(Carbon::parse('2026-12-27 10:00:00', 'UTC'));
        $s2 = $this->createUser('student_2', 's2@example.com', Roles::STUDENT, UserStatuses::INACTIVE);

        // s3: 10 days ago (outside 7d, inside 30d), active
        Carbon::setTestNow(Carbon::parse('2026-12-20 10:00:00', 'UTC'));
        $s3 = $this->createUser('student_3', 's3@example.com', Roles::STUDENT, UserStatuses::ACTIVE);

        // s4: 40 days ago (outside both 7d and 30d), active
        Carbon::setTestNow(Carbon::parse('2026-11-20 10:00:00', 'UTC'));
        $s4 = $this->createUser('student_4', 's4@example.com', Roles::STUDENT, UserStatuses::ACTIVE);

        // Freeze "now" at 2026-12-30 12:00:00 UTC
        Carbon::setTestNow(Carbon::parse('2026-12-30 12:00:00', 'UTC'));

        $grade8 = Grade::create(['name' => 'Lớp 8', 'slug' => 'lop-8', 'order_index' => 3]);
        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade7 = Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        $g6Topic = Topic::create(['grade_id' => $grade6->id, 'name' => 'G6 Topic', 'slug' => 'g6-topic', 'order_index' => 1]);
        $g7Topic = Topic::create(['grade_id' => $grade7->id, 'name' => 'G7 Topic', 'slug' => 'g7-topic', 'order_index' => 1]);

        $g6L1 = Lesson::create(['topic_id' => $g6Topic->id, 'title' => 'G6 Bài 1', 'slug' => 'g6-bai-1', 'is_published' => true, 'order_index' => 1]);
        $g6L2 = Lesson::create(['topic_id' => $g6Topic->id, 'title' => 'G6 Bài 2 Nháp', 'slug' => 'g6-bai-2', 'is_published' => false, 'order_index' => 2]);
        $g7L1 = Lesson::create(['topic_id' => $g7Topic->id, 'title' => 'G7 Bài 1', 'slug' => 'g7-bai-1', 'is_published' => true, 'order_index' => 1]);

        Question::create(['lesson_id' => $g6L1->id, 'content' => 'Q1', 'order_index' => 1]);
        Question::create(['lesson_id' => $g6L1->id, 'content' => 'Q2', 'order_index' => 2]);
        Question::create(['lesson_id' => $g7L1->id, 'content' => 'Q3', 'order_index' => 1]);

        // Lesson completions:
        // 1 completed today on g6L1, 1 completed 2 days ago on g6L1, 1 completed 15 days ago on g7L1, 1 in-progress (not completed)
        LessonProgress::create([
            'user_id' => $s1->id,
            'lesson_id' => $g6L1->id,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => Carbon::parse('2026-12-30 10:00:00', 'UTC'),
        ]);
        LessonProgress::create([
            'user_id' => $s2->id,
            'lesson_id' => $g6L1->id,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => Carbon::parse('2026-12-28 15:00:00', 'UTC'),
        ]);
        LessonProgress::create([
            'user_id' => $s3->id,
            'lesson_id' => $g7L1->id,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => Carbon::parse('2026-12-15 11:00:00', 'UTC'),
        ]);
        LessonProgress::create([
            'user_id' => $s4->id,
            'lesson_id' => $g6L2->id,
            'theory_read' => true,
            'simulation_completed' => false,
            'quiz_completed' => false,
            'completed_at' => null,
        ]);

        // Quiz attempts:
        // G6: 8.0 (today), 4.0 (2026-12-28), 6.0 (2026-12-28) -> avg G6 = 6.0, 2 passed
        // G7: 9.0 (2026-12-15) -> avg G7 = 9.0, 1 passed
        // Total: 4 attempts, 3 passed (75%), avg = 6.75
        Carbon::setTestNow(Carbon::parse('2026-12-30 11:00:00', 'UTC'));
        QuizAttempt::create(['user_id' => $s1->id, 'lesson_id' => $g6L1->id, 'score' => 8.0, 'correct_count' => 4, 'total_questions' => 5]);

        Carbon::setTestNow(Carbon::parse('2026-12-28 14:00:00', 'UTC'));
        QuizAttempt::create(['user_id' => $s2->id, 'lesson_id' => $g6L1->id, 'score' => 4.0, 'correct_count' => 2, 'total_questions' => 5]);
        QuizAttempt::create(['user_id' => $s2->id, 'lesson_id' => $g6L1->id, 'score' => 6.0, 'correct_count' => 3, 'total_questions' => 5]);

        Carbon::setTestNow(Carbon::parse('2026-12-15 10:00:00', 'UTC'));
        QuizAttempt::create(['user_id' => $s3->id, 'lesson_id' => $g7L1->id, 'score' => 9.0, 'correct_count' => 9, 'total_questions' => 10]);

        Carbon::setTestNow(Carbon::parse('2026-12-30 12:00:00', 'UTC'));

        $res7 = $this->withHeader('Authorization', "Bearer {$this->tokenFor($admin)}")
            ->getJson('/api/v1/dashboard?days=7')
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => DashboardMessages::GET_DASHBOARD_SUCCESS,
                'data' => [
                    'days' => 7,
                    'overview' => [
                        'students' => [
                            'total' => 4,
                            'active' => 3,
                            'inactive' => 1,
                            'new_in_period' => 2,
                        ],
                        'content' => [
                            'grades' => 3,
                            'topics' => 2,
                            'lessons_total' => 3,
                            'lessons_published' => 2,
                            'lessons_draft' => 1,
                            'questions' => 3,
                        ],
                        'learning' => [
                            'quiz_attempts_total' => 4,
                            'passed_quiz_attempts_total' => 3,
                            'average_quiz_score' => 6.75,
                            'quiz_pass_rate' => 75,
                            'lesson_completions_total' => 3,
                        ],
                    ],
                    'by_grade' => [
                        [
                            'grade_id' => $grade6->id,
                            'name' => 'Lớp 6',
                            'slug' => 'lop-6',
                            'lessons_total' => 2,
                            'lessons_published' => 1,
                            'lesson_completions' => 2,
                            'quiz_attempts' => 3,
                            'average_quiz_score' => 6,
                        ],
                        [
                            'grade_id' => $grade7->id,
                            'name' => 'Lớp 7',
                            'slug' => 'lop-7',
                            'lessons_total' => 1,
                            'lessons_published' => 1,
                            'lesson_completions' => 1,
                            'quiz_attempts' => 1,
                            'average_quiz_score' => 9,
                        ],
                        [
                            'grade_id' => $grade8->id,
                            'name' => 'Lớp 8',
                            'slug' => 'lop-8',
                            'lessons_total' => 0,
                            'lessons_published' => 0,
                            'lesson_completions' => 0,
                            'quiz_attempts' => 0,
                            'average_quiz_score' => null,
                        ],
                    ],
                ],
            ]);

        $trends7 = collect($res7->json('data.daily_trends'))->keyBy('date');
        $this->assertCount(7, $trends7);
        $this->assertSame(['date' => '2026-12-27', 'new_students' => 1, 'quiz_attempts' => 0, 'lesson_completions' => 0], $trends7->get('2026-12-27'));
        $this->assertSame(['date' => '2026-12-28', 'new_students' => 0, 'quiz_attempts' => 2, 'lesson_completions' => 1], $trends7->get('2026-12-28'));
        $this->assertSame(['date' => '2026-12-30', 'new_students' => 1, 'quiz_attempts' => 1, 'lesson_completions' => 1], $trends7->get('2026-12-30'));
        $this->assertSame(2, array_sum(array_column($res7->json('data.daily_trends'), 'new_students')));

        // 30-day window includes s3 (2026-12-20) and 2026-12-15 quiz/completion, still excludes s4 (40 days ago)
        $res30 = $this->withHeader('Authorization', "Bearer {$this->tokenFor($admin)}")
            ->getJson('/api/v1/dashboard?days=30')
            ->assertOk()
            ->assertJson([
                'data' => [
                    'days' => 30,
                    'overview' => [
                        'students' => [
                            'total' => 4,
                            'new_in_period' => 3,
                        ],
                    ],
                ],
            ]);

        $trends30 = collect($res30->json('data.daily_trends'))->keyBy('date');
        $this->assertCount(30, $trends30);
        $this->assertSame('2026-12-01', $res30->json('data.daily_trends.0.date'));
        $this->assertSame('2026-12-30', $res30->json('data.daily_trends.29.date'));
        $this->assertSame(['date' => '2026-12-15', 'new_students' => 0, 'quiz_attempts' => 1, 'lesson_completions' => 1], $trends30->get('2026-12-15'));
        $this->assertSame(['date' => '2026-12-20', 'new_students' => 1, 'quiz_attempts' => 0, 'lesson_completions' => 0], $trends30->get('2026-12-20'));
        $this->assertSame(3, array_sum(array_column($res30->json('data.daily_trends'), 'new_students')));
    }

    public function test_dashboard_validates_days_query_param(): void
    {
        $admin = $this->createUser('admin_val', 'adminval@example.com', Roles::ADMIN);
        $token = $this->tokenFor($admin);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/dashboard?days=14')
            ->assertStatus(422)
            ->assertJson(['message' => CommonMessages::VALIDATION_ERROR])
            ->assertJsonStructure(['errors' => ['days']]);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/dashboard?days=abc')
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['days']]);
    }

    public function test_dashboard_groups_days_using_vietnam_timezone_boundaries_while_storing_utc(): void
    {
        // Current UTC time: 2026-12-30 15:00:00 UTC => 2026-12-30 22:00:00 +07:00
        // 7-day Vietnam window: 2026-12-24 00:00:00 +07:00 .. 2026-12-30 23:59:59 +07:00
        // Equivalent UTC window: 2026-12-23 17:00:00 UTC .. 2026-12-30 16:59:59 UTC
        Carbon::setTestNow(Carbon::parse('2026-12-30 15:00:00', 'UTC'));
        $admin = $this->createUser('admin_tz', 'admintz@example.com', Roles::ADMIN);

        // Registered at 2026-12-23 23:59:59 VN (16:59:59 UTC) -> outside 7-day window
        Carbon::setTestNow(Carbon::parse('2026-12-23 16:59:59', 'UTC'));
        $outsideStudent = $this->createUser('tz_outside', 'tzout@example.com', Roles::STUDENT);

        // Registered at 2026-12-24 00:00:00 VN (17:00:00 UTC on Dec 23) -> inside window on 2026-12-24
        Carbon::setTestNow(Carbon::parse('2026-12-23 17:00:00', 'UTC'));
        $startBoundaryStudent = $this->createUser('tz_start', 'tzstart@example.com', Roles::STUDENT);

        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $lesson = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài 1', 'slug' => 'bai-1', 'is_published' => true, 'order_index' => 1]);

        // Quiz & completion at 2026-12-30 01:30:00 VN (2026-12-29 18:30:00 UTC) -> must bucket into 2026-12-30, NOT 2026-12-29
        Carbon::setTestNow(Carbon::parse('2026-12-29 18:30:00', 'UTC'));
        QuizAttempt::create([
            'user_id' => $startBoundaryStudent->id,
            'lesson_id' => $lesson->id,
            'score' => 8.0,
            'correct_count' => 4,
            'total_questions' => 5,
        ]);
        LessonProgress::create([
            'user_id' => $startBoundaryStudent->id,
            'lesson_id' => $lesson->id,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => Carbon::parse('2026-12-29 18:30:00', 'UTC'),
        ]);

        // Query at 2026-12-30 15:00:00 UTC (22:00 VN on Dec 30)
        Carbon::setTestNow(Carbon::parse('2026-12-30 15:00:00', 'UTC'));

        $response = $this->withHeader('Authorization', "Bearer {$this->tokenFor($admin)}")
            ->getJson('/api/v1/dashboard?days=7')
            ->assertOk()
            ->assertJson([
                'data' => [
                    'overview' => [
                        'students' => [
                            'total' => 2,
                            'new_in_period' => 1,
                        ],
                    ],
                ],
            ]);

        $trends = collect($response->json('data.daily_trends'))->keyBy('date');
        $this->assertSame('2026-12-24', $response->json('data.daily_trends.0.date'));
        $this->assertSame('2026-12-30', $response->json('data.daily_trends.6.date'));
        $this->assertSame(['date' => '2026-12-24', 'new_students' => 1, 'quiz_attempts' => 0, 'lesson_completions' => 0], $trends->get('2026-12-24'));
        $this->assertSame(['date' => '2026-12-29', 'new_students' => 0, 'quiz_attempts' => 0, 'lesson_completions' => 0], $trends->get('2026-12-29'));
        $this->assertSame(['date' => '2026-12-30', 'new_students' => 0, 'quiz_attempts' => 1, 'lesson_completions' => 1], $trends->get('2026-12-30'));

        // At 2026-12-30 18:00:00 UTC (2026-12-31 01:00:00 VN), last day of series rolls over to 2026-12-31
        Carbon::setTestNow(Carbon::parse('2026-12-30 18:00:00', 'UTC'));

        $nextDayResponse = $this->withHeader('Authorization', "Bearer {$this->tokenFor($admin)}")
            ->getJson('/api/v1/dashboard?days=7')
            ->assertOk();

        $this->assertSame('2026-12-25', $nextDayResponse->json('data.daily_trends.0.date'));
        $this->assertSame('2026-12-31', $nextDayResponse->json('data.daily_trends.6.date'));
        $this->assertSame(0, $nextDayResponse->json('data.overview.students.new_in_period'));
        $this->assertNotNull($outsideStudent->id);
    }

    private function createUser(
        string $username,
        string $email,
        string $role,
        string $status = UserStatuses::ACTIVE,
    ): User {
        return User::create([
            'username' => $username,
            'email' => $email,
            'password' => PasswordHelper::hashPassword('secret123'),
            'fullname' => 'Dashboard User',
            'role' => $role,
            'status' => $status,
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
