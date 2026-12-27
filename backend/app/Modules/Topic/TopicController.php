<?php

namespace App\Modules\Topic;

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
        $orderIndex = $request->has('order_index') && $request->input('order_index') !== null
            ? (int) $request->input('order_index')
            : null;

        $description = $request->has('description') && $request->input('description') !== null
            ? (string) $request->input('description')
            : null;

        $highlights = $request->has('highlights') && $request->input('highlights') !== null
            ? (array) $request->input('highlights')
            : null;

        $topic = $this->topicService->create(
            gradeId: (int) $request->input('grade_id'),
            name: (string) $request->input('name'),
            description: $description,
            highlights: $highlights,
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
        $resolvedGradeId = $gradeId !== null ? (int) $gradeId : null;

        $topics = $this->topicService->getAll($resolvedGradeId);

        return ApiResponse::success(
            data: $topics,
            message: TopicMessages::GET_LIST_SUCCESS,
        );
    }

    public function getById(int $id): JsonResponse
    {
        $topic = $this->topicService->getById($id);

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
}
