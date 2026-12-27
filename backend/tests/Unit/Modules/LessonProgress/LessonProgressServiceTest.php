<?php

namespace Tests\Unit\Modules\LessonProgress;

use App\Constants\GradeMessages;
use App\Constants\LessonMessages;
use App\Constants\LessonProgressMessages;
use App\Constants\TopicMessages;
use App\Modules\Grade\Grade;
use App\Modules\Grade\GradeService;
use App\Modules\Lesson\Lesson;
use App\Modules\Lesson\LessonService;
use App\Modules\LessonProgress\LessonProgress;
use App\Modules\LessonProgress\LessonProgressRepository;
use App\Modules\LessonProgress\LessonProgressService;
use App\Modules\Topic\Topic;
use App\Modules\Topic\TopicService;
use App\Modules\User\User;
use App\Modules\User\UserService;
use App\Utils\ApiException;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Mockery;
use Mockery\MockInterface;
use PDOException;
use Tests\TestCase;

class LessonProgressServiceTest extends TestCase
{
    private LessonProgressRepository&MockInterface $lessonProgressRepository;

    private LessonService&MockInterface $lessonService;

    private TopicService&MockInterface $topicService;

    private GradeService&MockInterface $gradeService;

    private UserService&MockInterface $userService;

    private LessonProgressService $lessonProgressService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->lessonProgressRepository = Mockery::mock(LessonProgressRepository::class);
        $this->lessonService = Mockery::mock(LessonService::class);
        $this->topicService = Mockery::mock(TopicService::class);
        $this->gradeService = Mockery::mock(GradeService::class);
        $this->userService = Mockery::mock(UserService::class);

        $this->lessonProgressService = new LessonProgressService(
            lessonProgressRepository: $this->lessonProgressRepository,
            lessonService: $this->lessonService,
            topicService: $this->topicService,
            gradeService: $this->gradeService,
            userService: $this->userService,
        );
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_get_by_user_and_lesson_returns_default_empty_payload_when_not_started(): void
    {
        $this->mockExistingUser(3);
        $this->mockPublishedLesson(7);

        $this->lessonProgressRepository
            ->shouldReceive('findByUserAndLesson')
            ->once()
            ->with(3, 7)
            ->andReturnNull();

        $result = $this->lessonProgressService->getByUserAndLesson(3, 7);

        $this->assertSame([
            'id' => null,
            'user_id' => 3,
            'lesson_id' => 7,
            'theory_read' => false,
            'simulation_completed' => false,
            'quiz_completed' => false,
            'is_completed' => false,
            'progress_percent' => 0,
            'completed_at' => null,
            'created_at' => null,
            'updated_at' => null,
        ], $result);
    }

