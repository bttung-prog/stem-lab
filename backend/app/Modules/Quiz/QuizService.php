<?php

namespace App\Modules\Quiz;

use App\Constants\QuizMessages;
use App\Modules\Grade\GradeService;
use App\Modules\Lesson\LessonService;
use App\Modules\LessonProgress\LessonProgressService;
use App\Modules\Topic\TopicService;
use App\Modules\User\UserService;
use App\Utils\ApiException;
use Illuminate\Support\Facades\DB;

class QuizService
{
    public const PASS_SCORE = 5.0;

    public const DEFAULT_PER_PAGE = 20;

    public function __construct(
        private readonly QuizRepository $quizRepository,
        private readonly LessonService $lessonService,
        private readonly TopicService $topicService,
        private readonly GradeService $gradeService,
        private readonly UserService $userService,
        private readonly LessonProgressService $lessonProgressService,
    ) {}

    public function getQuizByLesson(int $lessonId): array
    {
        $this->lessonService->getById($lessonId, isAdmin: false);

        $questions = $this->quizRepository->findQuestionsByLesson($lessonId);
        $formattedQuestions = [];

        foreach ($questions as $question) {
            $formattedQuestions[] = $this->formatPublicQuestion($question);
        }

        return [
            'lesson_id' => $lessonId,
            'total_questions' => count($formattedQuestions),
            'pass_score' => self::PASS_SCORE,
            'questions' => $formattedQuestions,
        ];
    }

    public function getQuestionsByLesson(int $lessonId): array
    {
        $this->lessonService->getById($lessonId, isAdmin: true);

        $questions = $this->quizRepository->findQuestionsByLesson($lessonId);
        $formatted = [];

        foreach ($questions as $question) {
            $formatted[] = $this->formatAdminQuestion($question);
        }

        return $formatted;
    }

    public function getQuestionById(int $questionId): array
    {
        $question = $this->findQuestionOrFail($questionId);

        return $this->formatAdminQuestion($question);
    }

    public function createQuestion(
        int $lessonId,
        string $content,
        array $options,
        ?string $explanation = null,
        ?int $orderIndex = null,
    ): array {
        $this->lessonService->getById($lessonId, isAdmin: true);

        $cleanContent = $this->normalizeContent($content);
        $cleanExplanation = $this->normalizeNullableString($explanation);
        $cleanOptions = $this->normalizeOptions($options);

        $question = DB::transaction(function () use ($lessonId, $cleanContent, $cleanExplanation, $orderIndex, $cleanOptions): Question {
            $resolvedOrderIndex = $orderIndex ?? ($this->quizRepository->getMaxOrderIndexByLesson($lessonId) + 1);

            return $this->quizRepository->createQuestionWithOptions(
                questionData: [
                    'lesson_id' => $lessonId,
                    'content' => $cleanContent,
                    'explanation' => $cleanExplanation,
                    'order_index' => $resolvedOrderIndex,
                ],
                optionsData: $cleanOptions,
            );
        });

        return $this->formatAdminQuestion($question);
    }

    public function createQuestionsBulk(int $lessonId, array $questions): array
    {
        $this->lessonService->getById($lessonId, isAdmin: true);

        if (! array_is_list($questions) || count($questions) < 1 || count($questions) > 50) {
            throw new ApiException(422, QuizMessages::INVALID_QUESTIONS);
        }

        $prepared = [];

        foreach ($questions as $item) {
            if (! is_array($item)) {
                throw new ApiException(422, QuizMessages::INVALID_QUESTIONS);
            }

            $rawContent = $item['content'] ?? null;

            if (! is_string($rawContent)) {
                throw new ApiException(422, QuizMessages::INVALID_CONTENT);
            }

            $rawExplanation = $item['explanation'] ?? null;

            if ($rawExplanation !== null && ! is_string($rawExplanation)) {
                throw new ApiException(422, QuizMessages::INVALID_QUESTIONS);
            }

            $rawOptions = $item['options'] ?? null;

            if (! is_array($rawOptions)) {
                throw new ApiException(422, QuizMessages::INVALID_OPTIONS);
            }

            $prepared[] = [
                'content' => $this->normalizeContent($rawContent),
                'explanation' => $this->normalizeNullableString($rawExplanation),
                'order_index' => array_key_exists('order_index', $item) && $item['order_index'] !== null
                    ? (int) $item['order_index']
                    : null,
                'options' => $this->normalizeOptions($rawOptions),
            ];
        }

        $createdQuestions = DB::transaction(function () use ($lessonId, $prepared): array {
            $nextOrderIndex = $this->quizRepository->getMaxOrderIndexByLesson($lessonId);
            $created = [];

            foreach ($prepared as $item) {
                if ($item['order_index'] !== null) {
                    $resolvedOrderIndex = $item['order_index'];
                    $nextOrderIndex = max($nextOrderIndex, $resolvedOrderIndex);
                } else {
                    $nextOrderIndex++;
                    $resolvedOrderIndex = $nextOrderIndex;
                }

                $created[] = $this->quizRepository->createQuestionWithOptions(
                    questionData: [
                        'lesson_id' => $lessonId,
                        'content' => $item['content'],
                        'explanation' => $item['explanation'],
                        'order_index' => $resolvedOrderIndex,
                    ],
                    optionsData: $item['options'],
                );
            }

            return $created;
        });

        $formatted = [];

        foreach ($createdQuestions as $question) {
            $formatted[] = $this->formatAdminQuestion($question);
        }

        return $formatted;
    }

