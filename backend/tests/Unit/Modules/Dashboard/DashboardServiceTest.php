<?php

namespace Tests\Unit\Modules\Dashboard;

use App\Constants\Roles;
use App\Constants\UserStatuses;
use App\Modules\Dashboard\DashboardRepository;
use App\Modules\Dashboard\DashboardService;
use App\Modules\Grade\Grade;
use App\Modules\Quiz\QuizService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Mockery;
use Mockery\MockInterface;
use Tests\TestCase;

class DashboardServiceTest extends TestCase
{
    private DashboardRepository&MockInterface $dashboardRepository;

    private DashboardService $dashboardService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->dashboardRepository = Mockery::mock(DashboardRepository::class);
        $this->dashboardService = new DashboardService($this->dashboardRepository);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_get_dashboard_computes_rates_fills_missing_dates_and_merges_grade_stats(): void
    {
        // 2026-12-30 14:30:00 UTC => 2026-12-30 21:30:00 +07:00
        // 7-day Vietnam window: 2026-12-24 00:00:00 +07:00 .. 2026-12-30 23:59:59 +07:00
        Carbon::setTestNow(Carbon::parse('2026-12-30 14:30:00', 'UTC'));

        $expectedStartUtc = Carbon::parse('2026-12-23 17:00:00', 'UTC');
        $expectedEndUtc = Carbon::parse('2026-12-30 16:59:59', 'UTC');

        $grade6 = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade6->id = 1;
        $grade7 = new Grade(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);
        $grade7->id = 2;

        $this->dashboardRepository
            ->shouldReceive('findStudentOverviewStats')
            ->once()
            ->withArgs(function (
                string $role,
                string $active,
                string $inactive,
                Carbon $start,
                Carbon $end,
            ) use ($expectedStartUtc, $expectedEndUtc): bool {
                return $role === Roles::STUDENT
                    && $active === UserStatuses::ACTIVE
                    && $inactive === UserStatuses::INACTIVE
                    && $start->toDateTimeString() === $expectedStartUtc->toDateTimeString()
                    && $end->toDateTimeString() === $expectedEndUtc->toDateTimeString();
            })
            ->andReturn([
                'total' => 20,
                'active' => 18,
                'inactive' => 2,
                'new_in_period' => 5,
            ]);

        $this->dashboardRepository
            ->shouldReceive('findContentOverviewStats')
            ->once()
            ->andReturn([
                'grades' => 2,
                'topics' => 6,
                'lessons_total' => 15,
                'lessons_published' => 11,
                'questions' => 45,
            ]);

        $this->dashboardRepository
            ->shouldReceive('findLearningOverviewStats')
            ->once()
            ->with(QuizService::PASS_SCORE)
            ->andReturn([
                'quiz_attempts_total' => 3,
                'passed_quiz_attempts_total' => 2,
                'average_quiz_score' => 7.3333,
                'lesson_completions_total' => 9,
            ]);

        $this->dashboardRepository
            ->shouldReceive('findDailyTrendTimestamps')
            ->once()
            ->withArgs(function (string $role, Carbon $start, Carbon $end) use ($expectedStartUtc, $expectedEndUtc): bool {
                return $role === Roles::STUDENT
                    && $start->toDateTimeString() === $expectedStartUtc->toDateTimeString()
                    && $end->toDateTimeString() === $expectedEndUtc->toDateTimeString();
            })
            ->andReturn([
                'new_students' => [
                    '2026-12-24 18:00:00', // 2026-12-25 01:00 VN
                    '2026-12-25 05:00:00', // 2026-12-25 12:00 VN
                    '2026-12-29 17:30:00', // 2026-12-30 00:30 VN
                    '2026-12-30 02:00:00', // 2026-12-30 09:00 VN
                    '2026-12-30 14:00:00', // 2026-12-30 21:00 VN
                ],
                'quiz_attempts' => [
                    '2026-12-28 03:00:00', // 2026-12-28 10:00 VN
                ],
                'lesson_completions' => [
                    '2026-12-29 19:00:00', // 2026-12-30 02:00 VN
                ],
            ]);

        $this->dashboardRepository
            ->shouldReceive('findByGradeStats')
            ->once()
            ->andReturn([
                'grades' => new Collection([$grade6, $grade7]),
                'lessons' => [
                    1 => ['lessons_total' => 10, 'lessons_published' => 8],
                ],
                'completions' => [
                    1 => 7,
                ],
                'quizzes' => [
                    1 => ['quiz_attempts' => 3, 'average_quiz_score' => 7.336],
                ],
            ]);

        $result = $this->dashboardService->getDashboard(7);

        $this->assertSame(7, $result['days']);
        $this->assertSame(4, $result['overview']['content']['lessons_draft']);
        $this->assertSame(7.33, $result['overview']['learning']['average_quiz_score']);
        $this->assertSame(66.67, $result['overview']['learning']['quiz_pass_rate']);

        $this->assertCount(7, $result['daily_trends']);
        $this->assertSame([
            'date' => '2026-12-24',
            'new_students' => 0,
            'quiz_attempts' => 0,
            'lesson_completions' => 0,
        ], $result['daily_trends'][0]);
        $this->assertSame([
            'date' => '2026-12-25',
            'new_students' => 2,
            'quiz_attempts' => 0,
            'lesson_completions' => 0,
        ], $result['daily_trends'][1]);
        $this->assertSame([
            'date' => '2026-12-30',
            'new_students' => 3,
            'quiz_attempts' => 0,
            'lesson_completions' => 1,
        ], $result['daily_trends'][6]);

        $this->assertSame([
            [
                'grade_id' => 1,
                'name' => 'Lớp 6',
                'slug' => 'lop-6',
                'lessons_total' => 10,
                'lessons_published' => 8,
                'lesson_completions' => 7,
                'quiz_attempts' => 3,
                'average_quiz_score' => 7.34,
            ],
            [
                'grade_id' => 2,
                'name' => 'Lớp 7',
                'slug' => 'lop-7',
                'lessons_total' => 0,
                'lessons_published' => 0,
                'lesson_completions' => 0,
                'quiz_attempts' => 0,
                'average_quiz_score' => null,
            ],
        ], $result['by_grade']);
    }

