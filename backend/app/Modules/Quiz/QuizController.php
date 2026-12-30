<?php

namespace App\Modules\Quiz;

use App\Constants\QuizMessages;
use App\Utils\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class QuizController
{
    public function __construct(
        private readonly QuizService $quizService,
    ) {}

    public function getQuizByLesson(int $lessonId): JsonResponse
    {
        $quiz = $this->quizService->getQuizByLesson($lessonId);

        return ApiResponse::success(
            data: $quiz,
            message: QuizMessages::GET_QUIZ_SUCCESS,
        );
    }

    public function submitQuiz(Request $request, int $lessonId): JsonResponse
    {
        $userId = (int) $request->user()->sub;

        $result = $this->quizService->submitQuiz(
            userId: $userId,
            lessonId: $lessonId,
            answers: $request->input('answers', []),
        );

        return ApiResponse::created(
            data: $result,
            message: QuizMessages::SUBMIT_SUCCESS,
        );
    }

    public function getMyAttempts(Request $request): JsonResponse
    {
        $userId = (int) $request->user()->sub;
        [$lessonId, $topicId, $gradeId, $page, $perPage] = $this->extractAttemptFilters($request);

        $result = $this->quizService->getAttemptsByUser(
            userId: $userId,
            lessonId: $lessonId,
            topicId: $topicId,
            gradeId: $gradeId,
            includeUnpublished: false,
            page: $page,
            perPage: $perPage,
        );

        return ApiResponse::success(
            data: $result['data'],
            message: QuizMessages::GET_ATTEMPTS_SUCCESS,
            meta: $result['meta'],
        );
    }

    public function getMyAttemptDetail(Request $request, int $attemptId): JsonResponse
    {
        $userId = (int) $request->user()->sub;

        $attempt = $this->quizService->getAttemptDetail(
            attemptId: $attemptId,
            userId: $userId,
            includeUnpublished: false,
        );

        return ApiResponse::success(
            data: $attempt,
            message: QuizMessages::GET_ATTEMPT_DETAIL_SUCCESS,
        );
    }

    public function getQuestionsByLesson(int $lessonId): JsonResponse
    {
        $questions = $this->quizService->getQuestionsByLesson($lessonId);

        return ApiResponse::success(
            data: $questions,
            message: QuizMessages::GET_QUESTIONS_SUCCESS,
        );
    }

    public function getQuestionById(int $id): JsonResponse
    {
        $question = $this->quizService->getQuestionById($id);

        return ApiResponse::success(
            data: $question,
            message: QuizMessages::GET_QUESTION_DETAIL_SUCCESS,
        );
    }

    public function createQuestion(Request $request): JsonResponse
    {
        $orderIndex = $request->input('order_index') !== null
            ? (int) $request->input('order_index')
            : null;

        $question = $this->quizService->createQuestion(
            lessonId: (int) $request->input('lesson_id'),
            content: (string) $request->input('content'),
            options: $request->input('options', []),
            explanation: $request->input('explanation'),
            orderIndex: $orderIndex,
        );

        return ApiResponse::created(
            data: $question,
            message: QuizMessages::CREATE_QUESTION_SUCCESS,
        );
    }

    public function createQuestionsBulk(Request $request, int $lessonId): JsonResponse
    {
        $questions = $this->quizService->createQuestionsBulk(
            lessonId: $lessonId,
            questions: $request->input('questions', []),
        );

        return ApiResponse::created(
            data: $questions,
            message: QuizMessages::CREATE_QUESTIONS_BULK_SUCCESS,
        );
    }

    public function updateQuestion(Request $request, int $id): JsonResponse
    {
        $question = $this->quizService->updateQuestion(
            questionId: $id,
            data: $request->all(),
        );

        return ApiResponse::success(
            data: $question,
            message: QuizMessages::UPDATE_QUESTION_SUCCESS,
        );
    }

    public function deleteQuestion(int $id): JsonResponse
    {
        $this->quizService->deleteQuestion($id);

        return ApiResponse::success(
            message: QuizMessages::DELETE_QUESTION_SUCCESS,
        );
    }

    public function getAllAttempts(Request $request): JsonResponse
    {
        [$lessonId, $topicId, $gradeId, $page, $perPage] = $this->extractAttemptFilters($request);

        $rawUserId = $request->query('user_id');
        $userId = $rawUserId !== null && $rawUserId !== '' ? (int) $rawUserId : null;

        $rawPassed = $request->query('passed');
        $passed = $rawPassed !== null && $rawPassed !== ''
            ? filter_var($rawPassed, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE)
            : null;

        $result = $this->quizService->getAllAttempts(
            userId: $userId,
            lessonId: $lessonId,
            topicId: $topicId,
            gradeId: $gradeId,
            passed: $passed,
            page: $page,
            perPage: $perPage,
        );

        return ApiResponse::success(
            data: $result['data'],
            message: QuizMessages::GET_ATTEMPTS_SUCCESS,
            meta: $result['meta'],
        );
    }

    public function getAttemptDetailById(int $attemptId): JsonResponse
    {
        $attempt = $this->quizService->getAttemptDetailById($attemptId);

        return ApiResponse::success(
            data: $attempt,
            message: QuizMessages::GET_ATTEMPT_DETAIL_SUCCESS,
        );
    }

    public function getUserAttempts(Request $request, int $userId): JsonResponse
    {
        [$lessonId, $topicId, $gradeId, $page, $perPage] = $this->extractAttemptFilters($request);

        $result = $this->quizService->getAttemptsByUser(
            userId: $userId,
            lessonId: $lessonId,
            topicId: $topicId,
            gradeId: $gradeId,
            includeUnpublished: true,
            page: $page,
            perPage: $perPage,
        );

        return ApiResponse::success(
            data: $result['data'],
            message: QuizMessages::GET_ATTEMPTS_SUCCESS,
            meta: $result['meta'],
        );
    }

    public function getUserAttemptDetail(int $userId, int $attemptId): JsonResponse
    {
        $attempt = $this->quizService->getAttemptDetail(
            attemptId: $attemptId,
            userId: $userId,
            includeUnpublished: true,
        );

        return ApiResponse::success(
            data: $attempt,
            message: QuizMessages::GET_ATTEMPT_DETAIL_SUCCESS,
        );
    }

    /**
     * @return array{0: ?int, 1: ?int, 2: ?int, 3: int, 4: int}
     */
    private function extractAttemptFilters(Request $request): array
    {
        $rawLessonId = $request->query('lesson_id');
        $lessonId = $rawLessonId !== null && $rawLessonId !== '' ? (int) $rawLessonId : null;

        $rawTopicId = $request->query('topic_id');
        $topicId = $rawTopicId !== null && $rawTopicId !== '' ? (int) $rawTopicId : null;

        $rawGradeId = $request->query('grade_id');
        $gradeId = $rawGradeId !== null && $rawGradeId !== '' ? (int) $rawGradeId : null;

        $rawPage = $request->query('page');
        $page = $rawPage !== null && $rawPage !== '' ? (int) $rawPage : 1;

        $rawPerPage = $request->query('per_page');
        $perPage = $rawPerPage !== null && $rawPerPage !== '' ? (int) $rawPerPage : QuizService::DEFAULT_PER_PAGE;

        return [$lessonId, $topicId, $gradeId, $page, $perPage];
    }
}
