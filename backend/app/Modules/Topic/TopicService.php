<?php

namespace App\Modules\Topic;

use App\Constants\TopicMessages;
use App\Modules\Grade\GradeService;
use App\Utils\ApiException;
use App\Utils\SlugHelper;

class TopicService
{
    public function __construct(
        private readonly TopicRepository $topicRepository,
        private readonly GradeService $gradeService,
    ) {}

    public function create(
        int $gradeId,
        string $name,
        ?string $description = null,
        ?array $highlights = null,
        ?int $orderIndex = null,
    ): Topic {
        $this->gradeService->getById($gradeId);

        $cleanName = trim($name);
        $slug = SlugHelper::generate($cleanName, TopicMessages::INVALID_NAME);

        if ($this->topicRepository->findByNameInGrade($gradeId, $cleanName) !== null) {
            throw new ApiException(409, TopicMessages::NAME_EXISTS);
        }

        if ($this->topicRepository->findBySlugInGrade($gradeId, $slug) !== null) {
            throw new ApiException(409, TopicMessages::SLUG_EXISTS);
        }

        $cleanDescription = $this->normalizeDescription($description);
        $cleanHighlights = $this->normalizeHighlights($highlights);
        $resolvedOrderIndex = $orderIndex ?? ($this->topicRepository->getMaxOrderIndexByGrade($gradeId) + 1);

        return $this->topicRepository->create([
            'grade_id' => $gradeId,
            'name' => $cleanName,
            'slug' => $slug,
            'description' => $cleanDescription,
            'highlights' => $cleanHighlights,
            'order_index' => $resolvedOrderIndex,
        ]);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function getAll(?int $gradeId = null, ?string $search = null, bool $isAdmin = false): array
    {
        if ($gradeId !== null) {
            $this->gradeService->getById($gradeId);
        }

        $cleanSearch = $search !== null ? trim($search) : null;
        if ($cleanSearch === '') {
            $cleanSearch = null;
        }

        $topics = $this->topicRepository->findAll($gradeId, $cleanSearch, $isAdmin);
        $formatted = [];

        foreach ($topics as $topic) {
            $formatted[] = $this->formatTopicWithMeta($topic, $isAdmin);
        }

        return $formatted;
    }

    public function getById(int $topicId): Topic
    {
        $topic = $this->topicRepository->findById($topicId);

        if (! $topic) {
            throw new ApiException(404, TopicMessages::NOT_FOUND);
        }

        return $topic;
    }

    /**
     * @return array<string, mixed>
     */
    public function getDetailById(int $topicId, bool $isAdmin = false): array
    {
        $topic = $this->topicRepository->findByIdWithCounts($topicId, $isAdmin);

        if (! $topic) {
            throw new ApiException(404, TopicMessages::NOT_FOUND);
        }

        return $this->formatTopicWithMeta($topic, $isAdmin);
    }

    private function formatTopicWithMeta(Topic $topic, bool $isAdmin): array
    {
        $payload = [
            'id' => (int) $topic->id,
            'grade_id' => (int) $topic->grade_id,
            'name' => (string) $topic->name,
            'slug' => (string) $topic->slug,
            'description' => $topic->description,
            'highlights' => $topic->highlights,
            'order_index' => (int) $topic->order_index,
            'lessons_count' => (int) ($topic->lessons_count ?? 0),
            'created_at' => $topic->created_at?->toJSON(),
            'updated_at' => $topic->updated_at?->toJSON(),
        ];

        if ($isAdmin) {
            $payload['published_lessons_count'] = (int) ($topic->published_lessons_count ?? 0);
        }

        if ($topic->relationLoaded('grade') && $topic->grade !== null) {
            $payload['grade'] = [
                'id' => (int) $topic->grade->id,
                'name' => (string) $topic->grade->name,
                'slug' => (string) $topic->grade->slug,
            ];
        }

        return $payload;
    }

    public function update(int $topicId, array $data): Topic
    {
        $topic = $this->getById($topicId);
        $updateData = [];

        $gradeChanged = false;
        $targetGradeId = $topic->grade_id;

        if (array_key_exists('grade_id', $data)) {
            $requestedGradeId = (int) $data['grade_id'];

            if ($requestedGradeId !== $topic->grade_id) {
                $this->gradeService->getById($requestedGradeId);
                $gradeChanged = true;
                $targetGradeId = $requestedGradeId;
                $updateData['grade_id'] = $targetGradeId;
            }
        }

        $nameChanged = false;
        $targetName = $topic->name;
        $targetSlug = $topic->slug;

        if (array_key_exists('name', $data)) {
            $cleanName = trim((string) $data['name']);

            if ($cleanName !== $topic->name) {
                $slug = SlugHelper::generate($cleanName, TopicMessages::INVALID_NAME);

                $nameChanged = true;
                $targetName = $cleanName;
                $targetSlug = $slug;
                $updateData['name'] = $cleanName;
                $updateData['slug'] = $slug;
            }
        }

        if ($gradeChanged || $nameChanged) {
            if ($this->topicRepository->findByNameInGrade($targetGradeId, $targetName, $topic->id) !== null) {
                throw new ApiException(409, TopicMessages::NAME_EXISTS);
            }

            if ($this->topicRepository->findBySlugInGrade($targetGradeId, $targetSlug, $topic->id) !== null) {
                throw new ApiException(409, TopicMessages::SLUG_EXISTS);
            }
        }

        if (array_key_exists('description', $data)) {
            $updateData['description'] = $this->normalizeDescription(
                $data['description'] !== null ? (string) $data['description'] : null
            );
        }

        if (array_key_exists('highlights', $data)) {
            if ($data['highlights'] !== null && ! is_array($data['highlights'])) {
                throw new ApiException(422, TopicMessages::INVALID_HIGHLIGHTS);
            }

            $updateData['highlights'] = $this->normalizeHighlights($data['highlights']);
        }

        if (array_key_exists('order_index', $data)) {
            $updateData['order_index'] = (int) $data['order_index'];
        } elseif ($gradeChanged) {
            $updateData['order_index'] = $this->topicRepository->getMaxOrderIndexByGrade($targetGradeId) + 1;
        }

        if (empty($updateData)) {
            return $topic;
        }

        return $this->topicRepository->update($topic, $updateData);
    }

    public function delete(int $topicId): void
    {
        $topic = $this->getById($topicId);

        if ($this->topicRepository->hasLessons($topic)) {
            throw new ApiException(409, TopicMessages::HAS_LESSONS);
        }

        $this->topicRepository->delete($topic);
    }

    private function normalizeDescription(?string $description): ?string
    {
        if ($description === null) {
            return null;
        }

        $cleanDescription = trim($description);

        return $cleanDescription === '' ? null : $cleanDescription;
    }

    private function normalizeHighlights(?array $highlights): ?array
    {
        if ($highlights === null) {
            return null;
        }

        $normalized = [];

        foreach ($highlights as $item) {
            if (! is_string($item)) {
                throw new ApiException(422, TopicMessages::INVALID_HIGHLIGHTS);
            }

            $cleanItem = trim($item);

            if ($cleanItem === '') {
                throw new ApiException(422, TopicMessages::INVALID_HIGHLIGHTS);
            }

            $normalized[] = $cleanItem;
        }

        return $normalized;
    }
}
