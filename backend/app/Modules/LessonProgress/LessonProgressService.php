<?php

namespace App\Modules\LessonProgress;

use App\Constants\LessonProgressMessages;
use App\Modules\Grade\GradeService;
use App\Modules\Lesson\LessonService;
use App\Modules\Topic\TopicService;
use App\Modules\User\UserService;
use App\Utils\ApiException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

class LessonProgressService
{
    public function __construct(
        private readonly LessonProgressRepository $lessonProgressRepository,
        private readonly LessonService $lessonService,
        private readonly TopicService $topicService,
        private readonly GradeService $gradeService,
        private readonly UserService $userService,
    ) {}

    public function getByUser(
        int $userId,
        ?int $gradeId = null,
        ?int $topicId = null,
        ?bool $completed = null,
        bool $includeUnpublished = false,
    ): array {
        $this->userService->getById($userId);

        if ($gradeId !== null) {
            $this->gradeService->getById($gradeId);
        }

        if ($topicId !== null) {
            $this->topicService->getById($topicId);
        }

        $records = $this->lessonProgressRepository->findByUser(
            userId: $userId,
            gradeId: $gradeId,
            topicId: $topicId,
            completed: $completed,
            onlyPublished: ! $includeUnpublished,
        );

        $formatted = [];

        foreach ($records as $record) {
            $formatted[] = $this->formatProgress($record, includeLesson: true);
        }

        return $formatted;
    }

    public function getByUserAndLesson(int $userId, int $lessonId): array
    {
        $this->userService->getById($userId);
        $this->lessonService->getById($lessonId, isAdmin: false);

        $progress = $this->lessonProgressRepository->findByUserAndLesson($userId, $lessonId);

        if (! $progress) {
            return $this->buildEmptyPayload($userId, $lessonId);
        }

        return $this->formatProgress($progress);
    }

    public function updateProgress(int $userId, int $lessonId, array $data): array
    {
        $hasTheoryRead = array_key_exists('theory_read', $data);
        $hasSimulationCompleted = array_key_exists('simulation_completed', $data);

        if (! $hasTheoryRead && ! $hasSimulationCompleted) {
            throw new ApiException(422, LessonProgressMessages::AT_LEAST_ONE_FIELD_REQUIRED);
        }

        $this->userService->getById($userId);
        $this->lessonService->getById($lessonId, isAdmin: false);

        $theoryRead = $hasTheoryRead
            ? filter_var($data['theory_read'], FILTER_VALIDATE_BOOLEAN)
            : null;

        $simulationCompleted = $hasSimulationCompleted
            ? filter_var($data['simulation_completed'], FILTER_VALIDATE_BOOLEAN)
            : null;

        return $this->upsertFlags($userId, $lessonId, $theoryRead, $simulationCompleted, null);
    }

    public function markQuizCompleted(int $userId, int $lessonId): array
    {
        $this->userService->getById($userId);
        $this->lessonService->getById($lessonId, isAdmin: false);

        return $this->upsertFlags($userId, $lessonId, null, null, true);
    }