    public function updateQuestion(int $questionId, array $data): array
    {
        $question = $this->findQuestionOrFail($questionId);
        $updateData = [];

        $lessonChanged = false;
        $targetLessonId = (int) $question->lesson_id;

        if (array_key_exists('lesson_id', $data)) {
            $requestedLessonId = (int) $data['lesson_id'];

            if ($requestedLessonId !== $targetLessonId) {
                $this->lessonService->getById($requestedLessonId, isAdmin: true);
                $lessonChanged = true;
                $targetLessonId = $requestedLessonId;
                $updateData['lesson_id'] = $targetLessonId;
            }
        }

        if (array_key_exists('content', $data)) {
            $updateData['content'] = $this->normalizeContent((string) $data['content']);
        }

        if (array_key_exists('explanation', $data)) {
            $updateData['explanation'] = $this->normalizeNullableString(
                $data['explanation'] !== null ? (string) $data['explanation'] : null,
            );
        }

        if (array_key_exists('order_index', $data)) {
            $updateData['order_index'] = (int) $data['order_index'];
        } elseif ($lessonChanged) {
            $updateData['order_index'] = $this->quizRepository->getMaxOrderIndexByLesson($targetLessonId) + 1;
        }

        $normalizedOptions = null;

        if (array_key_exists('options', $data)) {
            if (! is_array($data['options'])) {
                throw new ApiException(422, QuizMessages::INVALID_OPTIONS);
            }

            $normalizedOptions = $this->normalizeOptions($data['options']);
        }

        if (empty($updateData) && $normalizedOptions === null) {
            return $this->formatAdminQuestion($question);
        }

        $updatedQuestion = DB::transaction(function () use ($question, $updateData, $normalizedOptions): Question {
            if (! empty($updateData)) {
                $question = $this->quizRepository->updateQuestion($question, $updateData);
            }

            if ($normalizedOptions !== null) {
                $question = $this->quizRepository->replaceQuestionOptions($question, $normalizedOptions);
            }

            return $question;
        });

        return $this->formatAdminQuestion($updatedQuestion);
    }

    public function deleteQuestion(int $questionId): void
    {
        $question = $this->findQuestionOrFail($questionId);

        $this->quizRepository->deleteQuestion($question);
    }

