<?php

namespace Tests\Feature\Lesson;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\GradeMessages;
use App\Constants\LessonMessages;
use App\Constants\Roles;
use App\Constants\TopicMessages;
use App\Modules\Grade\Grade;
use App\Modules\Lesson\Lesson;
use App\Modules\LessonProgress\LessonProgress;
use App\Modules\Quiz\Question;
use App\Modules\Quiz\QuizAttempt;
use App\Modules\Topic\Topic;
use App\Modules\User\User;
use App\Utils\JwtHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LessonCrudTest extends TestCase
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

    public function test_get_all_for_guest_and_student_returns_only_published_summary_lessons_ordered_correctly(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic1 = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $topic2 = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 2', 'slug' => 'chu-de-2', 'order_index' => 2]);

        $t2Published = Lesson::create([
            'topic_id' => $topic2->id,
            'title' => 'Bài T2-1',
            'slug' => 'bai-t2-1',
            'objectives' => ['Mục tiêu 1'],
            'theory_content' => [['heading' => 'Lý thuyết', 'body' => 'Nội dung dài']],
            'tools_materials' => ['Dụng cụ 1'],
            'activities' => [['title' => 'Hoạt động 1', 'description' => null, 'simulation_key' => 'sim-1']],
            'is_published' => true,
            'order_index' => 1,
        ]);

        $t1Published2 = Lesson::create([
            'topic_id' => $topic1->id,
            'title' => 'Bài T1-2',
            'slug' => 'bai-t1-2',
            'is_published' => true,
            'order_index' => 2,
        ]);

        $t1Published1 = Lesson::create([
            'topic_id' => $topic1->id,
            'title' => 'Bài T1-1',
            'slug' => 'bai-t1-1',
            'is_published' => true,
            'order_index' => 1,
        ]);

        Lesson::create([
            'topic_id' => $topic1->id,
            'title' => 'Bài nháp',
            'slug' => 'bai-nhap',
            'is_published' => false,
            'order_index' => 0,
        ]);

        $guestResponse = $this->getJson('/api/v1/lessons')
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => LessonMessages::GET_LIST_SUCCESS,
            ]);

        $this->assertSame(
            [$t1Published1->id, $t1Published2->id, $t2Published->id],
            array_column($guestResponse->json('data'), 'id'),
        );

        foreach ($guestResponse->json('data') as $item) {
            $this->assertArrayNotHasKey('objectives', $item);
            $this->assertArrayNotHasKey('theory_content', $item);
            $this->assertArrayNotHasKey('tools_materials', $item);
            $this->assertArrayNotHasKey('activities', $item);
        }

        $studentResponse = $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->getJson('/api/v1/lessons')
            ->assertOk();

        $this->assertSame(
            [$t1Published1->id, $t1Published2->id, $t2Published->id],
            array_column($studentResponse->json('data'), 'id'),
        );

        $this->getJson('/api/v1/lessons?is_published=false')
            ->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::FORBIDDEN_DEFAULT,
            ]);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->getJson('/api/v1/lessons?is_published=0')
            ->assertStatus(403);
    }

    public function test_get_all_for_admin_returns_all_and_supports_topic_and_publish_filters_and_validation(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic1 = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $topic2 = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 2', 'slug' => 'chu-de-2', 'order_index' => 2]);

        $published = Lesson::create([
            'topic_id' => $topic1->id,
            'title' => 'Bài đã xuất bản',
            'slug' => 'bai-da-xuat-ban',
            'is_published' => true,
            'order_index' => 1,
        ]);
        $draft = Lesson::create([
            'topic_id' => $topic1->id,
            'title' => 'Bài nháp',
            'slug' => 'bai-nhap',
            'is_published' => false,
            'order_index' => 2,
        ]);
        $otherTopic = Lesson::create([
            'topic_id' => $topic2->id,
            'title' => 'Bài chủ đề 2',
            'slug' => 'bai-chu-de-2',
            'is_published' => true,
            'order_index' => 1,
        ]);

        $allForAdmin = $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson('/api/v1/lessons')
            ->assertOk();
        $this->assertSame(
            [$published->id, $draft->id, $otherTopic->id],
            array_column($allForAdmin->json('data'), 'id'),
        );

        $draftsForAdmin = $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson("/api/v1/lessons?topic_id={$topic1->id}&is_published=false")
            ->assertOk();
        $this->assertSame([$draft->id], array_column($draftsForAdmin->json('data'), 'id'));

        $publishedForTopic1 = $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson("/api/v1/lessons?topic_id={$topic1->id}&is_published=1")
            ->assertOk();
        $this->assertSame([$published->id], array_column($publishedForTopic1->json('data'), 'id'));

        $this->getJson('/api/v1/lessons?topic_id=99999')
            ->assertStatus(404)
            ->assertJson([
                'success' => false,
                'message' => TopicMessages::NOT_FOUND,
            ]);

        $this->getJson('/api/v1/lessons?topic_id=abc&is_published=maybe')
            ->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::VALIDATION_ERROR,
            ])
            ->assertJsonStructure(['errors' => ['topic_id', 'is_published']]);

        $this->withHeader('Authorization', 'Bearer invalid.token.value')
            ->getJson('/api/v1/lessons')
            ->assertStatus(401);
    }

    public function test_get_by_id_and_slug_enforce_publish_visibility_and_return_full_lesson_columns(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);

        $published = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài 1: Các thể của chất',
            'slug' => 'bai-1-cac-the-cua-chat',
            'description' => 'Mô tả bài học',
            'thumbnail' => '/images/chat.png',
            'objectives' => ['Nhận biết 3 thể của chất'],
            'theory_content' => [['heading' => 'Khái niệm', 'body' => 'Chất tồn tại ở 3 thể']],
            'tools_materials' => ['Cốc thủy tinh'],
            'activities' => [['title' => 'Mô phỏng', 'description' => 'Thay đổi nhiệt độ', 'simulation_key' => 'states-of-matter']],
            'is_published' => true,
            'order_index' => 1,
        ]);

        $draft = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài 2: Nháp',
            'slug' => 'bai-2-nhap',
            'is_published' => false,
            'order_index' => 2,
        ]);

        Question::create([
            'lesson_id' => $published->id,
            'content' => 'Nước sôi ở bao nhiêu độ C?',
            'order_index' => 1,
        ]);

        $expectedDetail = [
            'id' => $published->id,
            'topic_id' => $topic->id,
            'title' => 'Bài 1: Các thể của chất',
            'slug' => 'bai-1-cac-the-cua-chat',
            'description' => 'Mô tả bài học',
            'thumbnail' => '/images/chat.png',
            'objectives' => ['Nhận biết 3 thể của chất'],
            'theory_content' => [['heading' => 'Khái niệm', 'body' => 'Chất tồn tại ở 3 thể']],
            'tools_materials' => ['Cốc thủy tinh'],
            'activities' => [['title' => 'Mô phỏng', 'description' => 'Thay đổi nhiệt độ', 'simulation_key' => 'states-of-matter']],
            'is_published' => true,
            'order_index' => 1,
        ];

        $this->getJson("/api/v1/lessons/{$published->id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => LessonMessages::GET_DETAIL_SUCCESS,
                'data' => $expectedDetail,
            ])
            ->assertJsonMissingPath('data.questions')
            ->assertJsonMissingPath('data.topic');

        $this->getJson("/api/v1/lessons/slug/{$published->slug}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => LessonMessages::GET_DETAIL_SUCCESS,
                'data' => $expectedDetail,
            ]);

        $this->getJson("/api/v1/lessons/{$draft->id}")
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->getJson("/api/v1/lessons/slug/{$draft->slug}")
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson("/api/v1/lessons/{$draft->id}")
            ->assertOk()
            ->assertJson([
                'data' => [
                    'id' => $draft->id,
                    'is_published' => false,
                ],
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson("/api/v1/lessons/slug/{$draft->slug}")
            ->assertOk()
            ->assertJson([
                'data' => [
                    'id' => $draft->id,
                    'slug' => $draft->slug,
                    'is_published' => false,
                ],
            ]);

        $this->getJson('/api/v1/lessons/99999')
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);
    }

    public function test_create_requires_authentication_and_admin_role(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 1]);

        $this->postJson('/api/v1/lessons', ['topic_id' => $topic->id, 'title' => 'Ánh sáng'])
            ->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::UNAUTHORIZED,
            ]);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->postJson('/api/v1/lessons', ['topic_id' => $topic->id, 'title' => 'Ánh sáng'])
            ->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::FORBIDDEN_DEFAULT,
            ]);
    }

    public function test_create_normalizes_payload_strips_unknown_nested_keys_ignores_slug_and_appends_order_index(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic1 = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $topic2 = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 2', 'slug' => 'chu-de-2', 'order_index' => 2]);

        Lesson::create(['topic_id' => $topic1->id, 'title' => 'Bài cũ T1', 'slug' => 'bai-cu-t1', 'order_index' => 3]);
        Lesson::create(['topic_id' => $topic2->id, 'title' => 'Bài cũ T2', 'slug' => 'bai-cu-t2', 'order_index' => 9]);

        $response = $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/lessons', [
                'topic_id' => $topic1->id,
                'title' => '  Năng lượng ánh sáng  ',
                'slug' => 'custom-hack-slug',
                'description' => '  Khám phá sự truyền ánh sáng  ',
                'thumbnail' => '  /images/anh-sang.png  ',
                'objectives' => ['  Hiểu bản chất ánh sáng  ', '  Biết cách tạo bóng tối  '],
                'theory_content' => [
                    ['heading' => '  Nguồn sáng  ', 'body' => '  Vật tự phát ra ánh sáng  ', 'injected' => 'nope'],
                ],
                'tools_materials' => ['  Đèn pin  ', '  Tấm bìa  '],
                'activities' => [
                    [
                        'title' => '  Thí nghiệm bóng tối  ',
                        'description' => '  Chiếu đèn qua khe hẹp  ',
                        'simulation_key' => 'light_ray-01',
                        'extra_key' => true,
                    ],
                    [
                        'title' => '  Thảo luận lớp  ',
                    ],
                ],
            ])
            ->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => LessonMessages::CREATE_SUCCESS,
                'data' => [
                    'topic_id' => $topic1->id,
                    'title' => 'Năng lượng ánh sáng',
                    'slug' => 'nang-luong-anh-sang',
                    'description' => 'Khám phá sự truyền ánh sáng',
                    'thumbnail' => '/images/anh-sang.png',
                    'objectives' => ['Hiểu bản chất ánh sáng', 'Biết cách tạo bóng tối'],
                    'theory_content' => [
                        ['heading' => 'Nguồn sáng', 'body' => 'Vật tự phát ra ánh sáng'],
                    ],
                    'tools_materials' => ['Đèn pin', 'Tấm bìa'],
                    'activities' => [
                        [
                            'title' => 'Thí nghiệm bóng tối',
                            'description' => 'Chiếu đèn qua khe hẹp',
                            'simulation_key' => 'light_ray-01',
                        ],
                        [
                            'title' => 'Thảo luận lớp',
                            'description' => null,
                            'simulation_key' => null,
                        ],
                    ],
                    'is_published' => false,
                    'order_index' => 4,
                ],
            ]);

        $this->assertArrayNotHasKey('injected', $response->json('data.theory_content.0'));
        $this->assertArrayNotHasKey('extra_key', $response->json('data.activities.0'));
    }

    public function test_create_accepts_rich_theory_content_and_validates_nested_blocks(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'KHTN', 'slug' => 'khtn', 'order_index' => 1]);

        $richTheory = [
            [
                'heading' => '  1. Khái niệm  ',
                'type' => 'concept',
                'body' => '  Đoạn mô tả chính  ',
                'points' => [
                    ['label' => '  Ý 1  ', 'text' => '  Nội dung ý 1  ', 'extra' => 'strip'],
                ],
                'unknown_key' => 'strip',
            ],
            [
                'heading' => '2. Công thức',
                'type' => 'formula',
                'formulas' => [
                    [
                        'expression' => '  P = 10 * m  ',
                        'meaning' => '  Trọng lượng  ',
                        'units' => '  N, kg  ',
                        'condition' => '  Gần đúng THCS  ',
                        'bad' => 'strip',
                    ],
                ],
            ],
            [
                'heading' => '3. Lưu ý',
                'type' => 'pitfall',
                'points' => [
                    ['text' => 'Không dùng nhiệt kế y tế đo nước sôi'],
                ],
            ],
        ];

        $response = $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/lessons', [
                'topic_id' => $topic->id,
                'title' => 'Bài lý thuyết đầy đủ',
                'theory_content' => $richTheory,
            ])
            ->assertStatus(201)
            ->assertJson([
                'data' => [
                    'theory_content' => [
                        [
                            'heading' => '1. Khái niệm',
                            'type' => 'concept',
                            'body' => 'Đoạn mô tả chính',
                            'points' => [
                                ['label' => 'Ý 1', 'text' => 'Nội dung ý 1'],
                            ],
                        ],
                        [
                            'heading' => '2. Công thức',
                            'type' => 'formula',
                            'formulas' => [
                                [
                                    'expression' => 'P = 10 * m',
                                    'meaning' => 'Trọng lượng',
                                    'units' => 'N, kg',
                                    'condition' => 'Gần đúng THCS',
                                ],
                            ],
                        ],
                        [
                            'heading' => '3. Lưu ý',
                            'type' => 'pitfall',
                            'points' => [
                                ['text' => 'Không dùng nhiệt kế y tế đo nước sôi'],
                            ],
                        ],
                    ],
                ],
            ]);

        $this->assertArrayNotHasKey('unknown_key', $response->json('data.theory_content.0'));
        $this->assertArrayNotHasKey('extra', $response->json('data.theory_content.0.points.0'));
        $this->assertArrayNotHasKey('bad', $response->json('data.theory_content.1.formulas.0'));

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/lessons', [
                'topic_id' => $topic->id,
                'title' => 'Bài có mảng points rỗng nhưng có body',
                'theory_content' => [
                    [
                        'heading' => '1. Tổng quan',
                        'type' => 'concept',
                        'body' => 'Chỉ có đoạn văn, chưa có ý phụ',
                        'points' => [],
                        'formulas' => [],
                    ],
                ],
            ])
            ->assertStatus(201)
            ->assertJsonPath('data.theory_content', [
                [
                    'heading' => '1. Tổng quan',
                    'type' => 'concept',
                    'body' => 'Chỉ có đoạn văn, chưa có ý phụ',
                ],
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/lessons', [
                'topic_id' => $topic->id,
                'title' => 'Bài lý thuyết rỗng hoàn toàn',
                'theory_content' => [
                    [
                        'heading' => 'Mục rỗng',
                        'points' => [],
                    ],
                ],
            ])
            ->assertStatus(422)
            ->assertJsonStructure([
                'errors' => [
                    'theory_content.0.body',
                ],
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/lessons', [
                'topic_id' => $topic->id,
                'title' => 'Bài lý thuyết lỗi',
                'theory_content' => [
                    [
                        'heading' => 'Sai cấu trúc',
                        'type' => 'invalid_type',
                        'points' => [['label' => 'Thiếu text']],
                        'formulas' => [['meaning' => 'Thiếu expression']],
                    ],
                ],
            ])
            ->assertStatus(422)
            ->assertJsonStructure([
                'errors' => [
                    'theory_content.0.type',
                    'theory_content.0.points.0.text',
                    'theory_content.0.formulas.0.expression',
                ],
            ]);
    }

    public function test_create_accepts_explicit_zero_order_index_and_published_flag(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài cũ', 'slug' => 'bai-cu', 'order_index' => 5]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/lessons', [
                'topic_id' => $topic->id,
                'title' => 'Bài mở đầu',
                'is_published' => true,
                'order_index' => 0,
            ])
            ->assertStatus(201)
            ->assertJson([
                'data' => [
                    'slug' => 'bai-mo-dau',
                    'is_published' => true,
                    'order_index' => 0,
                ],
            ]);
    }

    public function test_create_validates_payload_checks_topic_and_rejects_duplicates(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic1 = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $topic2 = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 2', 'slug' => 'chu-de-2', 'order_index' => 2]);

        Lesson::create(['topic_id' => $topic1->id, 'title' => 'Năng lượng', 'slug' => 'nang-luong', 'order_index' => 1]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/lessons', [])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['topic_id', 'title']]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/lessons', [
                'topic_id' => $topic1->id,
                'title' => 'Bài kiểm tra JSON',
                'objectives' => ['Hợp lệ', '   '],
                'theory_content' => [['heading' => 'Thiếu body']],
                'tools_materials' => ['key' => 'not-list'],
                'activities' => [['title' => 'Hoạt động', 'simulation_key' => 'invalid key!']],
                'is_published' => null,
                'order_index' => -1,
            ])
            ->assertStatus(422)
            ->assertJsonStructure([
                'errors' => [
                    'objectives.1',
                    'theory_content.0.body',
                    'tools_materials',
                    'activities.0.simulation_key',
                    'is_published',
                    'order_index',
                ],
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/lessons', [
                'topic_id' => 99999,
                'title' => 'Bài mới',
            ])
            ->assertStatus(404)
            ->assertJson(['message' => TopicMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/lessons', [
                'topic_id' => $topic1->id,
                'title' => '!!!',
            ])
            ->assertStatus(422)
            ->assertJson(['message' => LessonMessages::INVALID_TITLE]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/lessons', [
                'topic_id' => $topic1->id,
                'title' => 'Năng lượng',
            ])
            ->assertStatus(409)
            ->assertJson(['message' => LessonMessages::TITLE_EXISTS]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->postJson('/api/v1/lessons', [
                'topic_id' => $topic2->id,
                'title' => 'Năng lượng',
            ])
            ->assertStatus(409)
            ->assertJson(['message' => LessonMessages::SLUG_EXISTS]);
    }

    public function test_update_requires_auth_and_admin_updates_fields_moves_topic_and_prevents_collisions(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic1 = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $topic2 = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 2', 'slug' => 'chu-de-2', 'order_index' => 2]);

        $lesson1 = Lesson::create([
            'topic_id' => $topic1->id,
            'title' => 'Ánh sáng',
            'slug' => 'anh-sang',
            'description' => 'Mô tả cũ',
            'thumbnail' => '/old.png',
            'objectives' => ['Mục tiêu cũ'],
            'theory_content' => [['heading' => 'Cũ', 'body' => 'Nội dung cũ']],
            'tools_materials' => ['Kéo'],
            'activities' => [['title' => 'Hoạt động cũ', 'description' => null, 'simulation_key' => null]],
            'is_published' => false,
            'order_index' => 1,
        ]);

        Lesson::create([
            'topic_id' => $topic2->id,
            'title' => 'Âm thanh',
            'slug' => 'am-thanh',
            'is_published' => true,
            'order_index' => 4,
        ]);

        $this->patchJson("/api/v1/lessons/{$lesson1->id}", ['title' => 'Mới'])
            ->assertStatus(401);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->patchJson("/api/v1/lessons/{$lesson1->id}", ['title' => 'Mới'])
            ->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/lessons/{$lesson1->id}", [
                'title' => '  Ánh sáng và màu sắc  ',
                'slug' => 'ignored-slug',
                'description' => null,
                'thumbnail' => null,
                'objectives' => null,
                'theory_content' => null,
                'tools_materials' => null,
                'activities' => null,
                'is_published' => true,
            ])
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => LessonMessages::UPDATE_SUCCESS,
                'data' => [
                    'id' => $lesson1->id,
                    'title' => 'Ánh sáng và màu sắc',
                    'slug' => 'anh-sang-va-mau-sac',
                    'description' => null,
                    'thumbnail' => null,
                    'objectives' => null,
                    'theory_content' => null,
                    'tools_materials' => null,
                    'activities' => null,
                    'is_published' => true,
                    'order_index' => 1,
                ],
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/lessons/{$lesson1->id}", ['topic_id' => $topic2->id])
            ->assertOk()
            ->assertJson([
                'data' => [
                    'topic_id' => $topic2->id,
                    'order_index' => 5,
                ],
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/lessons/{$lesson1->id}", [
                'topic_id' => $topic1->id,
                'order_index' => 0,
            ])
            ->assertOk()
            ->assertJson([
                'data' => [
                    'topic_id' => $topic1->id,
                    'order_index' => 0,
                ],
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/lessons/{$lesson1->id}", ['title' => 'Am thanh'])
            ->assertStatus(409)
            ->assertJson(['message' => LessonMessages::SLUG_EXISTS]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson("/api/v1/lessons/{$lesson1->id}", ['topic_id' => 99999])
            ->assertStatus(404)
            ->assertJson(['message' => TopicMessages::NOT_FOUND]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->patchJson('/api/v1/lessons/99999', ['title' => 'Không tồn tại'])
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);
    }

    public function test_delete_requires_auth_and_admin_succeeds_when_clean_and_blocks_on_related_records(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $student = User::create([
            'username' => 'student_lesson_test',
            'email' => 'student.lesson@example.test',
            'password' => 'hashed-password',
            'fullname' => 'Học Sinh Test',
            'role' => Roles::STUDENT,
            'status' => 'active',
        ]);

        $cleanLesson = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài sạch',
            'slug' => 'bai-sach',
            'is_published' => false,
            'order_index' => 1,
        ]);
        $withQuestion = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài có câu hỏi',
            'slug' => 'bai-co-cau-hoi',
            'is_published' => true,
            'order_index' => 2,
        ]);
        $withAttempt = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài có lượt làm quiz',
            'slug' => 'bai-co-luot-lam-quiz',
            'is_published' => true,
            'order_index' => 3,
        ]);
        $withProgress = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài có tiến độ',
            'slug' => 'bai-co-tien-do',
            'is_published' => true,
            'order_index' => 4,
        ]);

        Question::create([
            'lesson_id' => $withQuestion->id,
            'content' => 'Câu hỏi 1',
            'order_index' => 1,
        ]);

        QuizAttempt::create([
            'user_id' => $student->id,
            'lesson_id' => $withAttempt->id,
            'score' => 8.5,
            'correct_count' => 8,
            'total_questions' => 10,
        ]);

        LessonProgress::create([
            'user_id' => $student->id,
            'lesson_id' => $withProgress->id,
            'theory_read' => true,
        ]);

        $this->deleteJson("/api/v1/lessons/{$cleanLesson->id}")
            ->assertStatus(401);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->deleteJson("/api/v1/lessons/{$cleanLesson->id}")
            ->assertStatus(403);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->deleteJson("/api/v1/lessons/{$cleanLesson->id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => LessonMessages::DELETE_SUCCESS,
            ]);
        $this->assertDatabaseMissing('lessons', ['id' => $cleanLesson->id]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->deleteJson("/api/v1/lessons/{$withQuestion->id}")
            ->assertStatus(409)
            ->assertJson(['message' => LessonMessages::HAS_QUESTIONS]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->deleteJson("/api/v1/lessons/{$withAttempt->id}")
            ->assertStatus(409)
            ->assertJson(['message' => LessonMessages::HAS_QUIZ_ATTEMPTS]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->deleteJson("/api/v1/lessons/{$withProgress->id}")
            ->assertStatus(409)
            ->assertJson(['message' => LessonMessages::HAS_PROGRESS]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->deleteJson('/api/v1/lessons/99999')
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);
    }

    public function test_get_all_supports_grade_id_search_and_returns_questions_count_topic_and_grade(): void
    {
        $grade6 = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $grade7 = Grade::create(['name' => 'Lớp 7', 'slug' => 'lop-7', 'order_index' => 2]);

        $g6Topic = Topic::create(['grade_id' => $grade6->id, 'name' => 'Quang học 6', 'slug' => 'quang-hoc-6', 'order_index' => 1]);
        $g7Topic = Topic::create(['grade_id' => $grade7->id, 'name' => 'Điện học 7', 'slug' => 'dien-hoc-7', 'order_index' => 1]);

        $g6Published = Lesson::create([
            'topic_id' => $g6Topic->id,
            'title' => 'Bài 1: Mạch điện ánh sáng',
            'slug' => 'bai-1-mach-dien-anh-sang',
            'is_published' => true,
            'order_index' => 1,
        ]);
        $g6Draft = Lesson::create([
            'topic_id' => $g6Topic->id,
            'title' => 'Bài 2: Phản xạ ánh sáng',
            'slug' => 'bai-2-phan-xa-anh-sang',
            'is_published' => false,
            'order_index' => 2,
        ]);
        $g7Published = Lesson::create([
            'topic_id' => $g7Topic->id,
            'title' => 'Bài 1: Mạch điện đơn giản',
            'slug' => 'bai-1-mach-dien-don-gian',
            'is_published' => true,
            'order_index' => 1,
        ]);

        Question::create(['lesson_id' => $g6Published->id, 'content' => 'Câu 1', 'order_index' => 1]);
        Question::create(['lesson_id' => $g6Published->id, 'content' => 'Câu 2', 'order_index' => 2]);

        $byGrade6Admin = $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson("/api/v1/lessons?grade_id={$grade6->id}")
            ->assertOk();

        $this->assertSame([$g6Published->id, $g6Draft->id], array_column($byGrade6Admin->json('data'), 'id'));
        $this->assertSame(2, $byGrade6Admin->json('data.0.questions_count'));
        $this->assertSame(0, $byGrade6Admin->json('data.1.questions_count'));
        $this->assertSame([
            'id' => $g6Topic->id,
            'grade_id' => $grade6->id,
            'name' => 'Quang học 6',
            'slug' => 'quang-hoc-6',
        ], $byGrade6Admin->json('data.0.topic'));
        $this->assertSame([
            'id' => $grade6->id,
            'name' => 'Lớp 6',
            'slug' => 'lop-6',
        ], $byGrade6Admin->json('data.0.grade'));

        // Public filter by grade_id hides drafts
        $this->flushHeaders();
        $byGrade6Public = $this->getJson("/api/v1/lessons?grade_id={$grade6->id}")
            ->assertOk();
        $this->assertSame([$g6Published->id], array_column($byGrade6Public->json('data'), 'id'));

        // Search across all grades
        $searchMachDien = $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson('/api/v1/lessons?search=Mạch điện')
            ->assertOk();
        $this->assertSame([$g6Published->id, $g7Published->id], array_column($searchMachDien->json('data'), 'id'));

        // Combined grade_id + search
        $combined = $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson("/api/v1/lessons?grade_id={$grade7->id}&search=Mạch điện")
            ->assertOk();
        $this->assertSame([$g7Published->id], array_column($combined->json('data'), 'id'));

        // Nonexistent grade_id -> 404
        $this->getJson('/api/v1/lessons?grade_id=99999')
            ->assertStatus(404)
            ->assertJson(['message' => GradeMessages::NOT_FOUND]);

        // Validation errors for grade_id & search -> 422
        $this->getJson('/api/v1/lessons?grade_id=0&search='.str_repeat('a', 101))
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['grade_id', 'search']]);
    }

    public function test_get_stats_requires_admin_and_returns_aggregated_lesson_statistics(): void
    {
        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);

        $lesson = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài có thống kê',
            'slug' => 'bai-co-thong-ke',
            'is_published' => true,
            'order_index' => 1,
        ]);
        $emptyDraft = Lesson::create([
            'topic_id' => $topic->id,
            'title' => 'Bài nháp chưa có học sinh',
            'slug' => 'bai-nhap-chua-co-hoc-sinh',
            'is_published' => false,
            'order_index' => 2,
        ]);

        $student1 = User::create([
            'username' => 'stats_student_1',
            'email' => 'stats1@example.test',
            'password' => 'hashed',
            'fullname' => 'Student 1',
            'role' => Roles::STUDENT,
            'status' => 'active',
        ]);
        $student2 = User::create([
            'username' => 'stats_student_2',
            'email' => 'stats2@example.test',
            'password' => 'hashed',
            'fullname' => 'Student 2',
            'role' => Roles::STUDENT,
            'status' => 'active',
        ]);
        $student3 = User::create([
            'username' => 'stats_student_3',
            'email' => 'stats3@example.test',
            'password' => 'hashed',
            'fullname' => 'Student 3',
            'role' => Roles::STUDENT,
            'status' => 'active',
        ]);

        // 3 students started, 2 completed -> completion_rate = 66.67%
        LessonProgress::create([
            'user_id' => $student1->id,
            'lesson_id' => $lesson->id,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => now(),
        ]);
        LessonProgress::create([
            'user_id' => $student2->id,
            'lesson_id' => $lesson->id,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => now(),
        ]);
        LessonProgress::create([
            'user_id' => $student3->id,
            'lesson_id' => $lesson->id,
            'theory_read' => true,
            'simulation_completed' => false,
            'quiz_completed' => false,
            'completed_at' => null,
        ]);

        // 4 quiz attempts: 3 passed (8.0, 6.0, 5.0), 1 failed (3.0) -> avg = 5.5, pass_rate = 75%
        QuizAttempt::create(['user_id' => $student1->id, 'lesson_id' => $lesson->id, 'score' => 8.0, 'correct_count' => 4, 'total_questions' => 5]);
        QuizAttempt::create(['user_id' => $student2->id, 'lesson_id' => $lesson->id, 'score' => 6.0, 'correct_count' => 3, 'total_questions' => 5]);
        QuizAttempt::create(['user_id' => $student2->id, 'lesson_id' => $lesson->id, 'score' => 5.0, 'correct_count' => 5, 'total_questions' => 10]);
        QuizAttempt::create(['user_id' => $student3->id, 'lesson_id' => $lesson->id, 'score' => 3.0, 'correct_count' => 3, 'total_questions' => 10]);

        $this->getJson("/api/v1/lessons/{$lesson->id}/stats")
            ->assertStatus(401)
            ->assertJson(['message' => AuthMessages::UNAUTHORIZED]);

        $this->withHeader('Authorization', "Bearer {$this->studentToken()}")
            ->getJson("/api/v1/lessons/{$lesson->id}/stats")
            ->assertStatus(403)
            ->assertJson(['message' => CommonMessages::FORBIDDEN_DEFAULT]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson("/api/v1/lessons/{$lesson->id}/stats")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => LessonMessages::GET_STATS_SUCCESS,
                'data' => [
                    'lesson_id' => $lesson->id,
                    'started_students_count' => 3,
                    'completed_students_count' => 2,
                    'completion_rate' => 66.67,
                    'quiz_attempts_count' => 4,
                    'passed_quiz_attempts_count' => 3,
                    'average_quiz_score' => 5.5,
                    'quiz_pass_rate' => 75,
                ],
            ]);

        // Draft lesson with no data still works for admin
        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson("/api/v1/lessons/{$emptyDraft->id}/stats")
            ->assertOk()
            ->assertJson([
                'data' => [
                    'lesson_id' => $emptyDraft->id,
                    'started_students_count' => 0,
                    'completed_students_count' => 0,
                    'completion_rate' => 0,
                    'quiz_attempts_count' => 0,
                    'passed_quiz_attempts_count' => 0,
                    'average_quiz_score' => null,
                    'quiz_pass_rate' => null,
                ],
            ]);

        $this->withHeader('Authorization', "Bearer {$this->adminToken()}")
            ->getJson('/api/v1/lessons/99999/stats')
            ->assertStatus(404)
            ->assertJson(['message' => LessonMessages::NOT_FOUND]);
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
