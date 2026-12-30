<?php

namespace App\Modules\Dashboard;

use App\Modules\Grade\Grade;
use App\Modules\Lesson\Lesson;
use App\Modules\LessonProgress\LessonProgress;
use App\Modules\Quiz\Question;
use App\Modules\Quiz\QuizAttempt;
use App\Modules\Topic\Topic;
use App\Modules\User\User;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Collection;

class DashboardRepository
{
    /**
     * @return array{total: int, active: int, inactive: int, new_in_period: int}
     */
    public function findStudentOverviewStats(
        string $studentRole,
        string $activeStatus,
        string $inactiveStatus,
        DateTimeInterface $startDate,
        DateTimeInterface $endDate,
    ): array {
        $start = $startDate->format('Y-m-d H:i:s');
        $end = $endDate->format('Y-m-d H:i:s');

        $stats = User::query()
            ->where('role', $studentRole)
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw('SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as active_count', [$activeStatus])
            ->selectRaw('SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as inactive_count', [$inactiveStatus])
            ->selectRaw(
                'SUM(CASE WHEN created_at BETWEEN ? AND ? THEN 1 ELSE 0 END) as new_in_period_count',
                [$start, $end],
            )
            ->first();

        return [
            'total' => (int) ($stats->total_count ?? 0),
            'active' => (int) ($stats->active_count ?? 0),
            'inactive' => (int) ($stats->inactive_count ?? 0),
            'new_in_period' => (int) ($stats->new_in_period_count ?? 0),
        ];
    }

    /**
     * @return array{grades: int, topics: int, lessons_total: int, lessons_published: int, questions: int}
     */
    public function findContentOverviewStats(): array
    {
        $lessonStats = Lesson::query()
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw('SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) as published_count')
            ->first();

        return [
            'grades' => Grade::query()->count(),
            'topics' => Topic::query()->count(),
            'lessons_total' => (int) ($lessonStats->total_count ?? 0),
            'lessons_published' => (int) ($lessonStats->published_count ?? 0),
            'questions' => Question::query()->count(),
        ];
    }

    /**
     * @return array{
     *     quiz_attempts_total: int,
     *     passed_quiz_attempts_total: int,
     *     average_quiz_score: ?float,
     *     lesson_completions_total: int
     * }
     */
    public function findLearningOverviewStats(float $passScore): array
    {
        $quizStats = QuizAttempt::query()
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw('SUM(CASE WHEN score >= ? THEN 1 ELSE 0 END) as passed_count', [$passScore])
            ->selectRaw('AVG(score) as avg_score')
            ->first();

        $completionsCount = LessonProgress::query()
            ->whereNotNull('completed_at')
            ->count();

        return [
            'quiz_attempts_total' => (int) ($quizStats->total_count ?? 0),
            'passed_quiz_attempts_total' => (int) ($quizStats->passed_count ?? 0),
            'average_quiz_score' => $quizStats?->avg_score !== null
                ? (float) $quizStats->avg_score
                : null,
            'lesson_completions_total' => $completionsCount,
        ];
    }

    /**
     * @return array{
     *     new_students: array<int, string>,
     *     quiz_attempts: array<int, string>,
     *     lesson_completions: array<int, string>
     * }
     */
    public function findDailyTrendTimestamps(
        string $studentRole,
        DateTimeInterface $startDate,
        DateTimeInterface $endDate,
    ): array {
        $start = $startDate->format('Y-m-d H:i:s');
        $end = $endDate->format('Y-m-d H:i:s');

        return [
            'new_students' => User::query()
                ->where('role', $studentRole)
                ->whereBetween('created_at', [$start, $end])
                ->toBase()
                ->pluck('created_at')
                ->map(static fn ($value): string => (string) $value)
                ->all(),
            'quiz_attempts' => QuizAttempt::query()
                ->whereBetween('created_at', [$start, $end])
                ->toBase()
                ->pluck('created_at')
                ->map(static fn ($value): string => (string) $value)
                ->all(),
            'lesson_completions' => LessonProgress::query()
                ->whereNotNull('completed_at')
                ->whereBetween('completed_at', [$start, $end])
                ->toBase()
                ->pluck('completed_at')
                ->map(static fn ($value): string => (string) $value)
                ->all(),
        ];
    }

    /**
     * @return array{
     *     grades: Collection,
     *     lessons: array<int, array{lessons_total: int, lessons_published: int}>,
     *     completions: array<int, int>,
     *     quizzes: array<int, array{quiz_attempts: int, average_quiz_score: ?float}>
     * }
     */
    public function findByGradeStats(): array
    {
        $grades = Grade::query()
            ->select(['id', 'name', 'slug', 'order_index'])
            ->orderBy('order_index')
            ->orderBy('id')
            ->get();

        $lessonRows = Lesson::query()
            ->join('topics', 'topics.id', '=', 'lessons.topic_id')
            ->selectRaw('topics.grade_id as grade_id')
            ->selectRaw('COUNT(*) as lessons_total')
            ->selectRaw('SUM(CASE WHEN lessons.is_published = 1 THEN 1 ELSE 0 END) as lessons_published')
            ->groupBy('topics.grade_id')
            ->get();

        $lessonsByGrade = [];

        foreach ($lessonRows as $row) {
            $lessonsByGrade[(int) $row->grade_id] = [
                'lessons_total' => (int) $row->lessons_total,
                'lessons_published' => (int) $row->lessons_published,
            ];
        }

        $completionRows = LessonProgress::query()
            ->join('lessons', 'lessons.id', '=', 'lesson_progress.lesson_id')
            ->join('topics', 'topics.id', '=', 'lessons.topic_id')
            ->whereNotNull('lesson_progress.completed_at')
            ->selectRaw('topics.grade_id as grade_id, COUNT(*) as total')
            ->groupBy('topics.grade_id')
            ->get();

        $completionsByGrade = [];

        foreach ($completionRows as $row) {
            $completionsByGrade[(int) $row->grade_id] = (int) $row->total;
        }

        $quizRows = QuizAttempt::query()
            ->join('lessons', 'lessons.id', '=', 'quiz_attempts.lesson_id')
            ->join('topics', 'topics.id', '=', 'lessons.topic_id')
            ->selectRaw('topics.grade_id as grade_id, COUNT(*) as attempts_count, AVG(quiz_attempts.score) as avg_score')
            ->groupBy('topics.grade_id')
            ->get();

        $quizzesByGrade = [];

        foreach ($quizRows as $row) {
            $quizzesByGrade[(int) $row->grade_id] = [
                'quiz_attempts' => (int) $row->attempts_count,
                'average_quiz_score' => $row->avg_score !== null ? (float) $row->avg_score : null,
            ];
        }

        return [
            'grades' => $grades,
            'lessons' => $lessonsByGrade,
            'completions' => $completionsByGrade,
            'quizzes' => $quizzesByGrade,
        ];
    }
}
