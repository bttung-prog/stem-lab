<?php

namespace Tests\Unit\Modules\Lesson;

use App\Constants\CommonMessages;
use App\Constants\GradeMessages;
use App\Constants\LessonMessages;
use App\Constants\TopicMessages;
use App\Modules\Grade\Grade;
use App\Modules\Grade\GradeService;
use App\Modules\Lesson\Lesson;
use App\Modules\Lesson\LessonRepository;
use App\Modules\Lesson\LessonService;
use App\Modules\Quiz\QuizService;
use App\Modules\Topic\Topic;
use App\Modules\Topic\TopicService;
use App\Utils\ApiException;
use Illuminate\Database\Eloquent\Collection;
use Mockery;
use Mockery\MockInterface;
use Tests\TestCase;

class LessonServiceTest extends TestCase
{
    private LessonRepository&MockInterface $lessonRepository;

    private TopicService&MockInterface $topicService;

    private GradeService&MockInterface $gradeService;

    private LessonService $lessonService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->lessonRepository = Mockery::mock(LessonRepository::class);
        $this->topicService = Mockery::mock(TopicService::class);
        $this->gradeService = Mockery::mock(GradeService::class);
        $this->lessonService = new LessonService($this->lessonRepository, $this->topicService, $this->gradeService);
    }

    public function test_create_trims_normalizes_json_fields_generates_slug_and_appends_order_index(): void
    {
        $topic = new Topic(['grade_id' => 1, 'name' => 'Chất và sự biến đổi', 'slug' => 'chat-va-su-bien-doi']);
        $topic->id = 5;

        $created = new Lesson([
            'topic_id' => 5,
            'title' => 'Bài 1: Các thể của chất',
            'slug' => 'bai-1-cac-the-cua-chat',
            'description' => 'Tìm hiểu rắn, lỏng, khí',
            'thumbnail' => '/images/lessons/the-cua-chat.png',
            'objectives' => ['Nhận biết 3 thể của chất', 'Nêu ví dụ thực tế'],
            'theory_content' => [
                ['heading' => 'Thể rắn', 'body' => 'Có hình dạng và thể tích xác định'],
            ],
            'tools_materials' => ['Cốc thủy tinh', 'Nước đá'],
            'activities' => [
                [
                    'title' => 'Thí nghiệm nóng chảy',
                    'description' => 'Quan sát nước đá tan',
                    'simulation_key' => 'states-of-matter',
                ],
                [
                    'title' => 'Thảo luận nhóm',
                    'description' => null,
                    'simulation_key' => null,
                ],
            ],
            'is_published' => false,
            'order_index' => 4,
        ]);

        $this->topicService
            ->shouldReceive('getById')
            ->once()
            ->with(5)
            ->andReturn($topic);

        $this->lessonRepository
            ->shouldReceive('findByTitleInTopic')
            ->once()
            ->with(5, 'Bài 1: Các thể của chất')
            ->andReturnNull();

        $this->lessonRepository
            ->shouldReceive('findBySlug')
            ->once()
            ->with('bai-1-cac-the-cua-chat')
            ->andReturnNull();

        $this->lessonRepository
            ->shouldReceive('getMaxOrderIndexByTopic')
            ->once()
            ->with(5)
            ->andReturn(3);

        $this->lessonRepository
            ->shouldReceive('create')
            ->once()
            ->with([
                'topic_id' => 5,
                'title' => 'Bài 1: Các thể của chất',
                'slug' => 'bai-1-cac-the-cua-chat',
                'description' => 'Tìm hiểu rắn, lỏng, khí',
                'thumbnail' => '/images/lessons/the-cua-chat.png',
                'objectives' => ['Nhận biết 3 thể của chất', 'Nêu ví dụ thực tế'],
                'theory_content' => [
                    ['heading' => 'Thể rắn', 'body' => 'Có hình dạng và thể tích xác định'],
                ],
                'tools_materials' => ['Cốc thủy tinh', 'Nước đá'],
                'activities' => [
                    [
                        'title' => 'Thí nghiệm nóng chảy',
                        'description' => 'Quan sát nước đá tan',
                        'simulation_key' => 'states-of-matter',
                    ],
                    [
                        'title' => 'Thảo luận nhóm',
                        'description' => null,
                        'simulation_key' => null,
                    ],
                ],
                'is_published' => false,
                'order_index' => 4,
            ])
            ->andReturn($created);

        $result = $this->lessonService->create(
            topicId: 5,
            title: '  Bài 1: Các thể của chất  ',
            description: '  Tìm hiểu rắn, lỏng, khí  ',
            thumbnail: '  /images/lessons/the-cua-chat.png  ',
            objectives: ['  Nhận biết 3 thể của chất  ', ' Nêu ví dụ thực tế '],
            theoryContent: [
                ['heading' => '  Thể rắn  ', 'body' => '  Có hình dạng và thể tích xác định  ', 'unexpected' => 'strip-me'],
            ],
            toolsMaterials: ['  Cốc thủy tinh ', ' Nước đá '],
            activities: [
                [
                    'title' => '  Thí nghiệm nóng chảy ',
                    'description' => '  Quan sát nước đá tan  ',
                    'simulation_key' => '  states-of-matter  ',
                    'extra' => 'ignored',
                ],
                [
                    'title' => '  Thảo luận nhóm  ',
                    'description' => '   ',
                    'simulation_key' => '   ',
                ],
            ],
        );

        $this->assertSame($created, $result);
    }

    public function test_create_uses_explicit_order_index_and_normalizes_blank_strings_to_null(): void
    {
        $topic = new Topic(['grade_id' => 1, 'name' => 'Năng lượng', 'slug' => 'nang-luong']);
        $topic->id = 1;

        $created = new Lesson([
            'topic_id' => 1,
            'title' => 'Bài mở đầu',
            'slug' => 'bai-mo-dau',
            'description' => null,
            'thumbnail' => null,
            'objectives' => null,
            'theory_content' => null,
            'tools_materials' => null,
            'activities' => null,
            'is_published' => true,
            'order_index' => 0,
        ]);

        $this->topicService->shouldReceive('getById')->once()->with(1)->andReturn($topic);
        $this->lessonRepository->shouldReceive('findByTitleInTopic')->once()->with(1, 'Bài mở đầu')->andReturnNull();
        $this->lessonRepository->shouldReceive('findBySlug')->once()->with('bai-mo-dau')->andReturnNull();
        $this->lessonRepository->shouldNotReceive('getMaxOrderIndexByTopic');
        $this->lessonRepository
            ->shouldReceive('create')
            ->once()
            ->with([
                'topic_id' => 1,
                'title' => 'Bài mở đầu',
                'slug' => 'bai-mo-dau',
                'description' => null,
                'thumbnail' => null,
                'objectives' => null,
                'theory_content' => null,
                'tools_materials' => null,
                'activities' => null,
                'is_published' => true,
                'order_index' => 0,
            ])
            ->andReturn($created);

        $result = $this->lessonService->create(
            topicId: 1,
            title: 'Bài mở đầu',
            description: '   ',
            thumbnail: '   ',
            isPublished: true,
            orderIndex: 0,
        );

        $this->assertSame($created, $result);
    }

    public function test_create_throws_404_when_topic_not_found(): void
    {
        $this->topicService
            ->shouldReceive('getById')
            ->once()
            ->with(999)
            ->andThrow(new ApiException(404, TopicMessages::NOT_FOUND));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(TopicMessages::NOT_FOUND);

        $this->lessonService->create(999, 'Bài 1');
    }

    public function test_create_rejects_title_that_produces_empty_slug(): void
    {
        $topic = new Topic(['grade_id' => 1, 'name' => 'Năng lượng', 'slug' => 'nang-luong']);
        $topic->id = 1;

        $this->topicService->shouldReceive('getById')->once()->with(1)->andReturn($topic);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        $this->expectExceptionMessage(LessonMessages::INVALID_TITLE);

        $this->lessonService->create(1, '!!!');
    }

    public function test_create_rejects_duplicate_title_in_same_topic(): void
    {
        $topic = new Topic(['grade_id' => 1, 'name' => 'Năng lượng', 'slug' => 'nang-luong']);
        $topic->id = 1;

        $this->topicService->shouldReceive('getById')->once()->with(1)->andReturn($topic);
        $this->lessonRepository
            ->shouldReceive('findByTitleInTopic')
            ->once()
            ->with(1, 'Ánh sáng')
            ->andReturn(new Lesson(['title' => 'Ánh sáng']));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(LessonMessages::TITLE_EXISTS);

        $this->lessonService->create(1, 'Ánh sáng');
    }

    public function test_create_rejects_duplicate_global_slug(): void
    {
        $topic = new Topic(['grade_id' => 1, 'name' => 'Năng lượng', 'slug' => 'nang-luong']);
        $topic->id = 2;

        $this->topicService->shouldReceive('getById')->once()->with(2)->andReturn($topic);
        $this->lessonRepository->shouldReceive('findByTitleInTopic')->once()->with(2, 'Anh sang')->andReturnNull();
        $this->lessonRepository
            ->shouldReceive('findBySlug')
            ->once()
            ->with('anh-sang')
            ->andReturn(new Lesson(['slug' => 'anh-sang']));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(LessonMessages::SLUG_EXISTS);

        $this->lessonService->create(2, 'Anh sang');
    }

    public function test_create_rejects_invalid_json_structures(): void
    {
        $topic = new Topic(['grade_id' => 1, 'name' => 'Năng lượng', 'slug' => 'nang-luong']);
        $topic->id = 1;

        $this->topicService->shouldReceive('getById')->times(4)->with(1)->andReturn($topic);
        $this->lessonRepository->shouldReceive('findByTitleInTopic')->times(4)->andReturnNull();
        $this->lessonRepository->shouldReceive('findBySlug')->times(4)->andReturnNull();

        try {
            $this->lessonService->create(1, 'Bài 1', objectives: ['Hợp lệ', '   ']);
            $this->fail('Expected ApiException for blank objective');
        } catch (ApiException $e) {
            $this->assertSame(422, $e->statusCode);
            $this->assertSame(LessonMessages::INVALID_OBJECTIVES, $e->getMessage());
        }

        try {
            $this->lessonService->create(1, 'Bài 1', theoryContent: [['heading' => 'Mục 1', 'body' => '   ']]);
            $this->fail('Expected ApiException for blank theory body');
        } catch (ApiException $e) {
            $this->assertSame(422, $e->statusCode);
            $this->assertSame(LessonMessages::INVALID_THEORY_CONTENT, $e->getMessage());
        }

        try {
            $this->lessonService->create(1, 'Bài 1', toolsMaterials: ['key' => 'not-list']);
            $this->fail('Expected ApiException for non-list tools_materials');
        } catch (ApiException $e) {
            $this->assertSame(422, $e->statusCode);
            $this->assertSame(LessonMessages::INVALID_TOOLS_MATERIALS, $e->getMessage());
        }

        try {
            $this->lessonService->create(1, 'Bài 1', activities: [['title' => '   ']]);
            $this->fail('Expected ApiException for blank activity title');
        } catch (ApiException $e) {
            $this->assertSame(422, $e->statusCode);
            $this->assertSame(LessonMessages::INVALID_ACTIVITIES, $e->getMessage());
        }
    }

    public function test_get_all_forces_published_only_for_non_admin_and_rejects_explicit_false(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $topic = new Topic(['grade_id' => 1, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1']);
        $topic->id = 2;
        $topic->setRelation('grade', $grade);

        $lesson = new Lesson(['topic_id' => 2, 'title' => 'Bài 1', 'slug' => 'bai-1', 'is_published' => true, 'order_index' => 1]);
        $lesson->id = 10;
        $lesson->setAttribute('questions_count', '3');
        $lesson->setRelation('topic', $topic);

        $collection = new Collection([$lesson]);

        $this->lessonRepository
            ->shouldReceive('findAll')
            ->once()
            ->with(null, true, true, null, null)
            ->andReturn($collection);

        $result = $this->lessonService->getAll(null, null, false);
        $this->assertCount(1, $result);
        $this->assertSame(10, $result[0]['id']);
        $this->assertSame(3, $result[0]['questions_count']);
        $this->assertSame(['id' => 2, 'grade_id' => 1, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1'], $result[0]['topic']);
        $this->assertSame(['id' => 1, 'name' => 'Lớp 6', 'slug' => 'lop-6'], $result[0]['grade']);

        $this->topicService->shouldNotReceive('getById');
        $this->gradeService->shouldNotReceive('getById');

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(403);
        $this->expectExceptionMessage(CommonMessages::FORBIDDEN_DEFAULT);

        $this->lessonService->getAll(1, false, false);
    }

    public function test_get_all_allows_admin_to_view_all_and_filter_by_grade_topic_search_and_published_status(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $topic = new Topic(['grade_id' => 1, 'name' => 'Năng lượng', 'slug' => 'nang-luong']);
        $topic->id = 3;
        $topic->setRelation('grade', $grade);

        $draft = new Lesson(['topic_id' => 3, 'title' => 'Nháp', 'slug' => 'nhap', 'is_published' => false, 'order_index' => 1]);
        $draft->id = 11;
        $draft->setAttribute('questions_count', 0);
        $draft->setRelation('topic', $topic);

        $drafts = new Collection([$draft]);

        $this->gradeService->shouldReceive('getById')->once()->with(1)->andReturn($grade);
        $this->topicService->shouldReceive('getById')->once()->with(3)->andReturn($topic);
        $this->lessonRepository
            ->shouldReceive('findAll')
            ->once()
            ->with(3, false, true, 1, 'Nháp')
            ->andReturn($drafts);

        $result = $this->lessonService->getAll(3, false, true, 1, '  Nháp  ');
        $this->assertCount(1, $result);
        $this->assertSame(11, $result[0]['id']);
        $this->assertFalse($result[0]['is_published']);
    }

    public function test_get_all_throws_404_when_filtered_grade_not_found(): void
    {
        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(999)
            ->andThrow(new ApiException(404, GradeMessages::NOT_FOUND));

        $this->lessonRepository->shouldNotReceive('findAll');

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(GradeMessages::NOT_FOUND);

        $this->lessonService->getAll(null, null, true, 999);
    }

    public function test_get_stats_verifies_lesson_exists_and_calculates_rates(): void
    {
        $draft = new Lesson(['topic_id' => 1, 'title' => 'Bài nháp', 'slug' => 'bai-nhap', 'is_published' => false]);
        $draft->id = 10;

        $this->lessonRepository->shouldReceive('findById')->twice()->with(10)->andReturn($draft);

        $this->lessonRepository
            ->shouldReceive('findStats')
            ->once()
            ->with($draft, QuizService::PASS_SCORE)
            ->andReturn([
                'started_students_count' => 3,
                'completed_students_count' => 2,
                'quiz_attempts_count' => 8,
                'passed_quiz_attempts_count' => 6,
                'average_quiz_score' => 7.256,
            ]);

        $this->assertSame([
            'lesson_id' => 10,
            'started_students_count' => 3,
            'completed_students_count' => 2,
            'completion_rate' => 66.67,
            'quiz_attempts_count' => 8,
            'passed_quiz_attempts_count' => 6,
            'average_quiz_score' => 7.26,
            'quiz_pass_rate' => 75.0,
        ], $this->lessonService->getStats(10));

        // Empty lesson returns 0 completion_rate and null quiz metrics
        $this->lessonRepository
            ->shouldReceive('findStats')
            ->once()
            ->with($draft, QuizService::PASS_SCORE)
            ->andReturn([
                'started_students_count' => 0,
                'completed_students_count' => 0,
                'quiz_attempts_count' => 0,
                'passed_quiz_attempts_count' => 0,
                'average_quiz_score' => null,
            ]);

        $this->assertSame([
            'lesson_id' => 10,
            'started_students_count' => 0,
            'completed_students_count' => 0,
            'completion_rate' => 0.0,
            'quiz_attempts_count' => 0,
            'passed_quiz_attempts_count' => 0,
            'average_quiz_score' => null,
            'quiz_pass_rate' => null,
        ], $this->lessonService->getStats(10));
    }

    public function test_get_all_throws_404_when_filtered_topic_not_found(): void
    {
        $this->topicService
            ->shouldReceive('getById')
            ->once()
            ->with(999)
            ->andThrow(new ApiException(404, TopicMessages::NOT_FOUND));

        $this->lessonRepository->shouldNotReceive('findAll');

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(TopicMessages::NOT_FOUND);

        $this->lessonService->getAll(999, null, true);
    }

    public function test_get_by_id_hides_unpublished_lesson_from_non_admin_and_returns_for_admin(): void
    {
        $draft = new Lesson(['topic_id' => 1, 'title' => 'Bài nháp', 'slug' => 'bai-nhap', 'is_published' => false]);
        $draft->id = 10;

        $this->lessonRepository->shouldReceive('findById')->twice()->with(10)->andReturn($draft);

        $this->assertSame($draft, $this->lessonService->getById(10, isAdmin: true));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(LessonMessages::NOT_FOUND);

        $this->lessonService->getById(10, isAdmin: false);
    }

    public function test_get_by_slug_hides_unpublished_lesson_from_non_admin_and_returns_for_admin(): void
    {
        $draft = new Lesson(['topic_id' => 1, 'title' => 'Bài nháp', 'slug' => 'bai-nhap', 'is_published' => false]);
        $draft->id = 10;

        $this->lessonRepository->shouldReceive('findBySlug')->twice()->with('bai-nhap')->andReturn($draft);

        $this->assertSame($draft, $this->lessonService->getBySlug('  bai-nhap  ', isAdmin: true));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(LessonMessages::NOT_FOUND);

        $this->lessonService->getBySlug('bai-nhap', isAdmin: false);
    }

    public function test_update_regenerates_slug_clears_nullable_fields_and_toggles_publish(): void
    {
        $lesson = new Lesson([
            'topic_id' => 1,
            'title' => 'Bài cũ',
            'slug' => 'bai-cu',
            'description' => 'Mô tả cũ',
            'thumbnail' => '/old.png',
            'objectives' => ['Cũ'],
            'theory_content' => [['heading' => 'H', 'body' => 'B']],
            'tools_materials' => ['Kéo'],
            'activities' => [['title' => 'A', 'description' => null, 'simulation_key' => null]],
            'is_published' => false,
            'order_index' => 1,
        ]);
        $lesson->id = 10;

        $updated = new Lesson([
            'topic_id' => 1,
            'title' => 'Bài mới',
            'slug' => 'bai-moi',
            'description' => null,
            'thumbnail' => null,
            'objectives' => null,
            'theory_content' => null,
            'tools_materials' => null,
            'activities' => null,
            'is_published' => true,
            'order_index' => 3,
        ]);
        $updated->id = 10;

        $this->lessonRepository->shouldReceive('findById')->once()->with(10)->andReturn($lesson);
        $this->lessonRepository->shouldReceive('findByTitleInTopic')->once()->with(1, 'Bài mới', 10)->andReturnNull();
        $this->lessonRepository->shouldReceive('findBySlug')->once()->with('bai-moi', 10)->andReturnNull();
        $this->lessonRepository
            ->shouldReceive('update')
            ->once()
            ->with($lesson, [
                'title' => 'Bài mới',
                'slug' => 'bai-moi',
                'description' => null,
                'thumbnail' => null,
                'objectives' => null,
                'theory_content' => null,
                'tools_materials' => null,
                'activities' => null,
                'is_published' => true,
                'order_index' => 3,
            ])
            ->andReturn($updated);

        $result = $this->lessonService->update(10, [
            'title' => '  Bài mới  ',
            'description' => null,
            'thumbnail' => '   ',
            'objectives' => null,
            'theory_content' => null,
            'tools_materials' => null,
            'activities' => null,
            'is_published' => true,
            'order_index' => 3,
        ]);

        $this->assertSame($updated, $result);
    }

    public function test_update_moves_lesson_to_new_topic_and_appends_order_index(): void
    {
        $lesson = new Lesson([
            'topic_id' => 1,
            'title' => 'Ánh sáng',
            'slug' => 'anh-sang',
            'is_published' => true,
            'order_index' => 2,
        ]);
        $lesson->id = 10;

        $targetTopic = new Topic(['grade_id' => 1, 'name' => 'Quang học', 'slug' => 'quang-hoc']);
        $targetTopic->id = 2;

        $updated = new Lesson([
            'topic_id' => 2,
            'title' => 'Ánh sáng',
            'slug' => 'anh-sang',
            'is_published' => true,
            'order_index' => 6,
        ]);
        $updated->id = 10;

        $this->lessonRepository->shouldReceive('findById')->once()->with(10)->andReturn($lesson);
        $this->topicService->shouldReceive('getById')->once()->with(2)->andReturn($targetTopic);
        $this->lessonRepository->shouldReceive('findByTitleInTopic')->once()->with(2, 'Ánh sáng', 10)->andReturnNull();
        $this->lessonRepository->shouldNotReceive('findBySlug');
        $this->lessonRepository->shouldReceive('getMaxOrderIndexByTopic')->once()->with(2)->andReturn(5);
        $this->lessonRepository
            ->shouldReceive('update')
            ->once()
            ->with($lesson, [
                'topic_id' => 2,
                'order_index' => 6,
            ])
            ->andReturn($updated);

        $result = $this->lessonService->update(10, ['topic_id' => 2]);

        $this->assertSame($updated, $result);
    }

    public function test_update_returns_existing_lesson_when_payload_is_empty_or_topic_unchanged(): void
    {
        $lesson = new Lesson(['topic_id' => 1, 'title' => 'Bài 1', 'slug' => 'bai-1', 'is_published' => false]);
        $lesson->id = 10;

        $this->lessonRepository->shouldReceive('findById')->twice()->with(10)->andReturn($lesson);
        $this->topicService->shouldNotReceive('getById');
        $this->lessonRepository->shouldNotReceive('update');

        $this->assertSame($lesson, $this->lessonService->update(10, []));
        $this->assertSame($lesson, $this->lessonService->update(10, ['topic_id' => 1]));
    }

    public function test_update_rejects_duplicate_slug(): void
    {
        $lesson = new Lesson(['topic_id' => 1, 'title' => 'Bài 1', 'slug' => 'bai-1', 'is_published' => false]);
        $lesson->id = 10;

        $other = new Lesson(['topic_id' => 2, 'title' => 'Ánh sáng', 'slug' => 'anh-sang']);
        $other->id = 20;

        $this->lessonRepository->shouldReceive('findById')->once()->with(10)->andReturn($lesson);
        $this->lessonRepository->shouldReceive('findByTitleInTopic')->once()->with(1, 'Anh sang', 10)->andReturnNull();
        $this->lessonRepository->shouldReceive('findBySlug')->once()->with('anh-sang', 10)->andReturn($other);
        $this->lessonRepository->shouldNotReceive('update');

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(LessonMessages::SLUG_EXISTS);

        $this->lessonService->update(10, ['title' => 'Anh sang']);
    }

    public function test_delete_succeeds_when_lesson_has_no_related_records(): void
    {
        $lesson = new Lesson(['topic_id' => 1, 'title' => 'Bài 1', 'slug' => 'bai-1', 'is_published' => false]);
        $lesson->id = 10;

        $this->lessonRepository->shouldReceive('findById')->once()->with(10)->andReturn($lesson);
        $this->lessonRepository->shouldReceive('hasQuestions')->once()->with($lesson)->andReturnFalse();
        $this->lessonRepository->shouldReceive('hasQuizAttempts')->once()->with($lesson)->andReturnFalse();
        $this->lessonRepository->shouldReceive('hasLessonProgress')->once()->with($lesson)->andReturnFalse();
        $this->lessonRepository->shouldReceive('delete')->once()->with($lesson);

        $this->lessonService->delete(10);
        $this->addToAssertionCount(1);
    }

    public function test_delete_rejects_when_lesson_has_questions_quiz_attempts_or_progress(): void
    {
        $lesson = new Lesson(['topic_id' => 1, 'title' => 'Bài 1', 'slug' => 'bai-1', 'is_published' => true]);
        $lesson->id = 10;

        $this->lessonRepository->shouldReceive('findById')->times(3)->with(10)->andReturn($lesson);
        $this->lessonRepository->shouldNotReceive('delete');

        $this->lessonRepository->shouldReceive('hasQuestions')->once()->with($lesson)->andReturnTrue();
        try {
            $this->lessonService->delete(10);
            $this->fail('Expected ApiException when lesson has questions');
        } catch (ApiException $e) {
            $this->assertSame(409, $e->statusCode);
            $this->assertSame(LessonMessages::HAS_QUESTIONS, $e->getMessage());
        }

        $this->lessonRepository->shouldReceive('hasQuestions')->once()->with($lesson)->andReturnFalse();
        $this->lessonRepository->shouldReceive('hasQuizAttempts')->once()->with($lesson)->andReturnTrue();
        try {
            $this->lessonService->delete(10);
            $this->fail('Expected ApiException when lesson has quiz attempts');
        } catch (ApiException $e) {
            $this->assertSame(409, $e->statusCode);
            $this->assertSame(LessonMessages::HAS_QUIZ_ATTEMPTS, $e->getMessage());
        }

        $this->lessonRepository->shouldReceive('hasQuestions')->once()->with($lesson)->andReturnFalse();
        $this->lessonRepository->shouldReceive('hasQuizAttempts')->once()->with($lesson)->andReturnFalse();
        $this->lessonRepository->shouldReceive('hasLessonProgress')->once()->with($lesson)->andReturnTrue();
        try {
            $this->lessonService->delete(10);
            $this->fail('Expected ApiException when lesson has progress');
        } catch (ApiException $e) {
            $this->assertSame(409, $e->statusCode);
            $this->assertSame(LessonMessages::HAS_PROGRESS, $e->getMessage());
        }
    }
}
