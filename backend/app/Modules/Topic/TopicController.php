<?php

namespace App\Modules\Topic;

use App\Constants\Roles;
use App\Constants\TopicMessages;
use App\Utils\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class TopicController
{
    public function __construct(
        private readonly TopicService $topicService,
    ) {}

    public function create(Request $request): JsonResponse
    {
        $orderIndex = $request->input('order_index') !== null
            ? (int) $request->input('order_index')
            : null;

        $topic = $this->topicService->create(
            gradeId: (int) $request->input('grade_id'),
            name: (string) $request->input('name'),
            description: $request->input('description'),
            highlights: $request->input('highlights'),
            orderIndex: $orderIndex,
        );

        return ApiResponse::created(
            data: $topic,
            message: TopicMessages::CREATE_SUCCESS,
        );
    }

    public function getAll(Request $request): JsonResponse
    {
        $gradeId = $request->query('grade_id');
        $resolvedGradeId = $gradeId !== null && $gradeId !== '' ? (int) $gradeId : null;

        $rawSearch = $request->query('search');
        $search = is_string($rawSearch) && trim($rawSearch) !== '' ? trim($rawSearch) : null;

        $topics = $this->topicService->getAll(
            gradeId: $resolvedGradeId,
            search: $search,
            isAdmin: $this->isAdmin($request),
        );

        return ApiResponse::success(
            data: $topics,
            message: TopicMessages::GET_LIST_SUCCESS,
        );
    }

    public function getById(Request $request, int $id): JsonResponse
    {
        $topic = $this->topicService->getDetailById(
            topicId: $id,
            isAdmin: $this->isAdmin($request),
        );

        return ApiResponse::success(
            data: $topic,
            message: TopicMessages::GET_DETAIL_SUCCESS,
        );
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $topic = $this->topicService->update(
            topicId: $id,
            data: $request->all(),
        );

        return ApiResponse::success(
            data: $topic,
            message: TopicMessages::UPDATE_SUCCESS,
        );
    }

    public function delete(int $id): JsonResponse
    {
        $this->topicService->delete($id);

        return ApiResponse::success(
            message: TopicMessages::DELETE_SUCCESS,
        );
    }

    private function isAdmin(Request $request): bool
    {
        $user = $request->user();

        return $user !== null && ($user->role ?? null) === Roles::ADMIN;
    }
}