    public function submitQuiz(int $userId, int $lessonId, array $answers): array
    {
        $this->userService->getById($userId);
        $this->lessonService->getById($lessonId, isAdmin: false);

        $questions = $this->quizRepository->findQuestionsByLesson($lessonId);

        if ($questions->isEmpty()) {
            throw new ApiException(422, QuizMessages::LESSON_HAS_NO_QUESTIONS);
        }

        $questionMap = [];
        $optionMapByQuestion = [];

        foreach ($questions as $question) {
            $questionId = (int) $question->id;
            $questionMap[$questionId] = $question;
            $optionMapByQuestion[$questionId] = [];

            foreach ($question->options as $option) {
                $optionMapByQuestion[$questionId][(int) $option->id] = $option;
            }
        }

        $submittedByQuestionId = [];

        foreach ($answers as $entry) {
            $questionId = (int) $entry['question_id'];

            if (array_key_exists($questionId, $submittedByQuestionId)) {
                throw new ApiException(422, QuizMessages::DUPLICATE_ANSWER_QUESTION);
            }

            if (! isset($questionMap[$questionId])) {
                throw new ApiException(422, QuizMessages::QUESTION_NOT_IN_LESSON);
            }

            $selectedOptionId = $entry['selected_option_id'] !== null
                ? (int) $entry['selected_option_id']
                : null;

            if ($selectedOptionId !== null && ! isset($optionMapByQuestion[$questionId][$selectedOptionId])) {
                throw new ApiException(422, QuizMessages::OPTION_NOT_IN_QUESTION);
            }

            $submittedByQuestionId[$questionId] = $selectedOptionId;
        }

        $correctCount = 0;
        $answersDetail = [];

        foreach ($questions as $question) {
            $questionId = (int) $question->id;
            $selectedOptionId = $submittedByQuestionId[$questionId] ?? null;
            $selectedOption = $selectedOptionId !== null
                ? $optionMapByQuestion[$questionId][$selectedOptionId]
                : null;

            $correctOption = null;

            foreach ($question->options as $option) {
                if ((bool) $option->is_correct) {
                    $correctOption = $option;
                    break;
                }
            }

            $isCorrect = $selectedOption !== null
                && $correctOption !== null
                && (int) $selectedOption->id === (int) $correctOption->id;

            if ($isCorrect) {
                $correctCount++;
            }

            $answersDetail[] = [
                'question_id' => $questionId,
                'question_content' => (string) $question->content,
                'selected_option_id' => $selectedOption !== null ? (int) $selectedOption->id : null,
                'selected_option_text' => $selectedOption !== null ? (string) $selectedOption->option_text : null,
                'correct_option_id' => $correctOption !== null ? (int) $correctOption->id : null,
                'correct_option_text' => $correctOption !== null ? (string) $correctOption->option_text : null,
                'is_correct' => $isCorrect,
                'explanation' => $question->explanation,
            ];
        }

        $totalQuestions = $questions->count();
        $score = round(($correctCount / $totalQuestions) * 10, 2);
        $passed = $score >= self::PASS_SCORE;

        [$attempt, $lessonProgress] = DB::transaction(function () use (
            $userId,
            $lessonId,
            $score,
            $correctCount,
            $totalQuestions,
            $answersDetail,
            $passed,
        ): array {
            $createdAttempt = $this->quizRepository->createAttempt([
                'user_id' => $userId,
                'lesson_id' => $lessonId,
                'score' => $score,
                'correct_count' => $correctCount,
                'total_questions' => $totalQuestions,
                'answers_detail' => $answersDetail,
            ]);

            $progress = $passed
                ? $this->lessonProgressService->markQuizCompleted($userId, $lessonId)
                : null;

            return [$createdAttempt, $progress];
        });

        return $this->formatSubmitResult($attempt, $lessonProgress);
    }

    /**
     * @return array{data: array<int, array<string, mixed>>, meta: array<string, mixed>}
     */
    public function getAttemptsByUser(
        int $userId,
        ?int $lessonId = null,
        ?int $topicId = null,
        ?int $gradeId = null,
        bool $includeUnpublished = false,
        int $page = 1,
        int $perPage = self::DEFAULT_PER_PAGE,
    ): array {
        $this->userService->getById($userId);

        if ($gradeId !== null) {
            $this->gradeService->getById($gradeId);
        }

        if ($topicId !== null) {
            $this->topicService->getById($topicId);
        }

        if ($lessonId !== null) {
            $this->lessonService->getById($lessonId, isAdmin: $includeUnpublished);
        }

        $result = $this->quizRepository->findAttemptsByUser(
            userId: $userId,
            lessonId: $lessonId,
            topicId: $topicId,
            gradeId: $gradeId,
            onlyPublished: ! $includeUnpublished,
            page: $page,
            perPage: $perPage,
        );

        $formattedItems = [];

        foreach ($result['items'] as $attempt) {
            $formattedItems[] = $this->formatAttempt($attempt, includeDetail: false, includeLesson: true);
        }

        $total = $result['total'];
        $lastPage = max(1, (int) ceil($total / $perPage));

        return [
            'data' => $formattedItems,
            'meta' => [
                'total_attempts' => $total,
                'best_score' => $result['best_score'],
                'pagination' => [
                    'current_page' => $page,
                    'per_page' => $perPage,
                    'total' => $total,
                    'last_page' => $lastPage,
                ],
            ],
        ];
    }

