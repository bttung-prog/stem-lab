<?php

namespace Tests\Unit\Modules\Quiz;

use App\Constants\LessonMessages;
use App\Constants\QuizMessages;
use App\Modules\Grade\Grade;
use App\Modules\Grade\GradeService;
use App\Modules\Lesson\Lesson;
use App\Modules\Lesson\LessonService;
use App\Modules\LessonProgress\LessonProgressService;
use App\Modules\Quiz\Question;
use App\Modules\Quiz\QuestionOption;
use App\Modules\Quiz\QuizAttempt;
use App\Modules\Quiz\QuizRepository;
use App\Modules\Quiz\QuizService;
use App\Modules\Topic\Topic;
use App\Modules\Topic\TopicService;
use App\Modules\User\User;
use App\Modules\User\UserService;
use App\Utils\ApiException;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Mockery;
use Mockery\MockInterface;
use Tests\TestCase;

class QuizServiceTest extends TestCase
{
    private QuizRepository&MockInterface $quizRepository;

    private LessonService&MockInterface $lessonService;

    private TopicService&MockInterface $topicService;

    private GradeService&MockInterface $gradeService;

    private UserService&MockInterface $userService;

    private LessonProgressService&MockInterface $lessonProgressService;

    private QuizService $quizService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->quizRepository = Mockery::mock(QuizRepository::class);
        $this->lessonService = Mockery::mock(LessonService::class);
        $this->topicService = Mockery::mock(TopicService::class);
        $this->gradeService = Mockery::mock(GradeService::class);
        $this->userService = Mockery::mock(UserService::class);
        $this->lessonProgressService = Mockery::mock(LessonProgressService::class);

