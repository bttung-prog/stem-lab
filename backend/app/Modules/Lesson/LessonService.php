<?php

namespace App\Modules\Lesson;

use App\Constants\CommonMessages;
use App\Constants\LessonMessages;
use App\Modules\Topic\TopicService;
use App\Utils\ApiException;
use App\Utils\SlugHelper;
use Illuminate\Database\Eloquent\Collection;

class LessonService
{
    public function __construct(
        private readonly LessonRepository $lessonRepository,
        private readonly TopicService $topicService,
    ) {}

    public function create(
        int $topicId,
        string $title,
        ?string $description = null,
        ?string $thumbnail = null,
        ?array $objectives = null,
        ?array $theoryContent = null,
        ?array $toolsMaterials = null,
        ?array $activities = null,
        bool $isPublished = false,
        ?int $orderIndex = null,
    ): Lesson {
        $this->topicService->getById($topicId);

        $cleanTitle = trim($title);
        $slug = SlugHelper::generate($cleanTitle, LessonMessages::INVALID_TITLE);

        if ($this->lessonRepository->findByTitleInTopic($topicId, $cleanTitle) !== null) {
            throw new ApiException(409, LessonMessages::TITLE_EXISTS);
        }

        if ($this->lessonRepository->findBySlug($slug) !== null) {
            throw new ApiException(409, LessonMessages::SLUG_EXISTS);
        }

        $cleanDescription = $this->normalizeNullableString($description);
        $cleanThumbnail = $this->normalizeNullableString($thumbnail);
        $cleanObjectives = $this->normalizeStringList($objectives, LessonMessages::INVALID_OBJECTIVES);
        $cleanTheoryContent = $this->normalizeTheoryContent($theoryContent);
        $cleanToolsMaterials = $this->normalizeStringList($toolsMaterials, LessonMessages::INVALID_TOOLS_MATERIALS);
        $cleanActivities = $this->normalizeActivities($activities);
        $resolvedOrderIndex = $orderIndex ?? ($this->lessonRepository->getMaxOrderIndexByTopic($topicId) + 1);

        return $this->lessonRepository->create([
            'topic_id' => $topicId,
            'title' => $cleanTitle,
            'slug' => $slug,
            'description' => $cleanDescription,
            'thumbnail' => $cleanThumbnail,
            'objectives' => $cleanObjectives,
            'theory_content' => $cleanTheoryContent,
            'tools_materials' => $cleanToolsMaterials,
            'activities' => $cleanActivities,
            'is_published' => $isPublished,
            'order_index' => $resolvedOrderIndex,
        ]);
    }

    public function getAll(?int $topicId = null, ?bool $isPublished = null, bool $isAdmin = false): Collection
    {
        if (! $isAdmin && $isPublished === false) {
            throw new ApiException(403, CommonMessages::FORBIDDEN_DEFAULT);
        }

        $effectivePublished = $isAdmin ? $isPublished : true;

        if ($topicId !== null) {
            $this->topicService->getById($topicId);
        }

        return $this->lessonRepository->findAll($topicId, $effectivePublished, true);
    }

    public function getById(int $lessonId, bool $isAdmin = false): Lesson
    {
        $lesson = $this->lessonRepository->findById($lessonId);

        if (! $lesson || (! $isAdmin && ! $lesson->is_published)) {
            throw new ApiException(404, LessonMessages::NOT_FOUND);
        }

        return $lesson;
    }

    public function getBySlug(string $slug, bool $isAdmin = false): Lesson
    {
        $cleanSlug = trim($slug);
        $lesson = $this->lessonRepository->findBySlug($cleanSlug);

        if (! $lesson || (! $isAdmin && ! $lesson->is_published)) {
            throw new ApiException(404, LessonMessages::NOT_FOUND);
        }

        return $lesson;
    }

