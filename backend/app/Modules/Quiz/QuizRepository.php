<?php

namespace App\Modules\Quiz;

use Illuminate\Database\Eloquent\Collection;

class QuizRepository
{
    private const ATTEMPT_SUMMARY_COLUMNS = [
        'quiz_attempts.id',
        'quiz_attempts.user_id',
        'quiz_attempts.lesson_id',
        'quiz_attempts.score',
        'quiz_attempts.correct_count',
        'quiz_attempts.total_questions',
        'quiz_attempts.created_at',
        'quiz_attempts.updated_at',
    ];

    public function createQuestionWithOptions(array $questionData, array $optionsData): Question
    {
        $question = Question::create([
            'lesson_id' => $questionData['lesson_id'],
            'content' => $questionData['content'],
            'explanation' => $questionData['explanation'],
            'order_index' => $questionData['order_index'],
        ]);

        $options = $question->options()->createMany($optionsData);
        $question->setRelation('options', $options);

        return $question;
    }

    public function findQuestionsByLesson(int $lessonId): Collection
    {
        return Question::query()
            ->where('lesson_id', $lessonId)
            ->with([
                'options' => static fn ($query) => $query->orderBy('id'),
            ])
            ->orderBy('order_index')
            ->orderBy('id')
            ->get();
    }

    public function findQuestionById(int $questionId): ?Question
    {
        return Question::query()
            ->with([
                'options' => static fn ($query) => $query->orderBy('id'),
            ])
            ->find($questionId);
    }

    public function getMaxOrderIndexByLesson(int $lessonId): int
    {
        return (int) (Question::where('lesson_id', $lessonId)->max('order_index') ?? 0);
    }

    public function updateQuestion(Question $question, array $updateData): Question
    {
        $question->update($updateData);

        return $question;
    }

    public function replaceQuestionOptions(Question $question, array $optionsData): Question
    {
        $question->options()->delete();
        $options = $question->options()->createMany($optionsData);
        $question->setRelation('options', $options);

        return $question;
    }

    public function deleteQuestion(Question $question): void
    {
        $question->delete();
    }

    public function createAttempt(array $data): QuizAttempt
    {
        return QuizAttempt::create([
            'user_id' => $data['user_id'],
            'lesson_id' => $data['lesson_id'],
            'score' => $data['score'],
            'correct_count' => $data['correct_count'],
            'total_questions' => $data['total_questions'],
            'answers_detail' => $data['answers_detail'],
        ]);
    }

    /**
     * @return array{items: Collection, total: int, best_score: ?float}
     */
    public function findAttemptsByUser(
        int $userId,
        ?int $lessonId = null,
        ?int $topicId = null,
        ?int $gradeId = null,
        bool $onlyPublished = true,
        int $page = 1,
        int $perPage = 20,
    ): array {
        $baseQuery = QuizAttempt::query()
            ->join('lessons', 'lessons.id', '=', 'quiz_attempts.lesson_id')
            ->join('topics', 'topics.id', '=', 'lessons.topic_id')
            ->where('quiz_attempts.user_id', $userId);

        if ($onlyPublished) {
            $baseQuery->where('lessons.is_published', true);
        }

        if ($lessonId !== null) {
            $baseQuery->where('quiz_attempts.lesson_id', $lessonId);
        }

        if ($topicId !== null) {
            $baseQuery->where('lessons.topic_id', $topicId);
        }

        if ($gradeId !== null) {
            $baseQuery->where('topics.grade_id', $gradeId);
        }

        $stats = (clone $baseQuery)
            ->selectRaw('COUNT(*) as total_attempts, MAX(quiz_attempts.score) as best_score')
            ->first();

        $total = (int) ($stats->total_attempts ?? 0);
        $bestScore = $stats?->best_score !== null ? round((float) $stats->best_score, 2) : null;

        $items = $total === 0
            ? new Collection
            : (clone $baseQuery)
                ->select(self::ATTEMPT_SUMMARY_COLUMNS)
                ->with(['lesson:id,topic_id,title,slug,thumbnail,order_index'])
                ->orderByDesc('quiz_attempts.created_at')
                ->orderByDesc('quiz_attempts.id')
                ->forPage($page, $perPage)
                ->get();

        return [
            'items' => $items,
            'total' => $total,
            'best_score' => $bestScore,
        ];
    }

    public function findAttemptByIdForUser(int $attemptId, int $userId, bool $onlyPublished = true): ?QuizAttempt
    {
        $query = QuizAttempt::query()
            ->select('quiz_attempts.*')
            ->join('lessons', 'lessons.id', '=', 'quiz_attempts.lesson_id')
            ->where('quiz_attempts.id', $attemptId)
            ->where('quiz_attempts.user_id', $userId)
            ->with(['lesson:id,topic_id,title,slug,thumbnail,order_index']);

        if ($onlyPublished) {
            $query->where('lessons.is_published', true);
        }

        return $query->first();
    }

    /**
     * @return array{items: Collection, total: int}
     */
    public function findAllAttempts(
        ?int $userId = null,
        ?int $lessonId = null,
        ?int $topicId = null,
        ?int $gradeId = null,
        ?bool $passed = null,
        float $passScore = 5.0,
        int $page = 1,
        int $perPage = 20,
    ): array {
        $baseQuery = QuizAttempt::query()
            ->join('lessons', 'lessons.id', '=', 'quiz_attempts.lesson_id')
            ->join('topics', 'topics.id', '=', 'lessons.topic_id');

        if ($userId !== null) {
            $baseQuery->where('quiz_attempts.user_id', $userId);
        }

        if ($lessonId !== null) {
            $baseQuery->where('quiz_attempts.lesson_id', $lessonId);
        }

        if ($topicId !== null) {
            $baseQuery->where('lessons.topic_id', $topicId);
        }

        if ($gradeId !== null) {
            $baseQuery->where('topics.grade_id', $gradeId);
        }

        if ($passed === true) {
            $baseQuery->where('quiz_attempts.score', '>=', $passScore);
        } elseif ($passed === false) {
            $baseQuery->where('quiz_attempts.score', '<', $passScore);
        }

        $total = (clone $baseQuery)->count();

        $items = $total === 0
            ? new Collection
            : (clone $baseQuery)
                ->select(self::ATTEMPT_SUMMARY_COLUMNS)
                ->with([
                    'user:id,username,fullname,email',
                    'lesson:id,topic_id,title,slug,thumbnail,order_index',
                ])
                ->orderByDesc('quiz_attempts.created_at')
                ->orderByDesc('quiz_attempts.id')
                ->forPage($page, $perPage)
                ->get();

        return [
            'items' => $items,
            'total' => $total,
        ];
    }

    public function findAttemptById(int $attemptId): ?QuizAttempt
    {
        return QuizAttempt::query()
            ->with([
                'user:id,username,fullname,email',
                'lesson:id,topic_id,title,slug,thumbnail,order_index',
            ])
            ->find($attemptId);
    }
}
