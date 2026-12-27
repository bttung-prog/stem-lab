<?php

namespace App\Modules\LessonProgress;

use Illuminate\Database\Eloquent\Collection;

class LessonProgressRepository
{
    public function create(array $data): LessonProgress
    {
        return LessonProgress::create([
            'user_id' => $data['user_id'],
            'lesson_id' => $data['lesson_id'],
            'theory_read' => $data['theory_read'],
            'simulation_completed' => $data['simulation_completed'],
            'quiz_completed' => $data['quiz_completed'],
            'completed_at' => $data['completed_at'],
        ]);
    }

    public function findByUserAndLesson(int $userId, int $lessonId, bool $lockForUpdate = false): ?LessonProgress
    {
        $query = LessonProgress::query()
            ->where('user_id', $userId)
            ->where('lesson_id', $lessonId);

        if ($lockForUpdate) {
            $query->lockForUpdate();
        }

        return $query->first();
    }

    public function findByUser(
        int $userId,
        ?int $gradeId = null,
        ?int $topicId = null,
        ?bool $completed = null,
        bool $onlyPublished = true,
    ): Collection {
        $query = LessonProgress::query()
            ->select('lesson_progress.*')
            ->join('lessons', 'lessons.id', '=', 'lesson_progress.lesson_id')
            ->join('topics', 'topics.id', '=', 'lessons.topic_id')
            ->where('lesson_progress.user_id', $userId)
            ->with(['lesson:id,topic_id,title,slug,thumbnail,order_index']);

        if ($onlyPublished) {
            $query->where('lessons.is_published', true);
        }

        if ($gradeId !== null) {
            $query->where('topics.grade_id', $gradeId);
        }

        if ($topicId !== null) {
            $query->where('lessons.topic_id', $topicId);
        }

        if ($completed === true) {
            $query->whereNotNull('lesson_progress.completed_at');
        } elseif ($completed === false) {
            $query->whereNull('lesson_progress.completed_at');
        }

        return $query
            ->orderBy('topics.grade_id')
            ->orderBy('topics.order_index')
            ->orderBy('lessons.order_index')
            ->orderBy('lessons.id')
            ->get();
    }

    public function update(LessonProgress $progress, array $updateData): LessonProgress
    {
        $progress->update($updateData);

        return $progress;
    }
}
