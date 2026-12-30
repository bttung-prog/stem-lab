<?php

namespace Tests\Unit\Modules\Topic;

use App\Constants\GradeMessages;
use App\Constants\TopicMessages;
use App\Modules\Grade\Grade;
use App\Modules\Grade\GradeService;
use App\Modules\Topic\Topic;
use App\Modules\Topic\TopicRepository;
use App\Modules\Topic\TopicService;
use App\Utils\ApiException;
use Illuminate\Database\Eloquent\Collection;
use Mockery;
use Mockery\MockInterface;
use Tests\TestCase;

class TopicServiceTest extends TestCase
{
    private TopicRepository&MockInterface $topicRepository;

    private GradeService&MockInterface $gradeService;

    private TopicService $topicService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->topicRepository = Mockery::mock(TopicRepository::class);
        $this->gradeService = Mockery::mock(GradeService::class);
        $this->topicService = new TopicService($this->topicRepository, $this->gradeService);
    }

    public function test_create_trims_fields_generates_slug_and_auto_increments_order_index_by_grade(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade->id = 1;

        $created = new Topic([
            'grade_id' => 1,
            'name' => 'Chất và sự biến đổi của chất',
            'slug' => 'chat-va-su-bien-doi-cua-chat',
            'description' => 'Tìm hiểu tính chất của chất',
            'highlights' => ['Thể của chất', 'Sự chuyển thể'],
            'order_index' => 4,
        ]);

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->topicRepository
            ->shouldReceive('findByNameInGrade')
            ->once()
            ->with(1, 'Chất và sự biến đổi của chất')
            ->andReturnNull();

        $this->topicRepository
            ->shouldReceive('findBySlugInGrade')
            ->once()
            ->with(1, 'chat-va-su-bien-doi-cua-chat')
            ->andReturnNull();

        $this->topicRepository
            ->shouldReceive('getMaxOrderIndexByGrade')
            ->once()
            ->with(1)
            ->andReturn(3);

        $this->topicRepository
            ->shouldReceive('create')
            ->once()
            ->with([
                'grade_id' => 1,
                'name' => 'Chất và sự biến đổi của chất',
                'slug' => 'chat-va-su-bien-doi-cua-chat',
                'description' => 'Tìm hiểu tính chất của chất',
                'highlights' => ['Thể của chất', 'Sự chuyển thể'],
                'order_index' => 4,
            ])
            ->andReturn($created);

        $result = $this->topicService->create(
            gradeId: 1,
            name: '  Chất và sự biến đổi của chất  ',
            description: '  Tìm hiểu tính chất của chất  ',
            highlights: ['  Thể của chất  ', ' Sự chuyển thể '],
        );

        $this->assertSame($created, $result);
    }

    public function test_create_uses_explicit_order_index_and_normalizes_blank_description_to_null(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade->id = 1;

        $created = new Topic([
            'grade_id' => 1,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'description' => null,
            'highlights' => null,
            'order_index' => 10,
        ]);

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->topicRepository
            ->shouldReceive('findByNameInGrade')
            ->once()
            ->with(1, 'Năng lượng')
            ->andReturnNull();

        $this->topicRepository
            ->shouldReceive('findBySlugInGrade')
            ->once()
            ->with(1, 'nang-luong')
            ->andReturnNull();

        $this->topicRepository
            ->shouldNotReceive('getMaxOrderIndexByGrade');

        $this->topicRepository
            ->shouldReceive('create')
            ->once()
            ->with([
                'grade_id' => 1,
                'name' => 'Năng lượng',
                'slug' => 'nang-luong',
                'description' => null,
                'highlights' => null,
                'order_index' => 10,
            ])
            ->andReturn($created);

        $result = $this->topicService->create(
            gradeId: 1,
            name: 'Năng lượng',
            description: '   ',
            highlights: null,
            orderIndex: 10,
        );

        $this->assertSame($created, $result);
    }

    public function test_create_throws_404_when_grade_not_found(): void
    {
        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(999)
            ->andThrow(new ApiException(404, GradeMessages::NOT_FOUND));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(GradeMessages::NOT_FOUND);

        $this->topicService->create(999, 'Năng lượng');
    }

    public function test_create_rejects_name_that_produces_empty_slug(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        $this->expectExceptionMessage(TopicMessages::INVALID_NAME);

        $this->topicService->create(1, '!!!');
    }

    public function test_create_rejects_duplicate_name_in_same_grade(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $existing = new Topic(['grade_id' => 1, 'name' => 'Năng lượng', 'slug' => 'nang-luong']);

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->topicRepository
            ->shouldReceive('findByNameInGrade')
            ->once()
            ->with(1, 'Năng lượng')
            ->andReturn($existing);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(TopicMessages::NAME_EXISTS);

        $this->topicService->create(1, 'Năng lượng');
    }

    public function test_create_rejects_duplicate_slug_in_same_grade(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $existing = new Topic(['grade_id' => 1, 'name' => 'Năng lượng', 'slug' => 'nang-luong']);

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->topicRepository
            ->shouldReceive('findByNameInGrade')
            ->once()
            ->with(1, 'Nang luong')
            ->andReturnNull();

        $this->topicRepository
            ->shouldReceive('findBySlugInGrade')
            ->once()
            ->with(1, 'nang-luong')
            ->andReturn($existing);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(TopicMessages::SLUG_EXISTS);

        $this->topicService->create(1, 'Nang luong');
    }

    public function test_create_rejects_blank_highlight_item(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->topicRepository
            ->shouldReceive('findByNameInGrade')
            ->once()
            ->with(1, 'Năng lượng')
            ->andReturnNull();

        $this->topicRepository
            ->shouldReceive('findBySlugInGrade')
            ->once()
            ->with(1, 'nang-luong')
            ->andReturnNull();

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        $this->expectExceptionMessage(TopicMessages::INVALID_HIGHLIGHTS);

        $this->topicService->create(1, 'Năng lượng', null, ['Mục 1', '   ']);
    }

    public function test_get_all_returns_formatted_topics_without_grade_filter(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $topic1 = new Topic(['grade_id' => 1, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $topic1->id = 10;
        $topic1->setAttribute('lessons_count', '4');
        $topic1->setAttribute('published_lessons_count', '2');
        $topic1->setRelation('grade', $grade);

        $collection = new Collection([$topic1]);

        $this->gradeService->shouldNotReceive('getById');

        $this->topicRepository
            ->shouldReceive('findAll')
            ->once()
            ->with(null, null, false)
            ->andReturn($collection);

        $publicResult = $this->topicService->getAll(search: '   ', isAdmin: false);
        $this->assertCount(1, $publicResult);
        $this->assertSame(4, $publicResult[0]['lessons_count']);
        $this->assertArrayNotHasKey('published_lessons_count', $publicResult[0]);
        $this->assertSame(['id' => 1, 'name' => 'Lớp 6', 'slug' => 'lop-6'], $publicResult[0]['grade']);

        $this->topicRepository
            ->shouldReceive('findAll')
            ->once()
            ->with(null, 'Chủ đề', true)
            ->andReturn($collection);

        $adminResult = $this->topicService->getAll(search: '  Chủ đề  ', isAdmin: true);
        $this->assertSame(2, $adminResult[0]['published_lessons_count']);
    }

    public function test_get_all_verifies_grade_and_returns_filtered_topics(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $topic = new Topic(['grade_id' => 1, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $topic->id = 10;
        $topic->setAttribute('lessons_count', 3);
        $topic->setRelation('grade', $grade);

        $collection = new Collection([$topic]);

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->topicRepository
            ->shouldReceive('findAll')
            ->once()
            ->with(1, null, false)
            ->andReturn($collection);

        $result = $this->topicService->getAll(1);
        $this->assertCount(1, $result);
        $this->assertSame(10, $result[0]['id']);
        $this->assertSame(3, $result[0]['lessons_count']);
    }

    public function test_get_detail_by_id_returns_counts_and_grade_and_throws_404_when_missing(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $topic = new Topic(['grade_id' => 1, 'name' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 1]);
        $topic->id = 10;
        $topic->setAttribute('lessons_count', 5);
        $topic->setAttribute('published_lessons_count', 3);
        $topic->setRelation('grade', $grade);

        $this->topicRepository
            ->shouldReceive('findByIdWithCounts')
            ->once()
            ->with(10, true)
            ->andReturn($topic);

        $detail = $this->topicService->getDetailById(10, true);
        $this->assertSame(10, $detail['id']);
        $this->assertSame(5, $detail['lessons_count']);
        $this->assertSame(3, $detail['published_lessons_count']);
        $this->assertSame(['id' => 1, 'name' => 'Lớp 6', 'slug' => 'lop-6'], $detail['grade']);

        $this->topicRepository
            ->shouldReceive('findByIdWithCounts')
            ->once()
            ->with(999, false)
            ->andReturnNull();

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(TopicMessages::NOT_FOUND);

        $this->topicService->getDetailById(999, false);
    }

    public function test_get_all_throws_404_when_filtered_grade_not_found(): void
    {
        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(999)
            ->andThrow(new ApiException(404, GradeMessages::NOT_FOUND));

        $this->topicRepository->shouldNotReceive('findAll');

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(GradeMessages::NOT_FOUND);

        $this->topicService->getAll(999);
    }

    public function test_get_by_id_returns_topic_when_found(): void
    {
        $topic = new Topic(['grade_id' => 1, 'name' => 'Năng lượng', 'slug' => 'nang-luong']);
        $topic->id = 10;

        $this->topicRepository
            ->shouldReceive('findById')
            ->once()
            ->with(10)
            ->andReturn($topic);

        $this->assertSame($topic, $this->topicService->getById(10));
    }

    public function test_get_by_id_throws_not_found_when_missing(): void
    {
        $this->topicRepository
            ->shouldReceive('findById')
            ->once()
            ->with(999)
            ->andReturnNull();

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(TopicMessages::NOT_FOUND);

        $this->topicService->getById(999);
    }

    public function test_update_regenerates_slug_and_normalizes_optional_fields(): void
    {
        $topic = new Topic([
            'grade_id' => 1,
            'name' => 'Chủ đề cũ',
            'slug' => 'chu-de-cu',
            'description' => 'Mô tả cũ',
            'highlights' => ['Cũ'],
            'order_index' => 1,
        ]);
        $topic->id = 10;

        $updated = new Topic([
            'grade_id' => 1,
            'name' => 'Chủ đề mới',
            'slug' => 'chu-de-moi',
            'description' => 'Mô tả mới',
            'highlights' => ['Mới 1', 'Mới 2'],
            'order_index' => 2,
        ]);
        $updated->id = 10;

        $this->topicRepository
            ->shouldReceive('findById')
            ->once()
            ->with(10)
            ->andReturn($topic);

        $this->topicRepository
            ->shouldReceive('findByNameInGrade')
            ->once()
            ->with(1, 'Chủ đề mới', 10)
            ->andReturnNull();

        $this->topicRepository
            ->shouldReceive('findBySlugInGrade')
            ->once()
            ->with(1, 'chu-de-moi', 10)
            ->andReturnNull();

        $this->topicRepository
            ->shouldReceive('update')
            ->once()
            ->with($topic, [
                'name' => 'Chủ đề mới',
                'slug' => 'chu-de-moi',
                'description' => 'Mô tả mới',
                'highlights' => ['Mới 1', 'Mới 2'],
                'order_index' => 2,
            ])
            ->andReturn($updated);

        $result = $this->topicService->update(10, [
            'name' => '  Chủ đề mới  ',
            'description' => '  Mô tả mới  ',
            'highlights' => [' Mới 1 ', '  Mới 2  '],
            'order_index' => 2,
        ]);

        $this->assertSame($updated, $result);
    }

    public function test_update_moves_topic_to_new_grade_checks_uniqueness_and_appends_order_index(): void
    {
        $topic = new Topic([
            'grade_id' => 1,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'order_index' => 2,
        ]);
        $topic->id = 10;

        $targetGrade = new Grade(['name' => 'Lớp 7', 'slug' => 'lop-7']);
        $targetGrade->id = 2;

        $updated = new Topic([
            'grade_id' => 2,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'order_index' => 5,
        ]);
        $updated->id = 10;

        $this->topicRepository
            ->shouldReceive('findById')
            ->once()
            ->with(10)
            ->andReturn($topic);

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(2)
            ->andReturn($targetGrade);

        $this->topicRepository
            ->shouldReceive('findByNameInGrade')
            ->once()
            ->with(2, 'Năng lượng', 10)
            ->andReturnNull();

        $this->topicRepository
            ->shouldReceive('findBySlugInGrade')
            ->once()
            ->with(2, 'nang-luong', 10)
            ->andReturnNull();

        $this->topicRepository
            ->shouldReceive('getMaxOrderIndexByGrade')
            ->once()
            ->with(2)
            ->andReturn(4);

        $this->topicRepository
            ->shouldReceive('update')
            ->once()
            ->with($topic, [
                'grade_id' => 2,
                'order_index' => 5,
            ])
            ->andReturn($updated);

        $result = $this->topicService->update(10, ['grade_id' => 2]);

        $this->assertSame($updated, $result);
    }

    public function test_update_moves_topic_to_new_grade_with_explicit_order_index(): void
    {
        $topic = new Topic([
            'grade_id' => 1,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'order_index' => 2,
        ]);
        $topic->id = 10;

        $targetGrade = new Grade(['name' => 'Lớp 7', 'slug' => 'lop-7']);
        $targetGrade->id = 2;

        $updated = new Topic([
            'grade_id' => 2,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'order_index' => 0,
        ]);
        $updated->id = 10;

        $this->topicRepository
            ->shouldReceive('findById')
            ->once()
            ->with(10)
            ->andReturn($topic);

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(2)
            ->andReturn($targetGrade);

        $this->topicRepository
            ->shouldReceive('findByNameInGrade')
            ->once()
            ->with(2, 'Năng lượng', 10)
            ->andReturnNull();

        $this->topicRepository
            ->shouldReceive('findBySlugInGrade')
            ->once()
            ->with(2, 'nang-luong', 10)
            ->andReturnNull();

        $this->topicRepository->shouldNotReceive('getMaxOrderIndexByGrade');

        $this->topicRepository
            ->shouldReceive('update')
            ->once()
            ->with($topic, [
                'grade_id' => 2,
                'order_index' => 0,
            ])
            ->andReturn($updated);

        $result = $this->topicService->update(10, [
            'grade_id' => 2,
            'order_index' => 0,
        ]);

        $this->assertSame($updated, $result);
    }

    public function test_update_rejects_duplicate_name_when_moving_to_new_grade(): void
    {
        $topic = new Topic([
            'grade_id' => 1,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'order_index' => 1,
        ]);
        $topic->id = 10;

        $targetGrade = new Grade(['name' => 'Lớp 7', 'slug' => 'lop-7']);
        $targetGrade->id = 2;

        $existingInTarget = new Topic([
            'grade_id' => 2,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
        ]);
        $existingInTarget->id = 20;

        $this->topicRepository
            ->shouldReceive('findById')
            ->once()
            ->with(10)
            ->andReturn($topic);

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(2)
            ->andReturn($targetGrade);

        $this->topicRepository
            ->shouldReceive('findByNameInGrade')
            ->once()
            ->with(2, 'Năng lượng', 10)
            ->andReturn($existingInTarget);

        $this->topicRepository->shouldNotReceive('update');

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(TopicMessages::NAME_EXISTS);

        $this->topicService->update(10, ['grade_id' => 2]);
    }

    public function test_update_rejects_duplicate_slug_when_moving_to_new_grade(): void
    {
        $topic = new Topic([
            'grade_id' => 1,
            'name' => 'Nang luong',
            'slug' => 'nang-luong',
            'order_index' => 1,
        ]);
        $topic->id = 10;

        $targetGrade = new Grade(['name' => 'Lớp 7', 'slug' => 'lop-7']);
        $targetGrade->id = 2;

        $existingInTarget = new Topic([
            'grade_id' => 2,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
        ]);
        $existingInTarget->id = 20;

        $this->topicRepository
            ->shouldReceive('findById')
            ->once()
            ->with(10)
            ->andReturn($topic);

        $this->gradeService
            ->shouldReceive('getById')
            ->once()
            ->with(2)
            ->andReturn($targetGrade);

        $this->topicRepository
            ->shouldReceive('findByNameInGrade')
            ->once()
            ->with(2, 'Nang luong', 10)
            ->andReturnNull();

        $this->topicRepository
            ->shouldReceive('findBySlugInGrade')
            ->once()
            ->with(2, 'nang-luong', 10)
            ->andReturn($existingInTarget);

        $this->topicRepository->shouldNotReceive('update');

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(TopicMessages::SLUG_EXISTS);

        $this->topicService->update(10, ['grade_id' => 2]);
    }

    public function test_update_rejects_name_that_produces_empty_slug(): void
    {
        $topic = new Topic([
            'grade_id' => 1,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'order_index' => 1,
        ]);
        $topic->id = 10;

        $this->topicRepository
            ->shouldReceive('findById')
            ->once()
            ->with(10)
            ->andReturn($topic);

        $this->topicRepository->shouldNotReceive('update');

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        $this->expectExceptionMessage(TopicMessages::INVALID_NAME);

        $this->topicService->update(10, ['name' => '!!!']);
    }

    public function test_update_rejects_non_array_highlights(): void
    {
        $topic = new Topic([
            'grade_id' => 1,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'order_index' => 1,
        ]);
        $topic->id = 10;

        $this->topicRepository
            ->shouldReceive('findById')
            ->once()
            ->with(10)
            ->andReturn($topic);

        $this->topicRepository->shouldNotReceive('update');

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        $this->expectExceptionMessage(TopicMessages::INVALID_HIGHLIGHTS);

        $this->topicService->update(10, ['highlights' => 'not-an-array']);
    }

    public function test_update_allows_clearing_nullable_description_and_highlights(): void
    {
        $topic = new Topic([
            'grade_id' => 1,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'description' => 'Mô tả cũ',
            'highlights' => ['Mục 1'],
            'order_index' => 1,
        ]);
        $topic->id = 10;

        $updated = new Topic([
            'grade_id' => 1,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'description' => null,
            'highlights' => null,
            'order_index' => 1,
        ]);
        $updated->id = 10;

        $this->topicRepository
            ->shouldReceive('findById')
            ->once()
            ->with(10)
            ->andReturn($topic);

        $this->topicRepository
            ->shouldReceive('update')
            ->once()
            ->with($topic, [
                'description' => null,
                'highlights' => null,
            ])
            ->andReturn($updated);

        $result = $this->topicService->update(10, [
            'description' => null,
            'highlights' => null,
        ]);

        $this->assertSame($updated, $result);
    }

    public function test_update_returns_existing_topic_when_payload_is_empty_or_grade_unchanged(): void
    {
        $topic = new Topic([
            'grade_id' => 1,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'order_index' => 1,
        ]);
        $topic->id = 10;

        $this->topicRepository
            ->shouldReceive('findById')
            ->twice()
            ->with(10)
            ->andReturn($topic);

        $this->gradeService->shouldNotReceive('getById');
        $this->topicRepository->shouldNotReceive('update');

        $this->assertSame($topic, $this->topicService->update(10, []));
        $this->assertSame($topic, $this->topicService->update(10, ['grade_id' => 1]));
    }

    public function test_delete_succeeds_when_topic_has_no_lessons(): void
    {
        $topic = new Topic(['grade_id' => 1, 'name' => 'Năng lượng', 'slug' => 'nang-luong']);
        $topic->id = 10;

        $this->topicRepository
            ->shouldReceive('findById')
            ->once()
            ->with(10)
            ->andReturn($topic);

        $this->topicRepository
            ->shouldReceive('hasLessons')
            ->once()
            ->with($topic)
            ->andReturnFalse();

        $this->topicRepository
            ->shouldReceive('delete')
            ->once()
            ->with($topic);

        $this->topicService->delete(10);
        $this->addToAssertionCount(1);
    }

    public function test_delete_rejects_when_topic_has_lessons(): void
    {
        $topic = new Topic(['grade_id' => 1, 'name' => 'Năng lượng', 'slug' => 'nang-luong']);
        $topic->id = 10;

        $this->topicRepository
            ->shouldReceive('findById')
            ->once()
            ->with(10)
            ->andReturn($topic);

        $this->topicRepository
            ->shouldReceive('hasLessons')
            ->once()
            ->with($topic)
            ->andReturnTrue();

        $this->topicRepository->shouldNotReceive('delete');

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(TopicMessages::HAS_LESSONS);

        $this->topicService->delete(10);
    }
}
