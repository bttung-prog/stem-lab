<?php

namespace App\Modules\Lesson;

use Illuminate\Database\Eloquent\Collection;

class LessonRepository
{
    private const SUMMARY_COLUMNS = [
        'id',
        'topic_id',
        'title',
        'slug',
        'description',
        'thumbnail',
        'is_published',
        'order_index',
        'created_at',
        'updated_at',
    ];

    public function create(array $data): Lesson
    {
        return Lesson::create([
            'topic_id' => $data['topic_id'],
            'title' => $data['title'],
            'slug' => $data['slug'],
            'description' => $data['description'],
            'thumbnail' => $data['thumbnail'],
            'objectives' => $data['objectives'],
            'theory_content' => $data['theory_content'],
            'tools_materials' => $data['tools_materials'],
            'activities' => $data['activities'],
            'is_published' => $data['is_published'],
            'order_index' => $data['order_index'],
        ]);
    }

    public function findAll(
        ?int $topicId = null,
        ?bool $isPublished = null,
        bool $summaryOnly = true,
        ?int $gradeId = null,
        ?string $search = null,
    ): Collection {
        $query = Lesson::query();

        if ($summaryOnly) {
            $query->select(self::SUMMARY_COLUMNS);
        }

        $query->with([
            'topic:id,grade_id,name,slug',
            'topic.grade:id,name,slug',
        ])->withCount('questions');

        if ($isPublished !== null) {
            $query->where('is_published', $isPublished);
        }

        if ($gradeId !== null) {
            $query->whereHas('topic', static fn ($topicQuery) => $topicQuery->where('grade_id', $gradeId));
        }

        if ($search !== null) {
            $query->where('title', 'like', '%'.$search.'%');
        }

        if ($topicId !== null) {
            return $query
                ->where('topic_id', $topicId)
                ->orderBy('order_index')
                ->orderBy('id')
                ->get();
        }

        return $query
            ->orderBy('topic_id')
            ->orderBy('order_index')
            ->orderBy('id')
            ->get();
    }

    /**
     * @return array{
     *     started_students_count: int,
     *     completed_students_count: int,
     *     quiz_attempts_count: int,
     *     passed_quiz_attempts_count: int,
     *     average_quiz_score: ?float
     * }
     */
    public function findStats(Lesson $lesson, float $passScore): array
    {
        $progressStats = $lesson->lessonProgress()
            ->selectRaw('COUNT(*) as started_count')
            ->selectRaw('SUM(CASE WHEN completed_at IS NOT NULL THEN 1 ELSE 0 END) as completed_count')
            ->first();

        $quizStats = $lesson->quizAttempts()
            ->selectRaw('COUNT(*) as attempts_count')
            ->selectRaw('SUM(CASE WHEN score >= ? THEN 1 ELSE 0 END) as passed_count', [$passScore])
            ->selectRaw('AVG(score) as avg_score')
            ->first();

        return [
            'started_students_count' => (int) ($progressStats->started_count ?? 0),
            'completed_students_count' => (int) ($progressStats->completed_count ?? 0),
            'quiz_attempts_count' => (int) ($quizStats->attempts_count ?? 0),
            'passed_quiz_attempts_count' => (int) ($quizStats->passed_count ?? 0),
            'average_quiz_score' => $quizStats?->avg_score !== null
                ? (float) $quizStats->avg_score
                : null,
        ];
    }

    public function findById(int $lessonId): ?Lesson
    {
        return Lesson::find($lessonId);
    }

    public function findBySlug(string $slug, ?int $excludeId = null): ?Lesson
    {
        $query = Lesson::where('slug', $slug);

        if ($excludeId !== null) {
            $query->where('id', '!=', $excludeId);
        }

        return $query->first();
    }

    public function findByTitleInTopic(int $topicId, string $title, ?int $excludeId = null): ?Lesson
    {
        $query = Lesson::where('topic_id', $topicId)
            ->where('title', $title);

        if ($excludeId !== null) {
            $query->where('id', '!=', $excludeId);
        }

        return $query->first();
    }

    public function getMaxOrderIndexByTopic(int $topicId): int
    {
        return (int) (Lesson::where('topic_id', $topicId)->max('order_index') ?? 0);
    }

    public function hasQuestions(Lesson $lesson): bool
    {
        return $lesson->questions()->exists();
    }

    public function hasQuizAttempts(Lesson $lesson): bool
    {
        return $lesson->quizAttempts()->exists();
    }

    public function hasLessonProgress(Lesson $lesson): bool
    {
        return $lesson->lessonProgress()->exists();
    }

    public function update(Lesson $lesson, array $updateData): Lesson
    {
        $lesson->update($updateData);

        return $lesson;
    }

    public function delete(Lesson $lesson): void
    {
        $lesson->delete();
    }
}
