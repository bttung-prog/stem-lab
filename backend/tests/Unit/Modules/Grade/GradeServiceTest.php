<?php

namespace Tests\Unit\Modules\Grade;

use App\Constants\GradeMessages;
use App\Modules\Grade\Grade;
use App\Modules\Grade\GradeRepository;
use App\Modules\Grade\GradeService;
use App\Utils\ApiException;
use Illuminate\Database\Eloquent\Collection;
use Mockery;
use Mockery\MockInterface;
use Tests\TestCase;

class GradeServiceTest extends TestCase
{
    private GradeRepository&MockInterface $gradeRepository;

    private GradeService $gradeService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->gradeRepository = Mockery::mock(GradeRepository::class);
        $this->gradeService = new GradeService($this->gradeRepository);
    }

    public function test_create_trims_name_generates_slug_and_auto_increments_order_index(): void
    {
        $created = new Grade([
            'name' => 'Lớp 6',
            'slug' => 'lop-6',
            'order_index' => 5,
        ]);

        $this->gradeRepository
            ->shouldReceive('findByName')
            ->once()
            ->with('Lớp 6')
            ->andReturnNull();

        $this->gradeRepository
            ->shouldReceive('findBySlug')
            ->once()
            ->with('lop-6')
            ->andReturnNull();

        $this->gradeRepository
            ->shouldReceive('getMaxOrderIndex')
            ->once()
            ->andReturn(4);

        $this->gradeRepository
            ->shouldReceive('create')
            ->once()
            ->with([
                'name' => 'Lớp 6',
                'slug' => 'lop-6',
                'order_index' => 5,
            ])
            ->andReturn($created);

        $result = $this->gradeService->create('  Lớp 6  ');

        $this->assertSame($created, $result);
    }

    public function test_create_uses_explicit_order_index_when_provided(): void
    {
        $created = new Grade([
            'name' => 'Lớp 10',
            'slug' => 'lop-10',
            'order_index' => 10,
        ]);

        $this->gradeRepository
            ->shouldReceive('findByName')
            ->once()
            ->with('Lớp 10')
            ->andReturnNull();

        $this->gradeRepository
            ->shouldReceive('findBySlug')
            ->once()
            ->with('lop-10')
            ->andReturnNull();

        $this->gradeRepository
            ->shouldNotReceive('getMaxOrderIndex');

        $this->gradeRepository
            ->shouldReceive('create')
            ->once()
            ->with([
                'name' => 'Lớp 10',
                'slug' => 'lop-10',
                'order_index' => 10,
            ])
            ->andReturn($created);

        $result = $this->gradeService->create('Lớp 10', 10);

        $this->assertSame($created, $result);
    }

    public function test_create_rejects_name_that_produces_empty_slug(): void
    {
        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        $this->expectExceptionMessage(GradeMessages::INVALID_NAME);

        $this->gradeService->create('!!!');
    }

    public function test_create_rejects_duplicate_name(): void
    {
        $existing = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);

        $this->gradeRepository
            ->shouldReceive('findByName')
            ->once()
            ->with('Lớp 6')
            ->andReturn($existing);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(GradeMessages::NAME_EXISTS);

        $this->gradeService->create('Lớp 6');
    }

    public function test_create_rejects_duplicate_slug(): void
    {
        $existing = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);

        $this->gradeRepository
            ->shouldReceive('findByName')
            ->once()
            ->with('Lop 6')
            ->andReturnNull();

        $this->gradeRepository
            ->shouldReceive('findBySlug')
            ->once()
            ->with('lop-6')
            ->andReturn($existing);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(GradeMessages::SLUG_EXISTS);

        $this->gradeService->create('Lop 6');
    }

    public function test_get_all_returns_formatted_grades_with_role_aware_counts(): void
    {
        $grade6 = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade6->id = 1;
        $grade6->setAttribute('topics_count', '2');
        $grade6->setAttribute('lessons_count', '5');
        $grade6->setAttribute('published_lessons_count', '3');

        $collection = new Collection([$grade6]);

        $this->gradeRepository
            ->shouldReceive('findAll')
            ->once()
            ->with(false)
            ->andReturn($collection);

        $publicResult = $this->gradeService->getAll(false);
        $this->assertCount(1, $publicResult);
        $this->assertSame(2, $publicResult[0]['topics_count']);
        $this->assertSame(5, $publicResult[0]['lessons_count']);
        $this->assertArrayNotHasKey('published_lessons_count', $publicResult[0]);

        $this->gradeRepository
            ->shouldReceive('findAll')
            ->once()
            ->with(true)
            ->andReturn($collection);

        $adminResult = $this->gradeService->getAll(true);
        $this->assertSame(3, $adminResult[0]['published_lessons_count']);
    }

    public function test_get_detail_by_id_returns_counts_and_throws_404_when_missing(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade->id = 1;
        $grade->setAttribute('topics_count', 3);
        $grade->setAttribute('lessons_count', 10);
        $grade->setAttribute('published_lessons_count', 7);

        $this->gradeRepository
            ->shouldReceive('findByIdWithCounts')
            ->once()
            ->with(1, true)
            ->andReturn($grade);

        $detail = $this->gradeService->getDetailById(1, true);
        $this->assertSame(1, $detail['id']);
        $this->assertSame(3, $detail['topics_count']);
        $this->assertSame(10, $detail['lessons_count']);
        $this->assertSame(7, $detail['published_lessons_count']);

        $this->gradeRepository
            ->shouldReceive('findByIdWithCounts')
            ->once()
            ->with(999, false)
            ->andReturnNull();

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(GradeMessages::NOT_FOUND);

        $this->gradeService->getDetailById(999, false);
    }

    public function test_get_by_id_returns_grade_when_found(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $this->gradeRepository
            ->shouldReceive('findById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->assertSame($grade, $this->gradeService->getById(1));
    }

    public function test_get_by_id_throws_not_found_when_missing(): void
    {
        $this->gradeRepository
            ->shouldReceive('findById')
            ->once()
            ->with(999)
            ->andReturnNull();

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(GradeMessages::NOT_FOUND);

        $this->gradeService->getById(999);
    }

    public function test_update_regenerates_slug_when_name_changes(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade->id = 1;

        $updated = new Grade(['name' => 'Khối 6', 'slug' => 'khoi-6', 'order_index' => 2]);
        $updated->id = 1;

        $this->gradeRepository
            ->shouldReceive('findById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->gradeRepository
            ->shouldReceive('findByName')
            ->once()
            ->with('Khối 6', 1)
            ->andReturnNull();

        $this->gradeRepository
            ->shouldReceive('findBySlug')
            ->once()
            ->with('khoi-6', 1)
            ->andReturnNull();

        $this->gradeRepository
            ->shouldReceive('update')
            ->once()
            ->with($grade, [
                'name' => 'Khối 6',
                'slug' => 'khoi-6',
                'order_index' => 2,
            ])
            ->andReturn($updated);

        $result = $this->gradeService->update(1, [
            'name' => '  Khối 6  ',
            'order_index' => 2,
        ]);

        $this->assertSame($updated, $result);
    }

    public function test_update_returns_existing_grade_when_payload_is_empty(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade->id = 1;

        $this->gradeRepository
            ->shouldReceive('findById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->gradeRepository
            ->shouldNotReceive('update');

        $this->assertSame($grade, $this->gradeService->update(1, []));
    }

    public function test_update_rejects_duplicate_name_of_another_grade(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $other = new Grade(['name' => 'Lớp 7', 'slug' => 'lop-7']);
        $other->id = 2;

        $this->gradeRepository
            ->shouldReceive('findById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->gradeRepository
            ->shouldReceive('findByName')
            ->once()
            ->with('Lớp 7', 1)
            ->andReturn($other);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(GradeMessages::NAME_EXISTS);

        $this->gradeService->update(1, ['name' => 'Lớp 7']);
    }

    public function test_update_rejects_duplicate_slug_of_another_grade(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $other = new Grade(['name' => 'Lớp 7', 'slug' => 'lop-7']);
        $other->id = 2;

        $this->gradeRepository
            ->shouldReceive('findById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->gradeRepository
            ->shouldReceive('findByName')
            ->once()
            ->with('Lop 7', 1)
            ->andReturnNull();

        $this->gradeRepository
            ->shouldReceive('findBySlug')
            ->once()
            ->with('lop-7', 1)
            ->andReturn($other);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(GradeMessages::SLUG_EXISTS);

        $this->gradeService->update(1, ['name' => 'Lop 7']);
    }

    public function test_delete_deletes_grade_when_no_topics_exist(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $this->gradeRepository
            ->shouldReceive('findById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->gradeRepository
            ->shouldReceive('hasTopics')
            ->once()
            ->with($grade)
            ->andReturnFalse();

        $this->gradeRepository
            ->shouldReceive('delete')
            ->once()
            ->with($grade);

        $this->gradeService->delete(1);
        $this->addToAssertionCount(1);
    }

    public function test_delete_rejects_grade_with_existing_topics(): void
    {
        $grade = new Grade(['name' => 'Lớp 6', 'slug' => 'lop-6']);
        $grade->id = 1;

        $this->gradeRepository
            ->shouldReceive('findById')
            ->once()
            ->with(1)
            ->andReturn($grade);

        $this->gradeRepository
            ->shouldReceive('hasTopics')
            ->once()
            ->with($grade)
            ->andReturnTrue();

        $this->gradeRepository
            ->shouldNotReceive('delete');

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(GradeMessages::HAS_TOPICS);

        $this->gradeService->delete(1);
    }
}
