<?php

namespace App\Modules\Topic;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class TopicRepository
{
    public function create(array $data): Topic
    {
        return Topic::create([
            'grade_id' => $data['grade_id'],
            'name' => $data['name'],
            'slug' => $data['slug'],
            'description' => $data['description'],
            'highlights' => $data['highlights'],
            'order_index' => $data['order_index'],
        ]);
    }

    public function findAll(?int $gradeId = null, ?string $search = null, bool $isAdmin = false): Collection
    {
        $query = Topic::query()
            ->with(['grade:id,name,slug']);

        $this->applyCounts($query, $isAdmin);

        if ($search !== null) {
            $query->where('name', 'like', '%'.$search.'%');
        }

        if ($gradeId !== null) {
            return $query
                ->where('grade_id', $gradeId)
                ->orderBy('order_index')
                ->orderBy('id')
                ->get();
        }

        return $query
            ->orderBy('grade_id')
            ->orderBy('order_index')
            ->orderBy('id')
            ->get();
    }

    public function findById(int $topicId): ?Topic
    {
        return Topic::find($topicId);
    }

    public function findByIdWithCounts(int $topicId, bool $isAdmin = false): ?Topic
    {
        $query = Topic::query()
            ->with(['grade:id,name,slug']);

        $this->applyCounts($query, $isAdmin);

        return $query->find($topicId);
    }

    private function applyCounts(Builder $query, bool $isAdmin): void
    {
        if ($isAdmin) {
            $query->withCount([
                'lessons',
                'lessons as published_lessons_count' => static fn ($lessonQuery) => $lessonQuery->where('is_published', true),
            ]);

            return;
        }

        $query->withCount([
            'lessons' => static fn ($lessonQuery) => $lessonQuery->where('is_published', true),
        ]);
    }

    public function findByNameInGrade(int $gradeId, string $name, ?int $excludeId = null): ?Topic
    {
        $query = Topic::where('grade_id', $gradeId)
            ->where('name', $name);

        if ($excludeId !== null) {
            $query->where('id', '!=', $excludeId);
        }

        return $query->first();
    }

    public function findBySlugInGrade(int $gradeId, string $slug, ?int $excludeId = null): ?Topic
    {
        $query = Topic::where('grade_id', $gradeId)
            ->where('slug', $slug);

        if ($excludeId !== null) {
            $query->where('id', '!=', $excludeId);
        }

        return $query->first();
    }

    public function getMaxOrderIndexByGrade(int $gradeId): int
    {
        return (int) (Topic::where('grade_id', $gradeId)->max('order_index') ?? 0);
    }

    public function hasLessons(Topic $topic): bool
    {
        return $topic->lessons()->exists();
    }

    public function update(Topic $topic, array $updateData): Topic
    {
        $topic->update($updateData);

        return $topic;
    }

    public function delete(Topic $topic): void
    {
        $topic->delete();
    }
}
