<?php

namespace App\Modules\Grade;

use App\Constants\GradeMessages;
use App\Utils\ApiException;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;

class GradeService
{
    public function __construct(
        private readonly GradeRepository $gradeRepository,
    ) {}

    public function create(string $name, ?int $orderIndex = null): Grade
    {
        $cleanName = trim($name);
        $slug = $this->generateSlug($cleanName);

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

    public function getAll(): Collection
    {
        return $this->gradeRepository->findAll();
    }

    public function getById(int $gradeId): Grade
    {
        $grade = $this->gradeRepository->findById($gradeId);

        if (!$grade) {
            throw new ApiException(404, GradeMessages::NOT_FOUND);
        }

        return $grade;
    }

    public function update(int $gradeId, array $data): Grade
    {
        $grade = $this->getById($gradeId);
        $updateData = [];

        if (array_key_exists('name', $data)) {
            $cleanName = trim((string) $data['name']);
            $slug = $this->generateSlug($cleanName);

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

    private function generateSlug(string $name): string
    {
        $slug = Str::slug($name);

        if ($slug === '') {
            throw new ApiException(422, GradeMessages::INVALID_NAME);
        }

        return $slug;
    }
}