    public function update(int $lessonId, array $data): Lesson
    {
        $lesson = $this->getById($lessonId, isAdmin: true);
        $updateData = [];

        $topicChanged = false;
        $targetTopicId = $lesson->topic_id;

        if (array_key_exists('topic_id', $data)) {
            $requestedTopicId = (int) $data['topic_id'];

            if ($requestedTopicId !== $lesson->topic_id) {
                $this->topicService->getById($requestedTopicId);
                $topicChanged = true;
                $targetTopicId = $requestedTopicId;
                $updateData['topic_id'] = $targetTopicId;
            }
        }

        $titleChanged = false;
        $targetTitle = $lesson->title;
        $targetSlug = $lesson->slug;

        if (array_key_exists('title', $data)) {
            $cleanTitle = trim((string) $data['title']);
            $slug = SlugHelper::generate($cleanTitle, LessonMessages::INVALID_TITLE);

            $titleChanged = true;
            $targetTitle = $cleanTitle;
            $targetSlug = $slug;
            $updateData['title'] = $cleanTitle;
            $updateData['slug'] = $slug;
        }

        if ($topicChanged || $titleChanged) {
            if ($this->lessonRepository->findByTitleInTopic($targetTopicId, $targetTitle, $lesson->id) !== null) {
                throw new ApiException(409, LessonMessages::TITLE_EXISTS);
            }
        }

        if ($titleChanged) {
            if ($this->lessonRepository->findBySlug($targetSlug, $lesson->id) !== null) {
                throw new ApiException(409, LessonMessages::SLUG_EXISTS);
            }
        }

        if (array_key_exists('description', $data)) {
            $updateData['description'] = $this->normalizeNullableString(
                $data['description'] !== null ? (string) $data['description'] : null
            );
        }

        if (array_key_exists('thumbnail', $data)) {
            $updateData['thumbnail'] = $this->normalizeNullableString(
                $data['thumbnail'] !== null ? (string) $data['thumbnail'] : null
            );
        }

        if (array_key_exists('objectives', $data)) {
            if ($data['objectives'] !== null && ! is_array($data['objectives'])) {
                throw new ApiException(422, LessonMessages::INVALID_OBJECTIVES);
            }

            $updateData['objectives'] = $this->normalizeStringList($data['objectives'], LessonMessages::INVALID_OBJECTIVES);
        }

        if (array_key_exists('theory_content', $data)) {
            if ($data['theory_content'] !== null && ! is_array($data['theory_content'])) {
                throw new ApiException(422, LessonMessages::INVALID_THEORY_CONTENT);
            }

            $updateData['theory_content'] = $this->normalizeTheoryContent($data['theory_content']);
        }

        if (array_key_exists('tools_materials', $data)) {
            if ($data['tools_materials'] !== null && ! is_array($data['tools_materials'])) {
                throw new ApiException(422, LessonMessages::INVALID_TOOLS_MATERIALS);
            }

            $updateData['tools_materials'] = $this->normalizeStringList($data['tools_materials'], LessonMessages::INVALID_TOOLS_MATERIALS);
        }

        if (array_key_exists('activities', $data)) {
            if ($data['activities'] !== null && ! is_array($data['activities'])) {
                throw new ApiException(422, LessonMessages::INVALID_ACTIVITIES);
            }

            $updateData['activities'] = $this->normalizeActivities($data['activities']);
        }

        if (array_key_exists('is_published', $data)) {
            $updateData['is_published'] = filter_var($data['is_published'], FILTER_VALIDATE_BOOLEAN);
        }

        if (array_key_exists('order_index', $data)) {
            $updateData['order_index'] = (int) $data['order_index'];
        } elseif ($topicChanged) {
            $updateData['order_index'] = $this->lessonRepository->getMaxOrderIndexByTopic($targetTopicId) + 1;
        }

        if (empty($updateData)) {
            return $lesson;
        }

        return $this->lessonRepository->update($lesson, $updateData);
    }

    public function delete(int $lessonId): void
    {
        $lesson = $this->getById($lessonId, isAdmin: true);

        if ($this->lessonRepository->hasQuestions($lesson)) {
            throw new ApiException(409, LessonMessages::HAS_QUESTIONS);
        }

        if ($this->lessonRepository->hasQuizAttempts($lesson)) {
            throw new ApiException(409, LessonMessages::HAS_QUIZ_ATTEMPTS);
        }

        if ($this->lessonRepository->hasLessonProgress($lesson)) {
            throw new ApiException(409, LessonMessages::HAS_PROGRESS);
        }

        $this->lessonRepository->delete($lesson);
    }

    private function normalizeNullableString(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $clean = trim($value);

        return $clean === '' ? null : $clean;
    }

    private function normalizeStringList(?array $items, string $invalidMessage): ?array
    {
        if ($items === null) {
            return null;
        }

        if (! array_is_list($items)) {
            throw new ApiException(422, $invalidMessage);
        }

        $normalized = [];

        foreach ($items as $item) {
            if (! is_string($item)) {
                throw new ApiException(422, $invalidMessage);
            }

            $cleanItem = trim($item);

            if ($cleanItem === '') {
                throw new ApiException(422, $invalidMessage);
            }

            $normalized[] = $cleanItem;
        }

        return $normalized;
    }

    private function normalizeTheoryContent(?array $sections): ?array
    {
        if ($sections === null) {
            return null;
        }

        if (! array_is_list($sections)) {
            throw new ApiException(422, LessonMessages::INVALID_THEORY_CONTENT);
        }

        $normalized = [];

        foreach ($sections as $section) {
            if (! is_array($section)) {
                throw new ApiException(422, LessonMessages::INVALID_THEORY_CONTENT);
            }

            $heading = $section['heading'] ?? null;
            $body = $section['body'] ?? null;

            if (! is_string($heading) || ! is_string($body)) {
                throw new ApiException(422, LessonMessages::INVALID_THEORY_CONTENT);
            }

            $cleanHeading = trim($heading);
            $cleanBody = trim($body);

            if ($cleanHeading === '' || $cleanBody === '') {
                throw new ApiException(422, LessonMessages::INVALID_THEORY_CONTENT);
            }

            $normalized[] = [
                'heading' => $cleanHeading,
                'body' => $cleanBody,
            ];
        }

        return $normalized;
    }

    private function normalizeActivities(?array $activities): ?array
    {
        if ($activities === null) {
            return null;
        }

        if (! array_is_list($activities)) {
            throw new ApiException(422, LessonMessages::INVALID_ACTIVITIES);
        }

        $normalized = [];

        foreach ($activities as $activity) {
            if (! is_array($activity)) {
                throw new ApiException(422, LessonMessages::INVALID_ACTIVITIES);
            }

            $title = $activity['title'] ?? null;

            if (! is_string($title)) {
                throw new ApiException(422, LessonMessages::INVALID_ACTIVITIES);
            }

            $cleanTitle = trim($title);

            if ($cleanTitle === '') {
                throw new ApiException(422, LessonMessages::INVALID_ACTIVITIES);
            }

            $description = $activity['description'] ?? null;

            if ($description !== null && ! is_string($description)) {
                throw new ApiException(422, LessonMessages::INVALID_ACTIVITIES);
            }

            $simulationKey = $activity['simulation_key'] ?? null;

            if ($simulationKey !== null && ! is_string($simulationKey)) {
                throw new ApiException(422, LessonMessages::INVALID_ACTIVITIES);
            }

            $normalized[] = [
                'title' => $cleanTitle,
                'description' => $this->normalizeNullableString($description),
                'simulation_key' => $this->normalizeNullableString($simulationKey),
            ];
        }

        return $normalized;
    }
}
