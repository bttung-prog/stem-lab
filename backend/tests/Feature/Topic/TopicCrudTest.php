<?php

namespace Tests\Feature\Topic;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\GradeMessages;
use App\Constants\Roles;
use App\Constants\TopicMessages;
use App\Modules\Grade\Grade;
use App\Modules\Lesson\Lesson;
use App\Modules\Topic\Topic;
use App\Utils\JwtHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TopicCrudTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'jwt.access_secret' => str_repeat('a', 64),
            'jwt.refresh_secret' => str_repeat('b', 64),
            'jwt.access_ttl' => 900,
            'jwt.refresh_ttl' => 604800,
            'jwt.issuer' => 'https://example.test',
        ]);
    }

    public function test_get_all_is_public_and_returns_topics_ordered_by_grade_and_order_index(): void
    {
        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade7 = Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        $g7t1 = Topic::create(['grade_id' => $grade7->id, 'name' => 'Lớp 7 - CĐ 1', 'slug' => 'lop-7-cd-1', 'order_index' => 1]);
        $g6t2 = Topic::create(['grade_id' => $grade6->id, 'name' => 'Lớp 6 - CĐ 2', 'slug' => 'lop-6-cd-2', 'order_index' => 2]);
        $g6t1 = Topic::create(['grade_id' => $grade6->id, 'name' => 'Lớp 6 - CĐ 1', 'slug' => 'lop-6-cd-1', 'order_index' => 1]);

        $response = $this->getJson('/api/v1/topics')
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => TopicMessages::GET_LIST_SUCCESS,
            ]);

        $ids = array_column($response->json('data'), 'id');
        $this->assertSame([$g6t1->id, $g6t2->id, $g7t1->id], $ids);
    }

    public function test_get_all_filters_by_grade_id_and_search_and_validates_query(): void
    {
        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade7 = Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        $g6t2 = Topic::create(['grade_id' => $grade6->id, 'name' => 'Năng lượng ánh sáng', 'slug' => 'nang-luong-anh-sang', 'order_index' => 2]);
        $g6t1 = Topic::create(['grade_id' => $grade6->id, 'name' => 'Chất và sự biến đổi', 'slug' => 'chat-va-su-bien-doi', 'order_index' => 1]);
        $g7t1 = Topic::create(['grade_id' => $grade7->id, 'name' => 'Năng lượng cơ học', 'slug' => 'nang-luong-co-hoc', 'order_index' => 1]);

        Lesson::create(['topic_id' => $g6t1->id, 'title' => 'Bài 1', 'slug' => 'bai-1', 'is_published' => true, 'order_index' => 1]);
        Lesson::create(['topic_id' => $g6t1->id, 'title' => 'Bài 2', 'slug' => 'bai-2', 'is_published' => false, 'order_index' => 2]);

        $response = $this->getJson("/api/v1/topics?grade_id={$grade6->id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => TopicMessages::GET_LIST_SUCCESS,
            ]);

        $ids = array_column($response->json('data'), 'id');
        $this->assertSame([$g6t1->id, $g6t2->id], $ids);
        $this->assertSame(1, $response->json('data.0.lessons_count'));
        $this->assertArrayNotHasKey('published_lessons_count', $response->json('data.0'));
        $this->assertSame([
            'id' => $grade6->id,
            'name' => 'Lớp 6',
            'slug' => 'lop-6',
        ], $response->json('data.0.grade'));

        $adminResponse = $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson("/api/v1/topics?grade_id={$grade6->id}")
            ->assertOk();
        $this->assertSame(2, $adminResponse->json('data.0.lessons_count'));
        $this->assertSame(1, $adminResponse->json('data.0.published_lessons_count'));

        $this->flushHeaders();
        $searchAll = $this->getJson('/api/v1/topics?search=Năng lượng')
            ->assertOk();
        $this->assertSame([$g6t2->id, $g7t1->id], array_column($searchAll->json('data'), 'id'));

        $searchInGrade = $this->getJson("/api/v1/topics?grade_id={$grade6->id}&search=ánh sáng")
            ->assertOk();
        $this->assertSame([$g6t2->id], array_column($searchInGrade->json('data'), 'id'));

        $this->getJson('/api/v1/topics?grade_id=99999')
            ->assertStatus(404)
            ->assertJson([
                'success' => false,
                'message' => GradeMessages::NOT_FOUND,
            ]);

        $this->getJson('/api/v1/topics?grade_id=abc')
            ->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::VALIDATION_ERROR,
            ])
            ->assertJsonStructure(['errors' => ['grade_id']]);

        $this->getJson('/api/v1/topics?grade_id=0&search='.str_repeat('a', 101))
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['grade_id', 'search']]);

        $this->withHeader('Authorization', 'Bearer invalid.token.value')
            ->getJson('/api/v1/topics')
            ->assertStatus(401);
    }

    public function test_get_by_id_returns_topic_with_grade_and_role_aware_counts(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create([
            'grade_id' => $grade->id,
            'name' => 'Chất và sự biến đổi của chất',
            'slug' => 'chat-va-su-bien-doi-cua-chat',
            'description' => 'Mô tả chủ đề',
            'highlights' => ['Thể của chất', 'Hỗn hợp'],
            'order_index' => 1,
        ]);

        Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài 1: Các thể của chất',
            'slug' => 'bai-1-cac-the-cua-chat',
            'is_published' => true,
            'order_index' => 1,
        ]);

        Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài 2: Bản nháp',
            'slug' => 'bai-2-ban-nhap',
            'is_published' => false,
            'order_index' => 2,
        ]);

        $this->getJson("/api/v1/topics/{$topic->id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => TopicMessages::GET_DETAIL_SUCCESS,
                'data' => [
                    'id' => $topic->id,
                    'grade_id' => $grade->id,
                    'name' => 'Chất và sự biến đổi của chất',
                    'slug' => 'chat-va-su-bien-doi-cua-chat',
                    'description' => 'Mô tả chủ đề',
                    'highlights' => ['Thể của chất', 'Hỗn hợp'],
                    'order_index' => 1,
                    'lessons_count' => 1,
                    'grade' => [
                        'id' => $grade->id,
                        'name' => 'Lớp 6',
                        'slug' => 'lop-6',
                    ],
                ],
            ])
            ->assertJsonMissingPath('data.lessons')
            ->assertJsonMissingPath('data.published_lessons_count');

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson("/api/v1/topics/{$topic->id}")
            ->assertOk()
            ->assertJson([
                'data' => [
                    'id' => $topic->id,
                    'lessons_count' => 2,
                    'published_lessons_count' => 1,
                    'grade' => [
                        'id' => $grade->id,
                        'name' => 'Lớp 6',
                        'slug' => 'lop-6',
                    ],
                ],
            ])
            ->assertJsonMissingPath('data.lessons');
    }

    public function test_get_by_id_returns_404_when_not_found(): void
    {
        $this->getJson('/api/v1/topics/99999')
            ->assertStatus(404)
            ->assertJson([
                'success' => false,
                'message' => TopicMessages::NOT_FOUND,
            ]);
    }

    public function test_create_requires_authentication_and_admin_role(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);

        $this->postJson('/api/v1/topics', ['grade_id' => $grade->id, 'name' => 'Năng lượng'])
            ->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::UNAUTHORIZED,
            ]);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->postJson('/api/v1/topics', ['grade_id' => $grade->id, 'name' => 'Năng lượng'])
            ->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::FORBIDDEN_DEFAULT,
            ]);
    }

    public function test_create_auto_generates_slug_ignores_client_slug_and_appends_order_index_per_grade(): void
    {
        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade7 = Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        Topic::create(['grade_id' => $grade6->id, 'name' => 'CĐ cũ Lớp 6', 'slug' => 'cd-cu-lop-6', 'order_index' => 4]);
        Topic::create(['grade_id' => $grade7->id, 'name' => 'CĐ cũ Lớp 7', 'slug' => 'cd-cu-lop-7', 'order_index' => 9]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/topics', [
                'grade_id' => $grade6->id,
                'name' => '  Năng lượng và sự biến đổi  ',
                'slug' => 'custom-hack-slug',
                'description' => '  Khám phá các dạng năng lượng  ',
                'highlights' => ['  Nhiệt năng  ', '  Quang năng  '],
            ])
            ->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => TopicMessages::CREATE_SUCCESS,
                'data' => [
                    'grade_id' => $grade6->id,
                    'name' => 'Năng lượng và sự biến đổi',
                    'slug' => 'nang-luong-va-su-bien-doi',
                    'description' => 'Khám phá các dạng năng lượng',
                    'highlights' => ['Nhiệt năng', 'Quang năng'],
                    'order_index' => 5,
                ],
            ]);

        $this->assertDatabaseHas('topics', [
            'grade_id' => $grade6->id,
            'name' => 'Năng lượng và sự biến đổi',
            'slug' => 'nang-luong-va-su-bien-doi',
            'order_index' => 5,
        ]);
    }

    public function test_create_accepts_explicit_zero_order_index(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề cũ', 'slug' => 'chu-de-cu', 'order_index' => 4]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/topics', [
                'grade_id' => $grade->id,
                'name' => 'Chủ đề mở đầu',
                'order_index' => 0,
            ])
            ->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'grade_id' => $grade->id,
                    'name' => 'Chủ đề mở đầu',
                    'slug' => 'chu-de-mo-dau',
                    'order_index' => 0,
                ],
            ]);

        $this->assertDatabaseHas('topics', [
            'grade_id' => $grade->id,
            'slug' => 'chu-de-mo-dau',
            'order_index' => 0,
        ]);
    }

    public function test_create_allows_same_name_and_slug_across_different_grades(): void
    {
        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade7 = Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        Topic::create([
            'grade_id' => $grade6->id,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'order_index' => 1,
        ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/topics', [
                'grade_id' => $grade7->id,
                'name' => 'Năng lượng',
            ])
            ->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'grade_id' => $grade7->id,
                    'name' => 'Năng lượng',
                    'slug' => 'nang-luong',
                    'order_index' => 1,
                ],
            ]);
    }

    public function test_create_validates_payload_checks_grade_and_rejects_duplicates_in_same_grade(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        Topic::create(['grade_id' => $grade->id, 'name' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 1]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/topics', [])
            ->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::VALIDATION_ERROR,
            ])
            ->assertJsonStructure(['errors' => ['grade_id', 'name']]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/topics', [
                'grade_id' => $grade->id,
                'name' => 'Vật sống',
                'highlights' => ['key' => 'not a list'],
            ])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['highlights']]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/topics', [
                'grade_id' => $grade->id,
                'name' => 'Vật sống',
                'highlights' => ['Hợp lệ', '   '],
            ])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['highlights.1']]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/topics', [
                'grade_id' => $grade->id,
                'name' => 'Vật sống',
                'order_index' => -1,
            ])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['order_index']]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/topics', [
                'grade_id' => 99999,
                'name' => 'Vật sống',
            ])
            ->assertStatus(404)
            ->assertJson([
                'success' => false,
                'message' => GradeMessages::NOT_FOUND,
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/topics', [
                'grade_id' => $grade->id,
                'name' => '!!!',
            ])
            ->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => TopicMessages::INVALID_NAME,
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/topics', [
                'grade_id' => $grade->id,
                'name' => 'Năng lượng',
            ])
            ->assertStatus(409)
            ->assertJson([
                'success' => false,
                'message' => TopicMessages::NAME_EXISTS,
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/topics', [
                'grade_id' => $grade->id,
                'name' => 'Nang luong',
            ])
            ->assertStatus(409)
            ->assertJson([
                'success' => false,
                'message' => TopicMessages::SLUG_EXISTS,
            ]);
    }

    public function test_update_requires_authentication_and_admin_role(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 1]);

        $this->patchJson("/api/v1/topics/{$topic->id}", ['name' => 'Vật sống'])
            ->assertStatus(401);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->patchJson("/api/v1/topics/{$topic->id}", ['name' => 'Vật sống'])
            ->assertStatus(403);
    }

    public function test_update_regenerates_slug_ignores_client_slug_and_clears_nullable_fields(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create([
            'grade_id' => $grade->id,
            'name' => 'Năng lượng',
            'slug' => 'nang-luong',
            'description' => 'Mô tả cũ',
            'highlights' => ['Mục 1'],
            'order_index' => 1,
        ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$topic->id}", [
                'name' => '  Năng lượng mới  ',
                'slug' => 'should-be-ignored',
                'description' => null,
                'highlights' => null,
                'order_index' => 3,
            ])
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => TopicMessages::UPDATE_SUCCESS,
                'data' => [
                    'id' => $topic->id,
                    'grade_id' => $grade->id,
                    'name' => 'Năng lượng mới',
                    'slug' => 'nang-luong-moi',
                    'description' => null,
                    'highlights' => null,
                    'order_index' => 3,
                ],
            ]);
    }

    public function test_update_handles_partial_fields_self_name_duplicates_and_404(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic1 = Topic::create(['grade_id' => $grade->id, 'name' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 1]);
        Topic::create(['grade_id' => $grade->id, 'name' => 'Vật sống', 'slug' => 'vat-song', 'order_index' => 2]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$topic1->id}", ['order_index' => 7])
            ->assertOk()
            ->assertJson([
                'data' => [
                    'name' => 'Năng lượng',
                    'slug' => 'nang-luong',
                    'order_index' => 7,
                ],
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$topic1->id}", ['name' => 'Năng lượng'])
            ->assertOk();

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$topic1->id}", ['name' => 'Vật sống'])
            ->assertStatus(409)
            ->assertJson(['message' => TopicMessages::NAME_EXISTS]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$topic1->id}", ['name' => 'Vat song'])
            ->assertStatus(409)
            ->assertJson(['message' => TopicMessages::SLUG_EXISTS]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson('/api/v1/topics/99999', ['name' => 'Chủ đề khác'])
            ->assertStatus(404)
            ->assertJson(['message' => TopicMessages::NOT_FOUND]);
    }

    public function test_update_moves_topic_between_grades_and_prevents_collisions(): void
    {
        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade7 = Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        $movable = Topic::create(['grade_id' => $grade6->id, 'name' => 'Trái Đất và bầu trời', 'slug' => 'trai-dat-va-bau-troi', 'order_index' => 1]);
        $colliding = Topic::create(['grade_id' => $grade6->id, 'name' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 2]);
        Topic::create(['grade_id' => $grade7->id, 'name' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 4]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$colliding->id}", ['grade_id' => $grade7->id])
            ->assertStatus(409)
            ->assertJson(['message' => TopicMessages::NAME_EXISTS]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$movable->id}", ['grade_id' => 99999])
            ->assertStatus(404)
            ->assertJson(['message' => GradeMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$movable->id}", ['grade_id' => $grade7->id])
            ->assertOk()
            ->assertJson([
                'data' => [
                    'id' => $movable->id,
                    'grade_id' => $grade7->id,
                    'name' => 'Trái Đất và bầu trời',
                    'slug' => 'trai-dat-va-bau-troi',
                    'order_index' => 5,
                ],
            ]);
    }

    public function test_update_moves_topic_with_explicit_order_index_and_rejects_slug_collision(): void
    {
        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade7 = Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        $slugColliding = Topic::create(['grade_id' => $grade6->id, 'name' => 'Nang luong', 'slug' => 'nang-luong', 'order_index' => 1]);
        $movable = Topic::create(['grade_id' => $grade6->id, 'name' => 'Vật sống', 'slug' => 'vat-song', 'order_index' => 2]);
        Topic::create(['grade_id' => $grade7->id, 'name' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 4]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$slugColliding->id}", ['grade_id' => $grade7->id])
            ->assertStatus(409)
            ->assertJson(['message' => TopicMessages::SLUG_EXISTS]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$movable->id}", [
                'grade_id' => $grade7->id,
                'order_index' => 2,
            ])
            ->assertOk()
            ->assertJson([
                'data' => [
                    'id' => $movable->id,
                    'grade_id' => $grade7->id,
                    'name' => 'Vật sống',
                    'slug' => 'vat-song',
                    'order_index' => 2,
                ],
            ]);
    }

    public function test_update_validates_payload_and_rejects_invalid_name_and_highlights(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 1]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$topic->id}", ['name' => '!!!'])
            ->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => TopicMessages::INVALID_NAME,
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$topic->id}", ['order_index' => null])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['order_index']]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$topic->id}", ['highlights' => [123]])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['highlights.0']]);

        $tooManyHighlights = array_map(fn (int $i) => "Mục {$i}", range(1, 21));

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/topics/{$topic->id}", ['highlights' => $tooManyHighlights])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['highlights']]);
    }

    public function test_delete_requires_authentication_and_admin_role(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 1]);

        $this->deleteJson("/api/v1/topics/{$topic->id}")
            ->assertStatus(401);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->deleteJson("/api/v1/topics/{$topic->id}")
            ->assertStatus(403);
    }

    public function test_delete_succeeds_when_topic_has_no_lessons(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 1]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->deleteJson("/api/v1/topics/{$topic->id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => TopicMessages::DELETE_SUCCESS,
            ]);

        $this->assertDatabaseMissing('topics', ['id' => $topic->id]);
    }

    public function test_delete_blocks_when_topic_has_lessons_and_returns_404_when_missing(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 1]);

        Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài 1: Năng lượng ánh sáng',
            'slug' => 'bai-1-nang-luong-anh-sang',
            'order_index' => 1,
        ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->deleteJson("/api/v1/topics/{$topic->id}")
            ->assertStatus(409)
            ->assertJson([
                'success' => false,
                'message' => TopicMessages::HAS_LESSONS,
            ]);

        $this->assertDatabaseHas('topics', ['id' => $topic->id]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->deleteJson('/api/v1/topics/99999')
            ->assertStatus(404)
            ->assertJson([
                'success' => false,
                'message' => TopicMessages::NOT_FOUND,
            ]);
    }

    private function adminToken(): string
    {
        return JwtHelper::generateAccessToken([
            'sub' => 1,
            'role' => Roles::ADMIN,
        ]);
    }

    private function studentToken(): string
    {
        return JwtHelper::generateAccessToken([
            'sub' => 2,
            'role' => Roles::STUDENT,
        ]);
    }
}
