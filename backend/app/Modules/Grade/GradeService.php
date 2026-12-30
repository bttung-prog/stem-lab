<?php

namespace App\Modules\Grade;

use App\Constants\GradeMessages;
use App\Utils\ApiException;
use App\Utils\SlugHelper;

class GradeService
{
    public function __construct(
        private readonly GradeRepository $gradeRepository,
    ) {}

    public function create(string $name, ?int $orderIndex = null): Grade
    {
        $cleanName = trim($name);
        $slug = SlugHelper::generate($cleanName, GradeMessages::INVALID_NAME);

        if ($this->gradeRepository->findByName($cleanName) !== null) {
            throw new ApiException(409, GradeMessages::NAME_EXISTS);
        }

        if ($this->gradeRepository->findBySlug($slug) !== null) {
            throw new ApiException(409, GradeMessages::SLUG_EXISTS);
        }

        $resolvedOrderIndex = $orderIndex ?? ($this->gradeRepository->getMaxOrderIndex() + 1);

        return $this->gradeRepository->create([
            'name' => $cleanName,
            'slug' => $slug,
            'order_index' => $resolvedOrderIndex,
        ]);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function getAll(bool $isAdmin = false): array
    {
        $grades = $this->gradeRepository->findAll($isAdmin);
        $formatted = [];

        foreach ($grades as $grade) {
            $formatted[] = $this->formatGradeWithCounts($grade, $isAdmin);
        }

        return $formatted;
    }

    public function getById(int $gradeId): Grade
    {
        $grade = $this->gradeRepository->findById($gradeId);

        if (! $grade) {
            throw new ApiException(404, GradeMessages::NOT_FOUND);
        }

        return $grade;
    }

    /**
     * @return array<string, mixed>
     */
    public function getDetailById(int $gradeId, bool $isAdmin = false): array
    {
        $grade = $this->gradeRepository->findByIdWithCounts($gradeId, $isAdmin);

        if (! $grade) {
            throw new ApiException(404, GradeMessages::NOT_FOUND);
        }

        return $this->formatGradeWithCounts($grade, $isAdmin);
    }

    private function formatGradeWithCounts(Grade $grade, bool $isAdmin): array
    {
        $payload = [
            'id' => (int) $grade->id,
            'name' => (string) $grade->name,
            'slug' => (string) $grade->slug,
            'order_index' => (int) $grade->order_index,
            'topics_count' => (int) ($grade->topics_count ?? 0),
            'lessons_count' => (int) ($grade->lessons_count ?? 0),
            'created_at' => $grade->created_at?->toJSON(),
            'updated_at' => $grade->updated_at?->toJSON(),
        ];

        if ($isAdmin) {
            $payload['published_lessons_count'] = (int) ($grade->published_lessons_count ?? 0);
        }

        return $payload;
    }

    public function update(int $gradeId, array $data): Grade
    {
        $grade = $this->getById($gradeId);
        $updateData = [];

        if (array_key_exists('name', $data)) {
            $cleanName = trim((string) $data['name']);
            $slug = SlugHelper::generate($cleanName, GradeMessages::INVALID_NAME);

            if ($this->gradeRepository->findByName($cleanName, $grade->id) !== null) {
                throw new ApiException(409, GradeMessages::NAME_EXISTS);
            }

            if ($this->gradeRepository->findBySlug($slug, $grade->id) !== null) {
                throw new ApiException(409, GradeMessages::SLUG_EXISTS);
            }

            $updateData['name'] = $cleanName;
            $updateData['slug'] = $slug;
        }

        if (array_key_exists('order_index', $data)) {
            $updateData['order_index'] = (int) $data['order_index'];
        }

        if (empty($updateData)) {
            return $grade;
        }

        return $this->gradeRepository->update($grade, $updateData);
    }

    public function delete(int $gradeId): void
    {
        $grade = $this->getById($gradeId);

        if ($this->gradeRepository->hasTopics($grade)) {
            throw new ApiException(409, GradeMessages::HAS_TOPICS);
        }

        $this->gradeRepository->delete($grade);
    }
}
