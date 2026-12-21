<?php

namespace App\Modules\Grade;

use Illuminate\Database\Eloquent\Collection;

class GradeRepository
{
    public function create(array $data): Grade
    {
        return Grade::create([
            'name' => $data['name'],
            'slug' => $data['slug'],
            'order_index' => $data['order_index'],
        ]);
    }

    public function findAll(): Collection
    {
        return Grade::orderBy('order_index')
            ->orderBy('id')
            ->get();
    }

    public function findById(int $gradeId): ?Grade
    {
        return Grade::find($gradeId);
    }

    public function findByName(string $name, ?int $excludeId = null): ?Grade
    {
        $query = Grade::where('name', $name);

        if ($excludeId !== null) {
            $query->where('id', '!=', $excludeId);
        }

        return $query->first();
    }

    public function findBySlug(string $slug, ?int $excludeId = null): ?Grade
    {
        $query = Grade::where('slug', $slug);

        if ($excludeId !== null) {
            $query->where('id', '!=', $excludeId);
        }

        return $query->first();
    }

    public function getMaxOrderIndex(): int
    {
        return (int) (Grade::max('order_index') ?? 0);
    }

    public function hasTopics(Grade $grade): bool
    {
        return $grade->topics()->exists();
    }

    public function update(Grade $grade, array $updateData): Grade
    {
        $grade->update($updateData);

        return $grade;
    }

    public function delete(Grade $grade): void
    {
        $grade->delete();
    }
}