    public function test_get_dashboard_handles_zero_quiz_attempts_without_division_by_zero(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-30 10:00:00', 'UTC'));

        $this->dashboardRepository->shouldReceive('findStudentOverviewStats')->once()->andReturn([
            'total' => 0,
            'active' => 0,
            'inactive' => 0,
            'new_in_period' => 0,
        ]);
        $this->dashboardRepository->shouldReceive('findContentOverviewStats')->once()->andReturn([
            'grades' => 0,
            'topics' => 0,
            'lessons_total' => 0,
            'lessons_published' => 0,
            'questions' => 0,
        ]);
        $this->dashboardRepository->shouldReceive('findLearningOverviewStats')->once()->andReturn([
            'quiz_attempts_total' => 0,
            'passed_quiz_attempts_total' => 0,
            'average_quiz_score' => null,
            'lesson_completions_total' => 0,
        ]);
        $this->dashboardRepository->shouldReceive('findDailyTrendTimestamps')->once()->andReturn([
            'new_students' => [],
            'quiz_attempts' => [],
            'lesson_completions' => [],
        ]);
        $this->dashboardRepository->shouldReceive('findByGradeStats')->once()->andReturn([
            'grades' => new Collection,
            'lessons' => [],
            'completions' => [],
            'quizzes' => [],
        ]);

        $result = $this->dashboardService->getDashboard(30);

        $this->assertSame(30, $result['days']);
        $this->assertNull($result['overview']['learning']['average_quiz_score']);
        $this->assertNull($result['overview']['learning']['quiz_pass_rate']);
        $this->assertCount(30, $result['daily_trends']);
        $this->assertSame([], $result['by_grade']);
    }
}
