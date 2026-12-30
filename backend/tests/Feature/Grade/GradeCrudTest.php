<?php

namespace Tests\Feature\Grade;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\GradeMessages;
use App\Constants\Roles;
use App\Modules\Grade\Grade;
use App\Modules\Lesson\Lesson;
use App\Modules\Topic\Topic;
use App\Utils\JwtHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GradeCrudTest extends TestCase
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

    public function test_get_all_is_public_and_returns_grades_ordered_by_order_index_with_role_aware_counts(): void
    {
        $grade8 = Grade::create(['name' => 'Lớp 8', 'slug' => 'lop-8', 'order_index' => 3]);
        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade7 = Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        $topic1 = Topic::create(['grade_id' => $grade6->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $topic2 = Topic::create(['grade_id' => $grade6->id, 'name' => 'Chủ đề 2', 'slug' => 'chu-de-2', 'order_index' => 2]);

        Lesson::create(['topic_id' => $topic1->id, 'title' => 'Bài 1', 'slug' => 'bai-1', 'is_published' => true, 'order_index' => 1]);
        Lesson::create(['topic_id' => $topic1->id, 'title' => 'Bài 2', 'slug' => 'bai-2', 'is_published' => false, 'order_index' => 2]);
        Lesson::create(['topic_id' => $topic2->id, 'title' => 'Bài 3', 'slug' => 'bai-3', 'is_published' => true, 'order_index' => 1]);

        $publicResponse = $this->getJson('/api/v1/grades')
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => GradeMessages::GET_LIST_SUCCESS,
            ]);

        $ids = array_column($publicResponse->json('data'), 'id');
        $this->assertSame([$grade6->id, $grade7->id, $grade8->id], $ids);
        $this->assertSame(2, $publicResponse->json('data.0.topics_count'));
        $this->assertSame(2, $publicResponse->json('data.0.lessons_count'));
        $this->assertArrayNotHasKey('published_lessons_count', $publicResponse->json('data.0'));

        $studentResponse = $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->getJson('/api/v1/grades')
            ->assertOk();
        $this->assertSame(2, $studentResponse->json('data.0.lessons_count'));
        $this->assertArrayNotHasKey('published_lessons_count', $studentResponse->json('data.0'));

        $adminResponse = $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson('/api/v1/grades')
            ->assertOk();
        $this->assertSame(2, $adminResponse->json('data.0.topics_count'));
        $this->assertSame(3, $adminResponse->json('data.0.lessons_count'));
        $this->assertSame(2, $adminResponse->json('data.0.published_lessons_count'));

        $this->withHeader('Authorization', 'Bearer invalid.token.value')
            ->getJson('/api/v1/grades')
            ->assertStatus(401);
    }

    public function test_get_by_id_returns_grade_with_counts_for_public_and_admin(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);

        $topic = Topic::create([
            'grade_id' => $grade->id,
            'name' => 'Chất và sự biến đổi của chất',
            'slug' => 'chat-va-su-bien-doi-cua-chat',
            'order_index' => 1,
        ]);

        Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài công khai', 'slug' => 'bai-cong-khai', 'is_published' => true, 'order_index' => 1]);
        Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài nháp', 'slug' => 'bai-nhap', 'is_published' => false, 'order_index' => 2]);

        $this->getJson("/api/v1/grades/{$grade->id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => GradeMessages::GET_DETAIL_SUCCESS,
                'data' => [
                    'id' => $grade->id,
                    'name' => 'Lớp 6',
                    'slug' => 'lop-6',
                    'order_index' => 1,
                    'topics_count' => 1,
                    'lessons_count' => 1,
                ],
            ])
            ->assertJsonMissingPath('data.topics')
            ->assertJsonMissingPath('data.published_lessons_count');

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson("/api/v1/grades/{$grade->id}")
            ->assertOk()
            ->assertJson([
                'data' => [
                    'id' => $grade->id,
                    'topics_count' => 1,
                    'lessons_count' => 2,
                    'published_lessons_count' => 1,
                ],
            ])
            ->assertJsonMissingPath('data.topics');
    }

    public function test_get_by_id_returns_404_when_not_found(): void
    {
        $this->getJson('/api/v1/grades/99999')
            ->assertStatus(404)
            ->assertJson([
                'success' => false,
                'message' => GradeMessages::NOT_FOUND,
            ]);
    }

    public function test_create_requires_authentication_and_admin_role(): void
    {
        $this->postJson('/api/v1/grades', ['name' => 'Lớp 6'])
            ->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::UNAUTHORIZED,
            ]);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->postJson('/api/v1/grades', ['name' => 'Lớp 6'])
            ->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::FORBIDDEN_DEFAULT,
            ]);
    }

    public function test_create_auto_generates_slug_ignores_client_slug_and_appends_order_index(): void
    {
        Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 4]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/grades', [
                'name' => '  Lớp 7  ',
                'slug' => 'custom-hack-slug',
            ])
            ->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => GradeMessages::CREATE_SUCCESS,
                'data' => [
                    'name' => 'Lớp 7',
                    'slug' => 'lop-7',
                    'order_index' => 5,
                ],
            ]);

        $this->assertDatabaseHas('grades', [
            'name' => 'Lớp 7',
            'slug' => 'lop-7',
            'order_index' => 5,
        ]);
    }

    public function test_create_accepts_explicit_order_index(): void
    {
        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/grades', [
                'name' => 'Lớp 6',
                'order_index' => 10,
            ])
            ->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'name' => 'Lớp 6',
                    'slug' => 'lop-6',
                    'order_index' => 10,
                ],
            ]);
    }

    public function test_create_validates_payload_and_rejects_duplicates(): void
    {
        Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/grades', [])
            ->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::VALIDATION_ERROR,
            ])
            ->assertJsonStructure(['errors' => ['name']]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/grades', ['name' => 'Lớp 7', 'order_index' => -1])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['order_index']]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/grades', ['name' => '!!!'])
            ->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => GradeMessages::INVALID_NAME,
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/grades', ['name' => 'Lớp 6'])
            ->assertStatus(409)
            ->assertJson([
                'success' => false,
                'message' => GradeMessages::NAME_EXISTS,
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/grades', ['name' => 'Lop 6'])
            ->assertStatus(409)
            ->assertJson([
                'success' => false,
                'message' => GradeMessages::SLUG_EXISTS,
            ]);
    }

    public function test_update_requires_authentication_and_admin_role(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);

        $this->patchJson("/api/v1/grades/{$grade->id}", ['name' => 'Khối 6'])
            ->assertStatus(401);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->patchJson("/api/v1/grades/{$grade->id}", ['name' => 'Khối 6'])
            ->assertStatus(403);
    }

    public function test_update_regenerates_slug_and_ignores_client_slug(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/grades/{$grade->id}", [
                'name' => '  Khối 6  ',
                'slug' => 'should-be-ignored',
                'order_index' => 2,
            ])
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => GradeMessages::UPDATE_SUCCESS,
                'data' => [
                    'id' => $grade->id,
                    'name' => 'Khối 6',
                    'slug' => 'khoi-6',
                    'order_index' => 2,
                ],
            ]);

        $this->assertDatabaseHas('grades', [
            'id' => $grade->id,
            'name' => 'Khối 6',
            'slug' => 'khoi-6',
            'order_index' => 2,
        ]);
    }

    public function test_update_handles_partial_fields_self_name_duplicates_and_404(): void
    {
        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/grades/{$grade6->id}", ['order_index' => 9])
            ->assertOk()
            ->assertJson([
                'data' => [
                    'name' => 'Lớp 6',
                    'slug' => 'lop-6',
                    'order_index' => 9,
                ],
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/grades/{$grade6->id}", ['name' => 'Lớp 6'])
            ->assertOk();

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/grades/{$grade6->id}", ['name' => 'Lớp 7'])
            ->assertStatus(409)
            ->assertJson(['message' => GradeMessages::NAME_EXISTS]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/grades/{$grade6->id}", ['name' => 'Lop 7'])
            ->assertStatus(409)
            ->assertJson(['message' => GradeMessages::SLUG_EXISTS]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson('/api/v1/grades/99999', ['name' => 'Khối 9'])
            ->assertStatus(404)
            ->assertJson(['message' => GradeMessages::NOT_FOUND]);
    }

    public function test_delete_requires_authentication_and_admin_role(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);

        $this->deleteJson("/api/v1/grades/{$grade->id}")
            ->assertStatus(401);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->deleteJson("/api/v1/grades/{$grade->id}")
            ->assertStatus(403);
    }

    public function test_delete_succeeds_when_grade_has_no_topics(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->deleteJson("/api/v1/grades/{$grade->id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => GradeMessages::DELETE_SUCCESS,
            ]);

        $this->assertDatabaseMissing('grades', ['id' => $grade->id]);
    }

    public function test_delete_blocks_when_grade_has_topics_and_returns_404_when_missing(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);

        Topic::create([
            'grade_id' => $grade->id,
            'name' => 'Chủ đề 1',
            'slug' => 'chu-de-1',
            'order_index' => 1,
        ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->deleteJson("/api/v1/grades/{$grade->id}")
            ->assertStatus(409)
            ->assertJson([
                'success' => false,
                'message' => GradeMessages::HAS_TOPICS,
            ]);

        $this->assertDatabaseHas('grades', ['id' => $grade->id]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->deleteJson('/api/v1/grades/99999')
            ->assertStatus(404)
            ->assertJson([
                'success' => false,
                'message' => GradeMessages::NOT_FOUND,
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
