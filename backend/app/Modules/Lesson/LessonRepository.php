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

    public function findAll(?int $topicId = null, ?bool $isPublished = null, bool $summaryOnly = true): Collection
    {
        $query = Lesson::query();

        if ($summaryOnly) {
            $query->select(self::SUMMARY_COLUMNS);
        }

        if ($isPublished !== null) {
            $query->where('is_published', $isPublished);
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