        $this->quizService = new QuizService(
            quizRepository: $this->quizRepository,
            lessonService: $this->lessonService,
            topicService: $this->topicService,
            gradeService: $this->gradeService,
            userService: $this->userService,
            lessonProgressService: $this->lessonProgressService,
        );
    }

    public function test_get_quiz_by_lesson_strips_is_correct_and_explanation(): void
    {
        $lesson = $this->makeLesson(5);
        $question = $this->makeQuestion(10, 5, 'Câu 1', 'Giải thích bí mật', 1, [
            ['id' => 101, 'option_text' => 'Đáp án A', 'is_correct' => true],
            ['id' => 102, 'option_text' => 'Đáp án B', 'is_correct' => false],
        ]);

        $this->lessonService
            ->shouldReceive('getById')
            ->once()
            ->with(5, false)
            ->andReturn($lesson);

        $this->quizRepository
            ->shouldReceive('findQuestionsByLesson')
            ->once()
            ->with(5)
            ->andReturn(new Collection([$question]));

        $result = $this->quizService->getQuizByLesson(5);

        $this->assertSame(5, $result['lesson_id']);
        $this->assertSame(1, $result['total_questions']);
        $this->assertSame(QuizService::PASS_SCORE, $result['pass_score']);
        $this->assertArrayNotHasKey('explanation', $result['questions'][0]);
        $this->assertArrayNotHasKey('is_correct', $result['questions'][0]['options'][0]);
        $this->assertSame([
            ['id' => 101, 'option_text' => 'Đáp án A'],
            ['id' => 102, 'option_text' => 'Đáp án B'],
        ], $result['questions'][0]['options']);
    }

    public function test_create_question_normalizes_input_and_auto_increments_order_index(): void
    {
        $lesson = $this->makeLesson(5);
        $created = $this->makeQuestion(11, 5, 'Nội dung câu hỏi', null, 3, [
            ['id' => 201, 'option_text' => 'Đúng', 'is_correct' => true],
            ['id' => 202, 'option_text' => 'Sai', 'is_correct' => false],
        ]);

        $this->lessonService
            ->shouldReceive('getById')
            ->once()
            ->with(5, true)
            ->andReturn($lesson);

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->quizRepository
            ->shouldReceive('getMaxOrderIndexByLesson')
            ->once()
            ->with(5)
            ->andReturn(2);

        $this->quizRepository
            ->shouldReceive('createQuestionWithOptions')
            ->once()
            ->with(
                [
                    'lesson_id' => 5,
                    'content' => 'Nội dung câu hỏi',
                    'explanation' => null,
                    'order_index' => 3,
                ],
                [
                    ['option_text' => 'Đúng', 'is_correct' => true],
                    ['option_text' => 'Sai', 'is_correct' => false],
                ],
            )
            ->andReturn($created);

        $result = $this->quizService->createQuestion(
            lessonId: 5,
            content: '  Nội dung câu hỏi  ',
            options: [
                ['option_text' => '  Đúng ', 'is_correct' => 1],
                ['option_text' => ' Sai ', 'is_correct' => 0],
            ],
            explanation: '   ',
            orderIndex: null,
        );

        $this->assertSame(11, $result['id']);
        $this->assertSame(3, $result['order_index']);
        $this->assertNull($result['explanation']);
        $this->assertTrue($result['options'][0]['is_correct']);
    }

    public function test_get_questions_by_lesson_returns_admin_questions_including_answers(): void
    {
        $lesson = $this->makeLesson(5);
        $question = $this->makeQuestion(10, 5, 'Câu admin', 'Giải thích', 1, [
            ['id' => 101, 'option_text' => 'Đúng', 'is_correct' => true],
            ['id' => 102, 'option_text' => 'Sai', 'is_correct' => false],
        ]);

        $this->lessonService
            ->shouldReceive('getById')
            ->once()
            ->with(5, true)
            ->andReturn($lesson);

        $this->quizRepository
            ->shouldReceive('findQuestionsByLesson')
            ->once()
            ->with(5)
            ->andReturn(new Collection([$question]));

        $result = $this->quizService->getQuestionsByLesson(5);

        $this->assertCount(1, $result);
        $this->assertSame('Giải thích', $result[0]['explanation']);
        $this->assertTrue($result[0]['options'][0]['is_correct']);
    }

    public function test_create_questions_bulk_creates_multiple_in_one_transaction_with_sequential_order_index(): void
    {
        $lesson = $this->makeLesson(5);
        $created1 = $this->makeQuestion(21, 5, 'Câu 1', null, 3, [
            ['id' => 301, 'option_text' => 'A', 'is_correct' => true],
            ['id' => 302, 'option_text' => 'B', 'is_correct' => false],
        ]);
        $created2 = $this->makeQuestion(22, 5, 'Câu 2', 'Giải thích 2', 10, [
            ['id' => 303, 'option_text' => 'C', 'is_correct' => false],
            ['id' => 304, 'option_text' => 'D', 'is_correct' => true],
        ]);
        $created3 = $this->makeQuestion(23, 5, 'Câu 3', null, 11, [
            ['id' => 305, 'option_text' => 'E', 'is_correct' => true],
            ['id' => 306, 'option_text' => 'F', 'is_correct' => false],
        ]);

        $this->lessonService
            ->shouldReceive('getById')
            ->once()
            ->with(5, true)
            ->andReturn($lesson);

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->quizRepository
            ->shouldReceive('getMaxOrderIndexByLesson')
            ->once()
            ->with(5)
            ->andReturn(2);

        $this->quizRepository
            ->shouldReceive('createQuestionWithOptions')
            ->once()
            ->with(
                ['lesson_id' => 5, 'content' => 'Câu 1', 'explanation' => null, 'order_index' => 3],
                [
                    ['option_text' => 'A', 'is_correct' => true],
                    ['option_text' => 'B', 'is_correct' => false],
                ],
            )
            ->andReturn($created1);

        $this->quizRepository
            ->shouldReceive('createQuestionWithOptions')
            ->once()
            ->with(
                ['lesson_id' => 5, 'content' => 'Câu 2', 'explanation' => 'Giải thích 2', 'order_index' => 10],
                [
                    ['option_text' => 'C', 'is_correct' => false],
                    ['option_text' => 'D', 'is_correct' => true],
                ],
            )
            ->andReturn($created2);

        $this->quizRepository
            ->shouldReceive('createQuestionWithOptions')
            ->once()
            ->with(
                ['lesson_id' => 5, 'content' => 'Câu 3', 'explanation' => null, 'order_index' => 11],
                [
                    ['option_text' => 'E', 'is_correct' => true],
                    ['option_text' => 'F', 'is_correct' => false],
                ],
            )
            ->andReturn($created3);

        $result = $this->quizService->createQuestionsBulk(5, [
            [
                'content' => ' Câu 1 ',
                'options' => [
                    ['option_text' => 'A', 'is_correct' => true],
                    ['option_text' => 'B', 'is_correct' => false],
                ],
            ],
            [
                'content' => 'Câu 2',
                'explanation' => ' Giải thích 2 ',
                'order_index' => 10,
                'options' => [
                    ['option_text' => 'C', 'is_correct' => false],
                    ['option_text' => 'D', 'is_correct' => true],
                ],
            ],
            [
                'content' => 'Câu 3',
                'options' => [
                    ['option_text' => 'E', 'is_correct' => true],
                    ['option_text' => 'F', 'is_correct' => false],
                ],
            ],
        ]);

        $this->assertSame([21, 22, 23], array_column($result, 'id'));
        $this->assertSame([3, 10, 11], array_column($result, 'order_index'));
    }

    public function test_create_questions_bulk_fails_fast_before_transaction_when_any_item_invalid(): void
    {
        $this->lessonService
            ->shouldReceive('getById')
            ->once()
            ->with(5, true)
            ->andReturn($this->makeLesson(5));

        DB::shouldReceive('transaction')->never();
        $this->quizRepository->shouldNotReceive('createQuestionWithOptions');

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        $this->expectExceptionMessage(QuizMessages::EXACTLY_ONE_CORRECT_OPTION);

        $this->quizService->createQuestionsBulk(5, [
            [
                'content' => 'Câu hợp lệ',
                'options' => [
                    ['option_text' => 'A', 'is_correct' => true],
                    ['option_text' => 'B', 'is_correct' => false],
                ],
            ],
            [
                'content' => 'Câu lỗi không có đáp án đúng',
                'options' => [
                    ['option_text' => 'C', 'is_correct' => false],
                    ['option_text' => 'D', 'is_correct' => false],
                ],
            ],
        ]);
    }

    public function test_create_question_rejects_blank_content(): void
    {
        $this->lessonService
            ->shouldReceive('getById')
            ->once()
            ->with(5, true)
            ->andReturn($this->makeLesson(5));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        $this->expectExceptionMessage(QuizMessages::INVALID_CONTENT);

        $this->quizService->createQuestion(
            lessonId: 5,
            content: '   ',
            options: [
                ['option_text' => 'A', 'is_correct' => true],
                ['option_text' => 'B', 'is_correct' => false],
            ],
        );
    }

    public function test_create_question_rejects_duplicate_option_text_case_insensitively(): void
    {
        $this->lessonService
            ->shouldReceive('getById')
            ->once()
            ->with(5, true)
            ->andReturn($this->makeLesson(5));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        $this->expectExceptionMessage(QuizMessages::DUPLICATE_OPTION_TEXT);

        $this->quizService->createQuestion(
            lessonId: 5,
            content: 'Câu hỏi kiểm tra trùng đáp án',
            options: [
                ['option_text' => 'Chất Rắn', 'is_correct' => true],
                ['option_text' => '  chất rắn  ', 'is_correct' => false],
            ],
        );
    }

    public function test_create_question_rejects_when_not_exactly_one_correct_option(): void
    {
        $this->lessonService
            ->shouldReceive('getById')
            ->twice()
            ->with(5, true)
            ->andReturn($this->makeLesson(5));

        try {
            $this->quizService->createQuestion(
                lessonId: 5,
                content: 'Câu hỏi không có đáp án đúng',
                options: [
                    ['option_text' => 'A', 'is_correct' => false],
                    ['option_text' => 'B', 'is_correct' => false],
                ],
            );
            $this->fail('Expected ApiException for zero correct options.');
        } catch (ApiException $e) {
            $this->assertSame(422, $e->statusCode);
            $this->assertSame(QuizMessages::EXACTLY_ONE_CORRECT_OPTION, $e->getMessage());
        }

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        $this->expectExceptionMessage(QuizMessages::EXACTLY_ONE_CORRECT_OPTION);

        $this->quizService->createQuestion(
            lessonId: 5,
            content: 'Câu hỏi có hai đáp án đúng',
            options: [
                ['option_text' => 'A', 'is_correct' => true],
                ['option_text' => 'B', 'is_correct' => true],
            ],
        );
    }

    public function test_update_question_moves_lesson_auto_computes_order_index_and_replaces_options(): void
    {
        $existing = $this->makeQuestion(10, 5, 'Câu cũ', 'Giải thích cũ', 1, [
            ['id' => 101, 'option_text' => 'Cũ 1', 'is_correct' => true],
            ['id' => 102, 'option_text' => 'Cũ 2', 'is_correct' => false],
        ]);
        $afterUpdate = $this->makeQuestion(10, 9, 'Câu mới', 'Giải thích mới', 4, [
            ['id' => 201, 'option_text' => 'Mới 1', 'is_correct' => false],
            ['id' => 202, 'option_text' => 'Mới 2', 'is_correct' => true],
        ]);

        $this->quizRepository
            ->shouldReceive('findQuestionById')
            ->once()
            ->with(10)
            ->andReturn($existing);

        $this->lessonService
            ->shouldReceive('getById')
            ->once()
            ->with(9, true)
            ->andReturn($this->makeLesson(9));

        $this->quizRepository
            ->shouldReceive('getMaxOrderIndexByLesson')
            ->once()
            ->with(9)
            ->andReturn(3);

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->quizRepository
            ->shouldReceive('updateQuestion')
            ->once()
            ->with($existing, [
                'lesson_id' => 9,
                'content' => 'Câu mới',
                'explanation' => 'Giải thích mới',
                'order_index' => 4,
            ])
            ->andReturn($existing);

        $this->quizRepository
            ->shouldReceive('replaceQuestionOptions')
            ->once()
            ->with($existing, [
                ['option_text' => 'Mới 1', 'is_correct' => false],
                ['option_text' => 'Mới 2', 'is_correct' => true],
            ])
            ->andReturn($afterUpdate);

        $result = $this->quizService->updateQuestion(10, [
            'lesson_id' => 9,
            'content' => ' Câu mới ',
            'explanation' => ' Giải thích mới ',
            'options' => [
                ['option_text' => 'Mới 1', 'is_correct' => false],
                ['option_text' => 'Mới 2', 'is_correct' => true],
            ],
        ]);

        $this->assertSame(9, $result['lesson_id']);
        $this->assertSame(4, $result['order_index']);
        $this->assertSame('Mới 2', $result['options'][1]['option_text']);
        $this->assertTrue($result['options'][1]['is_correct']);
    }

    public function test_update_question_returns_current_state_when_no_fields_changed(): void
    {
        $existing = $this->makeQuestion(10, 5, 'Câu giữ nguyên', null, 1, [
            ['id' => 101, 'option_text' => 'A', 'is_correct' => true],
            ['id' => 102, 'option_text' => 'B', 'is_correct' => false],
        ]);

        $this->quizRepository
            ->shouldReceive('findQuestionById')
            ->once()
            ->with(10)
            ->andReturn($existing);

        $this->quizRepository->shouldNotReceive('updateQuestion');
        $this->quizRepository->shouldNotReceive('replaceQuestionOptions');

        $result = $this->quizService->updateQuestion(10, []);

        $this->assertSame(10, $result['id']);
        $this->assertSame('Câu giữ nguyên', $result['content']);
    }

    public function test_delete_question_throws_404_when_not_found(): void
    {
        $this->quizRepository
            ->shouldReceive('findQuestionById')
            ->once()
            ->with(999)
            ->andReturnNull();

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(QuizMessages::QUESTION_NOT_FOUND);

        $this->quizService->deleteQuestion(999);
    }

    public function test_submit_quiz_grades_precisely_handles_partial_answers_and_marks_progress_when_passed(): void
    {
        $q1 = $this->makeQuestion(10, 5, 'Câu 1', 'Giải thích 1', 1, [
            ['id' => 101, 'option_text' => 'Đúng 1', 'is_correct' => true],
            ['id' => 102, 'option_text' => 'Sai 1', 'is_correct' => false],
        ]);
        $q2 = $this->makeQuestion(11, 5, 'Câu 2', 'Giải thích 2', 2, [
            ['id' => 201, 'option_text' => 'Sai 2', 'is_correct' => false],
            ['id' => 202, 'option_text' => 'Đúng 2', 'is_correct' => true],
        ]);
        $q3 = $this->makeQuestion(12, 5, 'Câu 3', null, 3, [
            ['id' => 301, 'option_text' => 'Đúng 3', 'is_correct' => true],
            ['id' => 302, 'option_text' => 'Sai 3', 'is_correct' => false],
        ]);

        $this->userService->shouldReceive('getById')->once()->with(7)->andReturn($this->makeUser(7));
        $this->lessonService->shouldReceive('getById')->once()->with(5, false)->andReturn($this->makeLesson(5));
        $this->quizRepository
            ->shouldReceive('findQuestionsByLesson')
            ->once()
            ->with(5)
            ->andReturn(new Collection([$q1, $q2, $q3]));

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $expectedDetail = [
            [
                'question_id' => 10,
                'question_content' => 'Câu 1',
                'selected_option_id' => 101,
                'selected_option_text' => 'Đúng 1',
                'correct_option_id' => 101,
                'correct_option_text' => 'Đúng 1',
                'is_correct' => true,
                'explanation' => 'Giải thích 1',
            ],
            [
                'question_id' => 11,
                'question_content' => 'Câu 2',
                'selected_option_id' => 202,
                'selected_option_text' => 'Đúng 2',
                'correct_option_id' => 202,
                'correct_option_text' => 'Đúng 2',
                'is_correct' => true,
                'explanation' => 'Giải thích 2',
            ],
            [
                'question_id' => 12,
                'question_content' => 'Câu 3',
                'selected_option_id' => null,
                'selected_option_text' => null,
                'correct_option_id' => 301,
                'correct_option_text' => 'Đúng 3',
                'is_correct' => false,
                'explanation' => null,
            ],
        ];

        $attempt = $this->makeAttempt([
            'id' => 42,
            'user_id' => 7,
            'lesson_id' => 5,
            'score' => 6.67,
            'correct_count' => 2,
            'total_questions' => 3,
            'answers_detail' => $expectedDetail,
        ]);

        $this->quizRepository
            ->shouldReceive('createAttempt')
            ->once()
            ->with([
                'user_id' => 7,
                'lesson_id' => 5,
                'score' => 6.67,
                'correct_count' => 2,
                'total_questions' => 3,
                'answers_detail' => $expectedDetail,
            ])
            ->andReturn($attempt);

        $progressPayload = [
            'id' => 15,
            'user_id' => 7,
            'lesson_id' => 5,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'is_completed' => true,
            'progress_percent' => 100,
        ];

        $this->lessonProgressService
            ->shouldReceive('markQuizCompleted')
            ->once()
            ->with(7, 5)
            ->andReturn($progressPayload);

        // Only 2 of 3 questions submitted -> q3 is automatically recorded as skipped/incorrect
        $result = $this->quizService->submitQuiz(7, 5, [
            ['question_id' => 10, 'selected_option_id' => 101],
            ['question_id' => 11, 'selected_option_id' => 202],
        ]);

        $this->assertSame(42, $result['id']);
        $this->assertSame(6.67, $result['score']);
        $this->assertSame(2, $result['correct_count']);
        $this->assertSame(3, $result['total_questions']);
        $this->assertTrue($result['passed']);
        $this->assertSame($progressPayload, $result['lesson_progress']);
        $this->assertCount(3, $result['answers_detail']);
        $this->assertNull($result['answers_detail'][2]['selected_option_id']);
        $this->assertFalse($result['answers_detail'][2]['is_correct']);
    }

    public function test_submit_quiz_does_not_mark_progress_when_score_below_pass_threshold(): void
    {
        $q1 = $this->makeQuestion(10, 5, 'Câu 1', null, 1, [
            ['id' => 101, 'option_text' => 'Đúng', 'is_correct' => true],
            ['id' => 102, 'option_text' => 'Sai', 'is_correct' => false],
        ]);
        $q2 = $this->makeQuestion(11, 5, 'Câu 2', null, 2, [
            ['id' => 201, 'option_text' => 'Đúng', 'is_correct' => true],
            ['id' => 202, 'option_text' => 'Sai', 'is_correct' => false],
        ]);
        $q3 = $this->makeQuestion(12, 5, 'Câu 3', null, 3, [
            ['id' => 301, 'option_text' => 'Đúng', 'is_correct' => true],
            ['id' => 302, 'option_text' => 'Sai', 'is_correct' => false],
        ]);

        $this->userService->shouldReceive('getById')->once()->with(7)->andReturn($this->makeUser(7));
        $this->lessonService->shouldReceive('getById')->once()->with(5, false)->andReturn($this->makeLesson(5));
        $this->quizRepository
            ->shouldReceive('findQuestionsByLesson')
            ->once()
            ->with(5)
            ->andReturn(new Collection([$q1, $q2, $q3]));

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $attempt = $this->makeAttempt([
            'id' => 43,
            'user_id' => 7,
            'lesson_id' => 5,
            'score' => 3.33,
            'correct_count' => 1,
            'total_questions' => 3,
            'answers_detail' => [],
        ]);

        $this->quizRepository->shouldReceive('createAttempt')->once()->andReturn($attempt);
        $this->lessonProgressService->shouldNotReceive('markQuizCompleted');

        $result = $this->quizService->submitQuiz(7, 5, [
            ['question_id' => 10, 'selected_option_id' => 101],
            ['question_id' => 11, 'selected_option_id' => 202],
            ['question_id' => 12, 'selected_option_id' => null],
        ]);

        $this->assertSame(3.33, $result['score']);
        $this->assertFalse($result['passed']);
        $this->assertNull($result['lesson_progress']);
    }

    public function test_submit_quiz_marks_progress_at_exact_pass_score_boundary(): void
    {
        $q1 = $this->makeQuestion(10, 5, 'Câu 1', null, 1, [
            ['id' => 101, 'option_text' => 'Đúng', 'is_correct' => true],
            ['id' => 102, 'option_text' => 'Sai', 'is_correct' => false],
        ]);
        $q2 = $this->makeQuestion(11, 5, 'Câu 2', null, 2, [
            ['id' => 201, 'option_text' => 'Đúng', 'is_correct' => true],
            ['id' => 202, 'option_text' => 'Sai', 'is_correct' => false],
        ]);

        $this->userService->shouldReceive('getById')->once()->with(7)->andReturn($this->makeUser(7));
        $this->lessonService->shouldReceive('getById')->once()->with(5, false)->andReturn($this->makeLesson(5));
        $this->quizRepository
            ->shouldReceive('findQuestionsByLesson')
            ->once()
            ->with(5)
            ->andReturn(new Collection([$q1, $q2]));

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $attempt = $this->makeAttempt([
            'id' => 44,
            'user_id' => 7,
            'lesson_id' => 5,
            'score' => 5.0,
            'correct_count' => 1,
            'total_questions' => 2,
            'answers_detail' => [],
        ]);

        $this->quizRepository->shouldReceive('createAttempt')->once()->andReturn($attempt);
        $this->lessonProgressService
            ->shouldReceive('markQuizCompleted')
            ->once()
            ->with(7, 5)
            ->andReturn(['quiz_completed' => true]);

        $result = $this->quizService->submitQuiz(7, 5, [
            ['question_id' => 10, 'selected_option_id' => 101],
            ['question_id' => 11, 'selected_option_id' => 202],
        ]);

        $this->assertSame(5.0, $result['score']);
        $this->assertTrue($result['passed']);
        $this->assertSame(['quiz_completed' => true], $result['lesson_progress']);
    }

    public function test_submit_quiz_rejects_empty_lesson_duplicate_question_cross_lesson_and_mismatched_option(): void
    {
        $q1 = $this->makeQuestion(10, 5, 'Câu 1', null, 1, [
            ['id' => 101, 'option_text' => 'Đúng', 'is_correct' => true],
            ['id' => 102, 'option_text' => 'Sai', 'is_correct' => false],
        ]);

        // 1. Lesson has no questions
        $this->userService->shouldReceive('getById')->times(4)->with(7)->andReturn($this->makeUser(7));
        $this->lessonService->shouldReceive('getById')->times(4)->with(5, false)->andReturn($this->makeLesson(5));

        $this->quizRepository
            ->shouldReceive('findQuestionsByLesson')
            ->once()
            ->with(5)
            ->andReturn(new Collection);

        try {
            $this->quizService->submitQuiz(7, 5, []);
            $this->fail('Expected LESSON_HAS_NO_QUESTIONS.');
        } catch (ApiException $e) {
            $this->assertSame(422, $e->statusCode);
            $this->assertSame(QuizMessages::LESSON_HAS_NO_QUESTIONS, $e->getMessage());
        }

        // 2. Duplicate question_id
        $this->quizRepository
            ->shouldReceive('findQuestionsByLesson')
            ->times(3)
            ->with(5)
            ->andReturn(new Collection([$q1]));

        try {
            $this->quizService->submitQuiz(7, 5, [
                ['question_id' => 10, 'selected_option_id' => 101],
                ['question_id' => 10, 'selected_option_id' => 101],
            ]);
            $this->fail('Expected DUPLICATE_ANSWER_QUESTION.');
        } catch (ApiException $e) {
            $this->assertSame(422, $e->statusCode);
            $this->assertSame(QuizMessages::DUPLICATE_ANSWER_QUESTION, $e->getMessage());
        }

        // 3. Question not in lesson
        try {
            $this->quizService->submitQuiz(7, 5, [
                ['question_id' => 999, 'selected_option_id' => 101],
            ]);
            $this->fail('Expected QUESTION_NOT_IN_LESSON.');
        } catch (ApiException $e) {
            $this->assertSame(422, $e->statusCode);
            $this->assertSame(QuizMessages::QUESTION_NOT_IN_LESSON, $e->getMessage());
        }

        // 4. Option not in question
        try {
            $this->quizService->submitQuiz(7, 5, [
                ['question_id' => 10, 'selected_option_id' => 9999],
            ]);
            $this->fail('Expected OPTION_NOT_IN_QUESTION.');
        } catch (ApiException $e) {
            $this->assertSame(422, $e->statusCode);
            $this->assertSame(QuizMessages::OPTION_NOT_IN_QUESTION, $e->getMessage());
        }
    }

    public function test_get_attempts_by_user_validates_filters_and_computes_pagination_meta(): void
    {
        $grade = new Grade;
        $grade->id = 1;
        $topic = new Topic;
        $topic->id = 2;
        $lesson = $this->makeLesson(5);

        $attempt = $this->makeAttempt([
            'id' => 50,
            'user_id' => 7,
            'lesson_id' => 5,
            'score' => 8.0,
            'correct_count' => 4,
            'total_questions' => 5,
            'answers_detail' => [['question_id' => 10]],
        ]);
        $attempt->setRelation('lesson', $lesson);

        $this->userService->shouldReceive('getById')->once()->with(7)->andReturn($this->makeUser(7));
        $this->gradeService->shouldReceive('getById')->once()->with(1)->andReturn($grade);
        $this->topicService->shouldReceive('getById')->once()->with(2)->andReturn($topic);
        $this->lessonService->shouldReceive('getById')->once()->with(5, false)->andReturn($lesson);

        $this->quizRepository
            ->shouldReceive('findAttemptsByUser')
            ->once()
            ->with(7, 5, 2, 1, true, 2, 10)
            ->andReturn([
                'items' => new Collection([$attempt]),
                'total' => 25,
                'best_score' => 9.5,
            ]);

        $result = $this->quizService->getAttemptsByUser(
            userId: 7,
            lessonId: 5,
            topicId: 2,
            gradeId: 1,
            includeUnpublished: false,
            page: 2,
            perPage: 10,
        );

        $this->assertCount(1, $result['data']);
        $this->assertArrayNotHasKey('answers_detail', $result['data'][0]);
        $this->assertSame('Bài học 5', $result['data'][0]['lesson']['title']);
        $this->assertSame([
            'total_attempts' => 25,
            'best_score' => 9.5,
            'pagination' => [
                'current_page' => 2,
                'per_page' => 10,
                'total' => 25,
                'last_page' => 3,
            ],
        ], $result['meta']);
    }

    public function test_get_attempts_by_user_returns_empty_meta_when_no_records(): void
    {
        $this->userService->shouldReceive('getById')->once()->with(7)->andReturn($this->makeUser(7));

        $this->quizRepository
            ->shouldReceive('findAttemptsByUser')
            ->once()
            ->with(7, null, null, null, true, 1, 20)
            ->andReturn([
                'items' => new Collection,
                'total' => 0,
                'best_score' => null,
            ]);

        $result = $this->quizService->getAttemptsByUser(userId: 7);

        $this->assertSame([], $result['data']);
        $this->assertSame([
            'total_attempts' => 0,
            'best_score' => null,
            'pagination' => [
                'current_page' => 1,
                'per_page' => 20,
                'total' => 0,
                'last_page' => 1,
            ],
        ], $result['meta']);
    }

    public function test_get_attempt_detail_throws_404_when_not_found(): void
    {
        $this->userService->shouldReceive('getById')->once()->with(7)->andReturn($this->makeUser(7));
        $this->quizRepository
            ->shouldReceive('findAttemptByIdForUser')
            ->once()
            ->with(999, 7, true)
            ->andReturnNull();

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(QuizMessages::ATTEMPT_NOT_FOUND);

        $this->quizService->getAttemptDetail(999, 7, includeUnpublished: false);
    }

    public function test_get_all_attempts_validates_filters_and_formats_user_lesson_and_pagination(): void
    {
        $user = $this->makeUser(7);
        $user->username = 'student_07';
        $user->fullname = 'Student Seven';
        $user->email = 's7@example.com';

        $grade = new Grade;
        $grade->id = 1;
        $topic = new Topic;
        $topic->id = 2;
        $lesson = $this->makeLesson(5);

        $attempt = $this->makeAttempt([
            'id' => 60,
            'user_id' => 7,
            'lesson_id' => 5,
            'score' => 7.5,
            'correct_count' => 3,
            'total_questions' => 4,
            'answers_detail' => [['question_id' => 10]],
        ]);
        $attempt->setRelation('user', $user);
        $attempt->setRelation('lesson', $lesson);

        $this->userService->shouldReceive('getById')->once()->with(7)->andReturn($user);
        $this->gradeService->shouldReceive('getById')->once()->with(1)->andReturn($grade);
        $this->topicService->shouldReceive('getById')->once()->with(2)->andReturn($topic);
        $this->lessonService->shouldReceive('getById')->once()->with(5, true)->andReturn($lesson);

        $this->quizRepository
            ->shouldReceive('findAllAttempts')
            ->once()
            ->with(7, 5, 2, 1, true, QuizService::PASS_SCORE, 2, 10)
            ->andReturn([
                'items' => new Collection([$attempt]),
                'total' => 21,
            ]);

        $result = $this->quizService->getAllAttempts(
            userId: 7,
            lessonId: 5,
            topicId: 2,
            gradeId: 1,
            passed: true,
            page: 2,
            perPage: 10,
        );

        $this->assertCount(1, $result['data']);
        $this->assertArrayNotHasKey('answers_detail', $result['data'][0]);
        $this->assertSame([
            'id' => 7,
            'username' => 'student_07',
            'fullname' => 'Student Seven',
            'email' => 's7@example.com',
        ], $result['data'][0]['user']);
        $this->assertSame('Bài học 5', $result['data'][0]['lesson']['title']);
        $this->assertSame([
            'pagination' => [
                'current_page' => 2,
                'per_page' => 10,
                'total' => 21,
                'last_page' => 3,
            ],
        ], $result['meta']);
    }

    public function test_get_attempt_detail_by_id_returns_detail_with_user_and_throws_404_when_missing(): void
    {
        $user = $this->makeUser(7);
        $user->username = 'student_07';
        $user->fullname = 'Student Seven';
        $user->email = 's7@example.com';

        $lesson = $this->makeLesson(5);
        $attempt = $this->makeAttempt([
            'id' => 61,
            'user_id' => 7,
            'lesson_id' => 5,
            'score' => 8.0,
            'correct_count' => 4,
            'total_questions' => 5,
            'answers_detail' => [['question_id' => 10, 'is_correct' => true]],
        ]);
        $attempt->setRelation('user', $user);
        $attempt->setRelation('lesson', $lesson);

        $this->quizRepository
            ->shouldReceive('findAttemptById')
            ->once()
            ->with(61)
            ->andReturn($attempt);

        $detail = $this->quizService->getAttemptDetailById(61);
        $this->assertSame(61, $detail['id']);
        $this->assertSame([['question_id' => 10, 'is_correct' => true]], $detail['answers_detail']);
        $this->assertSame('student_07', $detail['user']['username']);
        $this->assertSame('Bài học 5', $detail['lesson']['title']);

        $this->quizRepository
            ->shouldReceive('findAttemptById')
            ->once()
            ->with(999)
            ->andReturnNull();

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(QuizMessages::ATTEMPT_NOT_FOUND);

        $this->quizService->getAttemptDetailById(999);
    }

    public function test_get_quiz_by_lesson_propagates_404_when_lesson_missing(): void
    {
        $this->lessonService
            ->shouldReceive('getById')
            ->once()
            ->with(404, false)
            ->andThrow(new ApiException(404, LessonMessages::NOT_FOUND));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(LessonMessages::NOT_FOUND);

        $this->quizService->getQuizByLesson(404);
    }

    private function makeUser(int $id): User
    {
        $user = new User;
        $user->id = $id;

        return $user;
    }

    private function makeLesson(int $id): Lesson
    {
        $lesson = new Lesson;
        $lesson->id = $id;
        $lesson->topic_id = 2;
        $lesson->title = "Bài học {$id}";
        $lesson->slug = "bai-hoc-{$id}";
        $lesson->thumbnail = null;
        $lesson->order_index = 1;
        $lesson->is_published = true;

        return $lesson;
    }

    /**
     * @param  array<int, array{id: int, option_text: string, is_correct: bool}>  $optionsData
     */
    private function makeQuestion(
        int $id,
        int $lessonId,
        string $content,
        ?string $explanation,
        int $orderIndex,
        array $optionsData,
    ): Question {
        $now = Carbon::parse('2026-12-28 04:00:00', 'UTC');
        $question = new Question;
        $question->id = $id;
        $question->lesson_id = $lessonId;
        $question->content = $content;
        $question->explanation = $explanation;
        $question->order_index = $orderIndex;
        $question->created_at = $now;
        $question->updated_at = $now;

        $options = new Collection;

        foreach ($optionsData as $item) {
            $option = new QuestionOption;
            $option->id = $item['id'];
            $option->question_id = $id;
            $option->option_text = $item['option_text'];
            $option->is_correct = $item['is_correct'];
            $option->created_at = $now;
            $option->updated_at = $now;
            $options->push($option);
        }

        $question->setRelation('options', $options);

        return $question;
    }

    private function makeAttempt(array $attributes): QuizAttempt
    {
        $now = Carbon::parse('2026-12-28 04:30:00', 'UTC');
        $attempt = new QuizAttempt;
        $attempt->id = $attributes['id'];
        $attempt->user_id = $attributes['user_id'];
        $attempt->lesson_id = $attributes['lesson_id'];
        $attempt->score = $attributes['score'];
        $attempt->correct_count = $attributes['correct_count'];
        $attempt->total_questions = $attributes['total_questions'];
        $attempt->answers_detail = $attributes['answers_detail'];
        $attempt->created_at = $now;
        $attempt->updated_at = $now;

        return $attempt;
    }
}