    /**
     * Atomically insert or monotonically merge progress flags for a (user, lesson) pair.
     * Passing null leaves a flag untouched; completed_at is stamped once all 3 steps are done.
     */
    private function upsertFlags(
        int $userId,
        int $lessonId,
        ?bool $theoryRead,
        ?bool $simulationCompleted,
        ?bool $quizCompleted,
    ): array {
        $attempt = function () use ($userId, $lessonId, $theoryRead, $simulationCompleted, $quizCompleted): array {
            return DB::transaction(function () use ($userId, $lessonId, $theoryRead, $simulationCompleted, $quizCompleted): array {
                // Lock the row during read to prevent concurrent requests from missing completed_at.
                $progress = $this->lessonProgressRepository->findByUserAndLesson(
                    userId: $userId,
                    lessonId: $lessonId,
                    lockForUpdate: true,
                );

                if (! $progress) {
                    $nextTheoryRead = $theoryRead === true;
                    $nextSimulationCompleted = $simulationCompleted === true;
                    $nextQuizCompleted = $quizCompleted === true;

                    // Do not insert an empty all-false row when no step has been completed yet.
                    if (! $nextTheoryRead && ! $nextSimulationCompleted && ! $nextQuizCompleted) {
                        return $this->buildEmptyPayload($userId, $lessonId);
                    }

                    $completedAt = ($nextTheoryRead && $nextSimulationCompleted && $nextQuizCompleted)
                        ? now()
                        : null;

                    $created = $this->lessonProgressRepository->create([
                        'user_id' => $userId,
                        'lesson_id' => $lessonId,
                        'theory_read' => $nextTheoryRead,
                        'simulation_completed' => $nextSimulationCompleted,
                        'quiz_completed' => $nextQuizCompleted,
                        'completed_at' => $completedAt,
                    ]);

                    return $this->formatProgress($created);
                }

                // Monotonic one-way merge: once a flag is true, it is never downgraded back to false.
                $nextTheoryRead = (bool) $progress->theory_read || ($theoryRead === true);
                $nextSimulationCompleted = (bool) $progress->simulation_completed || ($simulationCompleted === true);
                $nextQuizCompleted = (bool) $progress->quiz_completed || ($quizCompleted === true);

                $updateData = [];

                if ($nextTheoryRead !== (bool) $progress->theory_read) {
                    $updateData['theory_read'] = $nextTheoryRead;
                }

                if ($nextSimulationCompleted !== (bool) $progress->simulation_completed) {
                    $updateData['simulation_completed'] = $nextSimulationCompleted;
                }

                if ($nextQuizCompleted !== (bool) $progress->quiz_completed) {
                    $updateData['quiz_completed'] = $nextQuizCompleted;
                }

                // Stamp completed_at only once when all 3 steps are true; preserve any existing timestamp.
                if (
                    $progress->completed_at === null
                    && $nextTheoryRead
                    && $nextSimulationCompleted
                    && $nextQuizCompleted
                ) {
                    $updateData['completed_at'] = now();
                }

                if (empty($updateData)) {
                    return $this->formatProgress($progress);
                }

                $updated = $this->lessonProgressRepository->update($progress, $updateData);

                return $this->formatProgress($updated);
            });
        };

        // Retry once if two concurrent first-time inserts race on UNIQUE(user_id, lesson_id).
        try {
            return $attempt();
        } catch (UniqueConstraintViolationException) {
            return $attempt();
        }
    }

    private function formatProgress(LessonProgress $progress, bool $includeLesson = false): array
    {
        $theoryRead = (bool) $progress->theory_read;
        $simulationCompleted = (bool) $progress->simulation_completed;
        $quizCompleted = (bool) $progress->quiz_completed;

        $payload = [
            'id' => $progress->id,
            'user_id' => (int) $progress->user_id,
            'lesson_id' => (int) $progress->lesson_id,
            'theory_read' => $theoryRead,
            'simulation_completed' => $simulationCompleted,
            'quiz_completed' => $quizCompleted,
            'is_completed' => $progress->completed_at !== null,
            'progress_percent' => $this->calculateProgressPercent($theoryRead, $simulationCompleted, $quizCompleted),
            'completed_at' => $progress->completed_at?->toJSON(),
            'created_at' => $progress->created_at?->toJSON(),
            'updated_at' => $progress->updated_at?->toJSON(),
        ];

        // Include lightweight lesson summary for list endpoints only when the lesson
        // relation is already eager-loaded (avoids N+1 queries and heavy JSON content columns).
        if ($includeLesson && $progress->relationLoaded('lesson') && $progress->lesson !== null) {
            $payload['lesson'] = [
                'id' => $progress->lesson->id,
                'topic_id' => (int) $progress->lesson->topic_id,
                'title' => $progress->lesson->title,
                'slug' => $progress->lesson->slug,
                'thumbnail' => $progress->lesson->thumbnail,
                'order_index' => (int) $progress->lesson->order_index,
            ];
        }

        return $payload;
    }

    private function buildEmptyPayload(int $userId, int $lessonId): array
    {
        return [
            'id' => null,
            'user_id' => $userId,
            'lesson_id' => $lessonId,
            'theory_read' => false,
            'simulation_completed' => false,
            'quiz_completed' => false,
            'is_completed' => false,
            'progress_percent' => 0,
            'completed_at' => null,
            'created_at' => null,
            'updated_at' => null,
        ];
    }

    private function calculateProgressPercent(
        bool $theoryRead,
        bool $simulationCompleted,
        bool $quizCompleted,
    ): int {
        $completedSteps = ($theoryRead ? 1 : 0)
            + ($simulationCompleted ? 1 : 0)
            + ($quizCompleted ? 1 : 0);

        return (int) round(($completedSteps / 3) * 100);
    }
}
