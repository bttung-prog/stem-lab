<?php

namespace App\Modules\Lesson;

use App\Constants\LessonMessages;
use App\Constants\Roles;
use App\Utils\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class LessonController
{
    public function __construct(
        private readonly LessonService $lessonService,
    ) {}

    public function create(Request $request): JsonResponse
    {
        $isPublished = $request->has('is_published')
            ? filter_var($request->input('is_published'), FILTER_VALIDATE_BOOLEAN)
            : false;

        $orderIndex = $request->input('order_index') !== null
            ? (int) $request->input('order_index')
            : null;

        $lesson = $this->lessonService->create(
            topicId: (int) $request->input('topic_id'),
            title: (string) $request->input('title'),
            description: $request->input('description'),
            thumbnail: $request->input('thumbnail'),
            objectives: $request->input('objectives'),
            theoryContent: $request->input('theory_content'),
            toolsMaterials: $request->input('tools_materials'),
            activities: $request->input('activities'),
            isPublished: $isPublished,
            orderIndex: $orderIndex,
        );

        return ApiResponse::created(
            data: $lesson,
            message: LessonMessages::CREATE_SUCCESS,
        );
    }

    public function getAll(Request $request): JsonResponse
    {
        $gradeId = $request->query('grade_id');
        $resolvedGradeId = $gradeId !== null && $gradeId !== '' ? (int) $gradeId : null;

        $topicId = $request->query('topic_id');
        $resolvedTopicId = $topicId !== null && $topicId !== '' ? (int) $topicId : null;

        $rawIsPublished = $request->query('is_published');
        $resolvedIsPublished = $rawIsPublished !== null && $rawIsPublished !== ''
            ? filter_var($rawIsPublished, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE)
            : null;

        $rawSearch = $request->query('search');
        $search = is_string($rawSearch) && trim($rawSearch) !== '' ? trim($rawSearch) : null;

        $lessons = $this->lessonService->getAll(
            topicId: $resolvedTopicId,
            isPublished: $resolvedIsPublished,
            isAdmin: $this->isAdmin($request),
            gradeId: $resolvedGradeId,
            search: $search,
        );

        return ApiResponse::success(
            data: $lessons,
            message: LessonMessages::GET_LIST_SUCCESS,
        );
    }

    public function getStats(int $id): JsonResponse
    {
        $stats = $this->lessonService->getStats($id);

        return ApiResponse::success(
            data: $stats,
            message: LessonMessages::GET_STATS_SUCCESS,
        );
    }

    public function getById(Request $request, int $id): JsonResponse
    {
        $lesson = $this->lessonService->getById(
            lessonId: $id,
            isAdmin: $this->isAdmin($request),
        );

        return ApiResponse::success(
            data: $lesson,
            message: LessonMessages::GET_DETAIL_SUCCESS,
        );
    }

    public function getBySlug(Request $request, string $slug): JsonResponse
    {
        $lesson = $this->lessonService->getBySlug(
            slug: $slug,
            isAdmin: $this->isAdmin($request),
        );

        return ApiResponse::success(
            data: $lesson,
            message: LessonMessages::GET_DETAIL_SUCCESS,
        );
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $lesson = $this->lessonService->update(
            lessonId: $id,
            data: $request->all(),
        );

        return ApiResponse::success(
            data: $lesson,
            message: LessonMessages::UPDATE_SUCCESS,
        );
    }

    public function delete(int $id): JsonResponse
    {
        $this->lessonService->delete($id);

        return ApiResponse::success(
            message: LessonMessages::DELETE_SUCCESS,
        );
    }

    private function isAdmin(Request $request): bool
    {
        $user = $request->user();

        return $user !== null && ($user->role ?? null) === Roles::ADMIN;
    }
}
