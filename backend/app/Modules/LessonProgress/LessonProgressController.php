<?php

namespace App\Modules\LessonProgress;

use App\Constants\LessonProgressMessages;
use App\Utils\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class LessonProgressController
{
    public function __construct(
        private readonly LessonProgressService $lessonProgressService,
    ) {}

    public function getMyProgress(Request $request): JsonResponse
    {
        $userId = (int) $request->user()->sub;
        [$gradeId, $topicId, $completed] = $this->extractListFilters($request);

        $progress = $this->lessonProgressService->getByUser(
            userId: $userId,
            gradeId: $gradeId,
            topicId: $topicId,
            completed: $completed,
            includeUnpublished: false,
        );

        return ApiResponse::success(
            data: $progress,
            message: LessonProgressMessages::GET_LIST_SUCCESS,
        );
    }

    public function getMyLessonProgress(Request $request, int $lessonId): JsonResponse
    {
        $userId = (int) $request->user()->sub;

        $progress = $this->lessonProgressService->getByUserAndLesson(
            userId: $userId,
            lessonId: $lessonId,
        );

        return ApiResponse::success(
            data: $progress,
            message: LessonProgressMessages::GET_DETAIL_SUCCESS,
        );
    }

    public function updateMyLessonProgress(Request $request, int $lessonId): JsonResponse
    {
        $userId = (int) $request->user()->sub;

        $progress = $this->lessonProgressService->updateProgress(
            userId: $userId,
            lessonId: $lessonId,
            data: $request->all(),
        );

        return ApiResponse::success(
            data: $progress,
            message: LessonProgressMessages::UPDATE_SUCCESS,
        );
    }

    public function getUserProgress(Request $request, int $userId): JsonResponse
    {
        [$gradeId, $topicId, $completed] = $this->extractListFilters($request);

        $progress = $this->lessonProgressService->getByUser(
            userId: $userId,
            gradeId: $gradeId,
            topicId: $topicId,
            completed: $completed,
            includeUnpublished: true,
        );

        return ApiResponse::success(
            data: $progress,
            message: LessonProgressMessages::GET_LIST_SUCCESS,
        );
    }

    /**
     * @return array{0: ?int, 1: ?int, 2: ?bool}
     */
    private function extractListFilters(Request $request): array
    {
        $rawGradeId = $request->query('grade_id');
        $gradeId = $rawGradeId !== null && $rawGradeId !== '' ? (int) $rawGradeId : null;

        $rawTopicId = $request->query('topic_id');
        $topicId = $rawTopicId !== null && $rawTopicId !== '' ? (int) $rawTopicId : null;

        $rawCompleted = $request->query('completed');
        $completed = $rawCompleted !== null && $rawCompleted !== ''
            ? filter_var($rawCompleted, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE)
            : null;

        return [$gradeId, $topicId, $completed];
    }
}