    public function test_get_by_user_and_lesson_returns_formatted_progress_when_record_exists(): void
    {
        $now = Carbon::parse('2026-12-27 10:00:00', 'UTC');
        $progress = $this->makeProgress([
            'id' => 15,
            'user_id' => 3,
            'lesson_id' => 7,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => false,
            'completed_at' => null,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $this->mockExistingUser(3);
        $this->mockPublishedLesson(7);

        $this->lessonProgressRepository
            ->shouldReceive('findByUserAndLesson')
            ->once()
            ->with(3, 7)
            ->andReturn($progress);

        $result = $this->lessonProgressService->getByUserAndLesson(3, 7);

        $this->assertSame([
            'id' => 15,
            'user_id' => 3,
            'lesson_id' => 7,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => false,
            'is_completed' => false,
            'progress_percent' => 67,
            'completed_at' => null,
            'created_at' => $now->toJSON(),
            'updated_at' => $now->toJSON(),
        ], $result);
    }

    public function test_get_by_user_and_lesson_propagates_404_when_lesson_not_published_or_missing(): void
    {
        $this->mockExistingUser(3);

        $this->lessonService
            ->shouldReceive('getById')
            ->once()
            ->with(99, false)
            ->andThrow(new ApiException(404, LessonMessages::NOT_FOUND));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(LessonMessages::NOT_FOUND);

        $this->lessonProgressService->getByUserAndLesson(3, 99);
    }

    public function test_update_progress_rejects_when_no_allowed_field_is_provided(): void
    {
        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        $this->expectExceptionMessage(LessonProgressMessages::AT_LEAST_ONE_FIELD_REQUIRED);

        $this->lessonProgressService->updateProgress(3, 7, ['quiz_completed' => true]);
    }

    public function test_update_progress_returns_default_payload_without_creating_record_when_only_false_sent(): void
    {
        $this->mockExistingUser(3);
        $this->mockPublishedLesson(7);

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->lessonProgressRepository
            ->shouldReceive('findByUserAndLesson')
            ->once()
            ->with(3, 7, true)
            ->andReturnNull();

        $this->lessonProgressRepository->shouldNotReceive('create');

        $result = $this->lessonProgressService->updateProgress(3, 7, ['theory_read' => false]);

        $this->assertNull($result['id']);
        $this->assertFalse($result['theory_read']);
        $this->assertFalse($result['simulation_completed']);
        $this->assertFalse($result['quiz_completed']);
        $this->assertSame(0, $result['progress_percent']);
    }

    public function test_update_progress_creates_record_when_unstarted_and_theory_read_is_true(): void
    {
        $now = Carbon::parse('2026-12-27 11:00:00', 'UTC');
        Carbon::setTestNow($now);

        $created = $this->makeProgress([
            'id' => 21,
            'user_id' => 3,
            'lesson_id' => 7,
            'theory_read' => true,
            'simulation_completed' => false,
            'quiz_completed' => false,
            'completed_at' => null,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $this->mockExistingUser(3);
        $this->mockPublishedLesson(7);

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->lessonProgressRepository
            ->shouldReceive('findByUserAndLesson')
            ->once()
            ->with(3, 7, true)
            ->andReturnNull();

        $this->lessonProgressRepository
            ->shouldReceive('create')
            ->once()
            ->with([
                'user_id' => 3,
                'lesson_id' => 7,
                'theory_read' => true,
                'simulation_completed' => false,
                'quiz_completed' => false,
                'completed_at' => null,
            ])
            ->andReturn($created);

        $result = $this->lessonProgressService->updateProgress(3, 7, [
            'theory_read' => true,
            'simulation_completed' => false,
        ]);

        $this->assertSame(21, $result['id']);
        $this->assertTrue($result['theory_read']);
        $this->assertFalse($result['simulation_completed']);
        $this->assertFalse($result['is_completed']);
        $this->assertSame(33, $result['progress_percent']);
    }

    public function test_update_progress_merges_flags_monotonically_without_downgrading_true_to_false(): void
    {
        $existing = $this->makeProgress([
            'id' => 21,
            'user_id' => 3,
            'lesson_id' => 7,
            'theory_read' => true,
            'simulation_completed' => false,
            'quiz_completed' => false,
            'completed_at' => null,
        ]);

        $updated = $this->makeProgress([
            'id' => 21,
            'user_id' => 3,
            'lesson_id' => 7,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => false,
            'completed_at' => null,
        ]);

        $this->mockExistingUser(3);
        $this->mockPublishedLesson(7);

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->lessonProgressRepository
            ->shouldReceive('findByUserAndLesson')
            ->once()
            ->with(3, 7, true)
            ->andReturn($existing);

        $this->lessonProgressRepository
            ->shouldReceive('update')
            ->once()
            ->with($existing, [
                'simulation_completed' => true,
            ])
            ->andReturn($updated);

        $result = $this->lessonProgressService->updateProgress(3, 7, [
            'theory_read' => false,
            'simulation_completed' => true,
        ]);

        $this->assertTrue($result['theory_read']);
        $this->assertTrue($result['simulation_completed']);
        $this->assertSame(67, $result['progress_percent']);
    }

    public function test_update_progress_skips_write_and_preserves_completed_at_when_already_completed(): void
    {
        $completedAt = Carbon::parse('2026-12-20 08:30:00', 'UTC');
        Carbon::setTestNow(Carbon::parse('2026-12-27 12:00:00', 'UTC'));

        $existing = $this->makeProgress([
            'id' => 21,
            'user_id' => 3,
            'lesson_id' => 7,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => $completedAt,
        ]);

        $this->mockExistingUser(3);
        $this->mockPublishedLesson(7);

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->lessonProgressRepository
            ->shouldReceive('findByUserAndLesson')
            ->once()
            ->with(3, 7, true)
            ->andReturn($existing);

        $this->lessonProgressRepository->shouldNotReceive('update');

        $result = $this->lessonProgressService->updateProgress(3, 7, [
            'theory_read' => true,
            'simulation_completed' => false,
        ]);

        $this->assertTrue($result['is_completed']);
        $this->assertSame(100, $result['progress_percent']);
        $this->assertSame($completedAt->toJSON(), $result['completed_at']);
    }

    public function test_mark_quiz_completed_sets_completed_at_when_all_three_steps_are_done(): void
    {
        $now = Carbon::parse('2026-12-27 14:00:00', 'UTC');
        Carbon::setTestNow($now);

        $existing = $this->makeProgress([
            'id' => 21,
            'user_id' => 3,
            'lesson_id' => 7,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => false,
            'completed_at' => null,
        ]);

        $completed = $this->makeProgress([
            'id' => 21,
            'user_id' => 3,
            'lesson_id' => 7,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => $now,
        ]);

        $this->mockExistingUser(3);
        $this->mockPublishedLesson(7);

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->lessonProgressRepository
            ->shouldReceive('findByUserAndLesson')
            ->once()
            ->with(3, 7, true)
            ->andReturn($existing);

        $this->lessonProgressRepository
            ->shouldReceive('update')
            ->once()
            ->withArgs(function (LessonProgress $model, array $data) use ($existing, $now): bool {
                return $model === $existing
                    && ($data['quiz_completed'] ?? null) === true
                    && isset($data['completed_at'])
                    && $data['completed_at']->equalTo($now);
            })
            ->andReturn($completed);

        $result = $this->lessonProgressService->markQuizCompleted(3, 7);

        $this->assertTrue($result['quiz_completed']);
        $this->assertTrue($result['is_completed']);
        $this->assertSame(100, $result['progress_percent']);
        $this->assertSame($now->toJSON(), $result['completed_at']);
    }

    public function test_mark_quiz_completed_retries_once_on_unique_constraint_violation(): void
    {
        $existingAfterRace = $this->makeProgress([
            'id' => 30,
            'user_id' => 3,
            'lesson_id' => 7,
            'theory_read' => true,
            'simulation_completed' => false,
            'quiz_completed' => false,
            'completed_at' => null,
        ]);

        $merged = $this->makeProgress([
            'id' => 30,
            'user_id' => 3,
            'lesson_id' => 7,
            'theory_read' => true,
            'simulation_completed' => false,
            'quiz_completed' => true,
            'completed_at' => null,
        ]);

        $this->mockExistingUser(3);
        $this->mockPublishedLesson(7);

        DB::shouldReceive('transaction')
            ->twice()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->lessonProgressRepository
            ->shouldReceive('findByUserAndLesson')
            ->twice()
            ->with(3, 7, true)
            ->andReturn(null, $existingAfterRace);

        $this->lessonProgressRepository
            ->shouldReceive('create')
            ->once()
            ->andThrow(new UniqueConstraintViolationException(
                'sqlite',
                'insert into "lesson_progress" ...',
                [],
                new PDOException('UNIQUE constraint failed'),
            ));

        $this->lessonProgressRepository
            ->shouldReceive('update')
            ->once()
            ->with($existingAfterRace, ['quiz_completed' => true])
            ->andReturn($merged);

        $result = $this->lessonProgressService->markQuizCompleted(3, 7);

        $this->assertSame(30, $result['id']);
        $this->assertTrue($result['theory_read']);
        $this->assertTrue($result['quiz_completed']);
        $this->assertSame(67, $result['progress_percent']);
    }

    public function test_get_by_user_validates_filters_and_formats_records_with_lesson_summary(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $topic = new Topic(['grade_id' => 1, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1']);
        $topic->id = 2;

        $lesson = new Lesson([
            'topic_id' => 2,
            'title' => 'Bài 1',
            'slug' => 'bai-1',
            'thumbnail' => '/img/bai-1.png',
            'order_index' => 1,
        ]);
        $lesson->id = 7;

        $record = $this->makeProgress([
            'id' => 12,
            'user_id' => 3,
            'lesson_id' => 7,
            'theory_read' => true,
            'simulation_completed' => false,
            'quiz_completed' => false,
            'completed_at' => null,
        ]);
        $record->setRelation('lesson', $lesson);

        $this->mockExistingUser(3);

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->topicService
            ->shouldReceive('getById')
            ->once()
            ->with(2)
            ->andReturn($topic);

        $this->lessonProgressRepository
            ->shouldReceive('findByUser')
            ->once()
            ->with(3, 1, 2, false, true)
            ->andReturn(new Collection([$record]));

        $result = $this->lessonProgressService->getByUser(
            userId: 3,
            gradeId: 1,
            topicId: 2,
            completed: false,
            includeUnpublished: false,
        );

        $this->assertCount(1, $result);
        $this->assertSame(12, $result[0]['id']);
        $this->assertSame(33, $result[0]['progress_percent']);
        $this->assertSame([
            'id' => 7,
            'topic_id' => 2,
            'title' => 'Bài 1',
            'slug' => 'bai-1',
            'thumbnail' => '/img/bai-1.png',
            'order_index' => 1,
        ], $result[0]['lesson']);
    }

    public function test_get_by_user_propagates_404_when_grade_does_not_exist(): void
    {
        $this->mockExistingUser(3);

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(999)
            ->andThrow(new ApiException(404, GradeMessages::NOT_FOUND));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(GradeMessages::NOT_FOUND);

        $this->lessonProgressService->getByUser(userId: 3, gradeId: 999);
    }

    public function test_get_by_user_propagates_404_when_topic_does_not_exist(): void
    {
        $this->mockExistingUser(3);

        $this->topicService
            ->shouldReceive('getById')
            ->once()
            ->with(888)
            ->andThrow(new ApiException(404, TopicMessages::NOT_FOUND));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(TopicMessages::NOT_FOUND);

        $this->lessonProgressService->getByUser(userId: 3, topicId: 888);
    }

    private function mockExistingUser(int $userId): void
    {
        $user = new User(['username' => 'student']);
        $user->id = $userId;

        $this->userService
            ->shouldReceive('getById')
            ->once()
            ->with($userId)
            ->andReturn($user);
    }

    private function mockPublishedLesson(int $lessonId): void
    {
        $lesson = new Lesson(['title' => 'Bài học', 'is_published' => true]);
        $lesson->id = $lessonId;

        $this->lessonService
            ->shouldReceive('getById')
            ->once()
            ->with($lessonId, false)
            ->andReturn($lesson);
    }

    private function makeProgress(array $attributes): LessonProgress
    {
        $progress = new LessonProgress([
            'user_id' => $attributes['user_id'],
            'lesson_id' => $attributes['lesson_id'],
            'theory_read' => $attributes['theory_read'],
            'simulation_completed' => $attributes['simulation_completed'],
            'quiz_completed' => $attributes['quiz_completed'],
            'completed_at' => $attributes['completed_at'],
        ]);

        if (isset($attributes['id'])) {
            $progress->id = $attributes['id'];
        }

        if (array_key_exists('created_at', $attributes)) {
            $progress->created_at = $attributes['created_at'];
        }

        if (array_key_exists('updated_at', $attributes)) {
            $progress->updated_at = $attributes['updated_at'];
        }

        return $progress;
    }
}