    public function getAttemptDetail(int $attemptId, int $userId, bool $includeUnpublished = false): array
    {
        $this->userService->getById($userId);

        $attempt = $this->quizRepository->findAttemptByIdForUser(
            attemptId: $attemptId,
            userId: $userId,
            onlyPublished: ! $includeUnpublished,
        );

        if (! $attempt) {
            throw new ApiException(404, QuizMessages::ATTEMPT_NOT_FOUND);
        }

        return $this->formatAttempt($attempt, includeDetail: true, includeLesson: true);
    }

    /**
     * @return array{data: array<int, array<string, mixed>>, meta: array<string, mixed>}
     */
    public function getAllAttempts(
        ?int $userId = null,
        ?int $lessonId = null,
        ?int $topicId = null,
        ?int $gradeId = null,
        ?bool $passed = null,
        int $page = 1,
        int $perPage = self::DEFAULT_PER_PAGE,
    ): array {
        if ($userId !== null) {
            $this->userService->getById($userId);
        }

        if ($gradeId !== null) {
            $this->gradeService->getById($gradeId);
        }

        if ($topicId !== null) {
            $this->topicService->getById($topicId);
        }

        if ($lessonId !== null) {
            $this->lessonService->getById($lessonId, isAdmin: true);
        }

        $result = $this->quizRepository->findAllAttempts(
            userId: $userId,
            lessonId: $lessonId,
            topicId: $topicId,
            gradeId: $gradeId,
            passed: $passed,
            passScore: self::PASS_SCORE,
            page: $page,
            perPage: $perPage,
        );

        $formattedItems = [];

        foreach ($result['items'] as $attempt) {
            $formattedItems[] = $this->formatAttempt(
                attempt: $attempt,
                includeDetail: false,
                includeLesson: true,
                includeUser: true,
            );
        }

        $total = $result['total'];
        $lastPage = max(1, (int) ceil($total / $perPage));

        return [
            'data' => $formattedItems,
            'meta' => [
                'pagination' => [
                    'current_page' => $page,
                    'per_page' => $perPage,
                    'total' => $total,
                    'last_page' => $lastPage,
                ],
            ],
        ];
    }

    public function getAttemptDetailById(int $attemptId): array
    {
        $attempt = $this->quizRepository->findAttemptById($attemptId);

        if (! $attempt) {
            throw new ApiException(404, QuizMessages::ATTEMPT_NOT_FOUND);
        }

        return $this->formatAttempt(
            attempt: $attempt,
            includeDetail: true,
            includeLesson: true,
            includeUser: true,
        );
    }

    private function findQuestionOrFail(int $questionId): Question
    {
        $question = $this->quizRepository->findQuestionById($questionId);

        if (! $question) {
            throw new ApiException(404, QuizMessages::QUESTION_NOT_FOUND);
        }

        return $question;
    }

    private function normalizeContent(string $content): string
    {
        $clean = trim($content);

        if ($clean === '') {
            throw new ApiException(422, QuizMessages::INVALID_CONTENT);
        }

        return $clean;
    }

    private function normalizeNullableString(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $clean = trim($value);

        return $clean === '' ? null : $clean;
    }

