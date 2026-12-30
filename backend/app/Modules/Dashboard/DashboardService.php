<?php

namespace App\Modules\Dashboard;

use App\Constants\Roles;
use App\Constants\UserStatuses;
use App\Modules\Quiz\QuizService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;

class DashboardService
{
    public const DEFAULT_DAYS = 7;

    public const REPORT_TIMEZONE = 'Asia/Ho_Chi_Minh';

    public function __construct(
        private readonly DashboardRepository $dashboardRepository,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function getDashboard(int $days = self::DEFAULT_DAYS): array
    {
        $nowLocal = now()->timezone(self::REPORT_TIMEZONE);
        $startLocal = $nowLocal->copy()->subDays($days - 1)->startOfDay();
        $endLocal = $nowLocal->copy()->endOfDay();

        $startUtc = $startLocal->copy()->utc();
        $endUtc = $endLocal->copy()->utc();

        $studentStats = $this->dashboardRepository->findStudentOverviewStats(
            studentRole: Roles::STUDENT,
            activeStatus: UserStatuses::ACTIVE,
            inactiveStatus: UserStatuses::INACTIVE,
            startDate: $startUtc,
            endDate: $endUtc,
        );

        $contentStats = $this->dashboardRepository->findContentOverviewStats();
        $learningStats = $this->dashboardRepository->findLearningOverviewStats(QuizService::PASS_SCORE);
        $rawTimestamps = $this->dashboardRepository->findDailyTrendTimestamps(Roles::STUDENT, $startUtc, $endUtc);
        $rawByGrade = $this->dashboardRepository->findByGradeStats();

        $attemptsTotal = $learningStats['quiz_attempts_total'];
        $passedTotal = $learningStats['passed_quiz_attempts_total'];
        $averageScore = $learningStats['average_quiz_score'];

        return [
            'days' => $days,
            'overview' => [
                'students' => [
                    'total' => $studentStats['total'],
                    'active' => $studentStats['active'],
                    'inactive' => $studentStats['inactive'],
                    'new_in_period' => $studentStats['new_in_period'],
                ],
                'content' => [
                    'grades' => $contentStats['grades'],
                    'topics' => $contentStats['topics'],
                    'lessons_total' => $contentStats['lessons_total'],
                    'lessons_published' => $contentStats['lessons_published'],
                    'lessons_draft' => max(0, $contentStats['lessons_total'] - $contentStats['lessons_published']),
                    'questions' => $contentStats['questions'],
                ],
                'learning' => [
                    'quiz_attempts_total' => $attemptsTotal,
                    'passed_quiz_attempts_total' => $passedTotal,
                    'average_quiz_score' => $averageScore !== null ? round($averageScore, 2) : null,
                    'quiz_pass_rate' => $attemptsTotal > 0
                        ? round(($passedTotal / $attemptsTotal) * 100, 2)
                        : null,
                    'lesson_completions_total' => $learningStats['lesson_completions_total'],
                ],
            ],
            'daily_trends' => $this->buildDailyTrendsSeries($startLocal, $days, $rawTimestamps),
            'by_grade' => $this->buildByGradeSeries($rawByGrade),
        ];
    }

    /**
     * @param  array{
     *     new_students: array<int, string>,
     *     quiz_attempts: array<int, string>,
     *     lesson_completions: array<int, string>
     * }  $rawTimestamps
     * @return array<int, array{date: string, new_students: int, quiz_attempts: int, lesson_completions: int}>
     */
    private function buildDailyTrendsSeries(Carbon $startLocal, int $days, array $rawTimestamps): array
    {
        $newStudentsByDate = $this->countTimestampsByLocalDate($rawTimestamps['new_students']);
        $quizAttemptsByDate = $this->countTimestampsByLocalDate($rawTimestamps['quiz_attempts']);
        $completionsByDate = $this->countTimestampsByLocalDate($rawTimestamps['lesson_completions']);

        $series = [];

        for ($offset = 0; $offset < $days; $offset++) {
            $dateKey = $startLocal->copy()->addDays($offset)->toDateString();

            $series[] = [
                'date' => $dateKey,
                'new_students' => $newStudentsByDate[$dateKey] ?? 0,
                'quiz_attempts' => $quizAttemptsByDate[$dateKey] ?? 0,
                'lesson_completions' => $completionsByDate[$dateKey] ?? 0,
            ];
        }

        return $series;
    }

    /**
     * @param  array<int, string>  $timestamps
     * @return array<string, int>
     */
    private function countTimestampsByLocalDate(array $timestamps): array
    {
        $counts = [];
        $storageTimezone = (string) config('app.timezone', 'UTC');

        foreach ($timestamps as $timestamp) {
            $dateKey = Carbon::parse($timestamp, $storageTimezone)
                ->timezone(self::REPORT_TIMEZONE)
                ->toDateString();

            $counts[$dateKey] = ($counts[$dateKey] ?? 0) + 1;
        }

        return $counts;
    }

    /**
     * @param  array{
     *     grades: Collection,
     *     lessons: array<int, array{lessons_total: int, lessons_published: int}>,
     *     completions: array<int, int>,
     *     quizzes: array<int, array{quiz_attempts: int, average_quiz_score: ?float}>
     * }  $rawByGrade
     * @return array<int, array<string, mixed>>
     */
    private function buildByGradeSeries(array $rawByGrade): array
    {
        $series = [];

        foreach ($rawByGrade['grades'] as $grade) {
            $gradeId = (int) $grade->id;
            $lessonData = $rawByGrade['lessons'][$gradeId] ?? [
                'lessons_total' => 0,
                'lessons_published' => 0,
            ];
            $quizData = $rawByGrade['quizzes'][$gradeId] ?? [
                'quiz_attempts' => 0,
                'average_quiz_score' => null,
            ];

            $series[] = [
                'grade_id' => $gradeId,
                'name' => (string) $grade->name,
                'slug' => (string) $grade->slug,
                'lessons_total' => $lessonData['lessons_total'],
                'lessons_published' => $lessonData['lessons_published'],
                'lesson_completions' => $rawByGrade['completions'][$gradeId] ?? 0,
                'quiz_attempts' => $quizData['quiz_attempts'],
                'average_quiz_score' => $quizData['average_quiz_score'] !== null
                    ? round($quizData['average_quiz_score'], 2)
                    : null,
            ];
        }

        return $series;
    }
}