    /**
     * @return array<int, array{option_text: string, is_correct: bool}>
     */
    private function normalizeOptions(array $options): array
    {
        if (! array_is_list($options) || count($options) < 2 || count($options) > 6) {
            throw new ApiException(422, QuizMessages::INVALID_OPTIONS);
        }

        $normalized = [];
        $seenTexts = [];
        $correctCount = 0;

        foreach ($options as $option) {
            if (! is_array($option)) {
                throw new ApiException(422, QuizMessages::INVALID_OPTIONS);
            }

            $rawText = $option['option_text'] ?? null;

            if (! is_string($rawText)) {
                throw new ApiException(422, QuizMessages::INVALID_OPTIONS);
            }

            $cleanText = trim($rawText);

            if ($cleanText === '') {
                throw new ApiException(422, QuizMessages::INVALID_OPTIONS);
            }

            $dedupeKey = mb_strtolower($cleanText, 'UTF-8');

            if (isset($seenTexts[$dedupeKey])) {
                throw new ApiException(422, QuizMessages::DUPLICATE_OPTION_TEXT);
            }

            $seenTexts[$dedupeKey] = true;

            if (! array_key_exists('is_correct', $option)) {
                throw new ApiException(422, QuizMessages::INVALID_OPTIONS);
            }

            $rawIsCorrect = $option['is_correct'];

            if (! is_bool($rawIsCorrect) && ! in_array($rawIsCorrect, [0, 1, '0', '1'], true)) {
                throw new ApiException(422, QuizMessages::INVALID_OPTIONS);
            }

            $isCorrect = (bool) $rawIsCorrect;

            if ($isCorrect) {
                $correctCount++;
            }

            $normalized[] = [
                'option_text' => $cleanText,
                'is_correct' => $isCorrect,
            ];
        }

        if ($correctCount !== 1) {
            throw new ApiException(422, QuizMessages::EXACTLY_ONE_CORRECT_OPTION);
        }

        return $normalized;
    }

    private function formatPublicQuestion(Question $question): array
    {
        $options = [];

        foreach ($question->options as $option) {
            $options[] = [
                'id' => (int) $option->id,
                'option_text' => (string) $option->option_text,
            ];
        }

        return [
            'id' => (int) $question->id,
            'lesson_id' => (int) $question->lesson_id,
            'content' => (string) $question->content,
            'order_index' => (int) $question->order_index,
            'options' => $options,
        ];
    }

    private function formatAdminQuestion(Question $question): array
    {
        $options = [];

        foreach ($question->options as $option) {
            $options[] = [
                'id' => (int) $option->id,
                'question_id' => (int) $option->question_id,
                'option_text' => (string) $option->option_text,
                'is_correct' => (bool) $option->is_correct,
                'created_at' => $option->created_at?->toJSON(),
                'updated_at' => $option->updated_at?->toJSON(),
            ];
        }

        return [
            'id' => (int) $question->id,
            'lesson_id' => (int) $question->lesson_id,
            'content' => (string) $question->content,
            'explanation' => $question->explanation,
            'order_index' => (int) $question->order_index,
            'options' => $options,
            'created_at' => $question->created_at?->toJSON(),
            'updated_at' => $question->updated_at?->toJSON(),
        ];
    }

    private function formatSubmitResult(QuizAttempt $attempt, ?array $lessonProgress): array
    {
        $payload = $this->formatAttempt($attempt, includeDetail: true, includeLesson: false);
        $payload['lesson_progress'] = $lessonProgress;

        return $payload;
    }

    private function formatAttempt(
        QuizAttempt $attempt,
        bool $includeDetail,
        bool $includeLesson,
        bool $includeUser = false,
    ): array {
        $score = round((float) $attempt->score, 2);

        $payload = [
            'id' => (int) $attempt->id,
            'user_id' => (int) $attempt->user_id,
            'lesson_id' => (int) $attempt->lesson_id,
            'score' => $score,
            'correct_count' => (int) $attempt->correct_count,
            'total_questions' => (int) $attempt->total_questions,
            'pass_score' => self::PASS_SCORE,
            'passed' => $score >= self::PASS_SCORE,
            'created_at' => $attempt->created_at?->toJSON(),
            'updated_at' => $attempt->updated_at?->toJSON(),
        ];

        if ($includeDetail) {
            $payload['answers_detail'] = $attempt->answers_detail ?? [];
        }

        if ($includeUser && $attempt->relationLoaded('user') && $attempt->user !== null) {
            $payload['user'] = [
                'id' => (int) $attempt->user->id,
                'username' => (string) $attempt->user->username,
                'fullname' => (string) $attempt->user->fullname,
                'email' => (string) $attempt->user->email,
            ];
        }

        if ($includeLesson && $attempt->relationLoaded('lesson') && $attempt->lesson !== null) {
            $payload['lesson'] = [
                'id' => (int) $attempt->lesson->id,
                'topic_id' => (int) $attempt->lesson->topic_id,
                'title' => (string) $attempt->lesson->title,
                'slug' => (string) $attempt->lesson->slug,
                'thumbnail' => $attempt->lesson->thumbnail,
                'order_index' => (int) $attempt->lesson->order_index,
            ];
        }

        return $payload;
    }
}
