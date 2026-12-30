<?php

namespace Tests\Feature\User;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\Roles;
use App\Constants\UserMessages;
use App\Constants\UserStatuses;
use App\Modules\Auth\RefreshToken;
use App\Modules\Grade\Grade;
use App\Modules\Lesson\Lesson;
use App\Modules\LessonProgress\LessonProgress;
use App\Modules\Quiz\QuizAttempt;
use App\Modules\Topic\Topic;
use App\Modules\User\User;
use App\Utils\JwtHelper;
use App\Utils\PasswordHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class UserAdminTest extends TestCase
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

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_admin_user_endpoints_require_authentication_and_admin_role(): void
    {
        $this->getJson('/api/v1/users')
            ->assertStatus(401)
            ->assertJson(['message' => AuthMessages::UNAUTHORIZED]);

        $this->getJson('/api/v1/users/1')
            ->assertStatus(401)
            ->assertJson(['message' => AuthMessages::UNAUTHORIZED]);

        $this->postJson('/api/v1/users', [])
            ->assertStatus(401)
            ->assertJson(['message' => AuthMessages::UNAUTHORIZED]);

        $this->patchJson('/api/v1/users/1/status', ['status' => UserStatuses::INACTIVE])
            ->assertStatus(401)
            ->assertJson(['message' => AuthMessages::UNAUTHORIZED]);

        $student = $this->createUser('student_01', 'student1@example.com', 'Student One', Roles::STUDENT);
        $studentToken = $this->tokenFor($student);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->getJson('/api/v1/users')
            ->assertStatus(403)
            ->assertJson(['message' => CommonMessages::FORBIDDEN_DEFAULT]);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->getJson("/api/v1/users/{$student->id}")
            ->assertStatus(403)
            ->assertJson(['message' => CommonMessages::FORBIDDEN_DEFAULT]);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->postJson('/api/v1/users', [
                'username' => 'new_admin',
                'email' => 'newadmin@example.com',
                'fullname' => 'New Admin',
                'password' => 'secret123',
            ])
            ->assertStatus(403)
            ->assertJson(['message' => CommonMessages::FORBIDDEN_DEFAULT]);

        $this->withHeader('Authorization', "Bearer {$studentToken}")
            ->patchJson("/api/v1/users/{$student->id}/status", [
                'status' => UserStatuses::INACTIVE,
            ])
            ->assertStatus(403)
            ->assertJson(['message' => CommonMessages::FORBIDDEN_DEFAULT]);
    }

    public function test_admin_can_list_users_with_pagination_filters_search_and_counts(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-28 01:00:00', 'UTC'));
        $admin = $this->createUser('admin_main', 'admin@example.com', 'Quản Trị Chính', Roles::ADMIN, UserStatuses::ACTIVE);

        Carbon::setTestNow(Carbon::parse('2026-12-28 02:00:00', 'UTC'));
        $alice = $this->createUser('alice_01', 'alice@example.com', 'Nguyen Alice', Roles::STUDENT, UserStatuses::ACTIVE);

        Carbon::setTestNow(Carbon::parse('2026-12-28 03:00:00', 'UTC'));
        $bob = $this->createUser('bob_02', 'bob@stem.edu', 'Tran Van Bob', Roles::STUDENT, UserStatuses::INACTIVE);

        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $lesson1 = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài 1', 'slug' => 'bai-1', 'is_published' => true, 'order_index' => 1]);
        $lesson2 = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài 2', 'slug' => 'bai-2', 'is_published' => true, 'order_index' => 2]);

        LessonProgress::create([
            'user_id' => $alice->id,
            'lesson_id' => $lesson1->id,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => now(),
        ]);

        // In-progress lesson should not count toward completed_lessons_count
        LessonProgress::create([
            'user_id' => $alice->id,
            'lesson_id' => $lesson2->id,
            'theory_read' => true,
            'simulation_completed' => false,
            'quiz_completed' => false,
            'completed_at' => null,
        ]);

        QuizAttempt::create([
            'user_id' => $alice->id,
            'lesson_id' => $lesson1->id,
            'score' => 8.0,
            'correct_count' => 4,
            'total_questions' => 5,
            'answers_detail' => [],
        ]);

        QuizAttempt::create([
            'user_id' => $alice->id,
            'lesson_id' => $lesson1->id,
            'score' => 10.0,
            'correct_count' => 5,
            'total_questions' => 5,
            'answers_detail' => [],
        ]);

        $adminToken = $this->tokenFor($admin);

        // Page 1, per_page 2 -> newest first [bob, alice]
        $page1 = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/users?page=1&per_page=2')
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => UserMessages::GET_LIST_SUCCESS,
                'meta' => [
                    'pagination' => [
                        'current_page' => 1,
                        'per_page' => 2,
                        'total' => 3,
                        'last_page' => 2,
                    ],
                ],
            ]);

        $this->assertSame([$bob->id, $alice->id], array_column($page1->json('data'), 'id'));
        $this->assertSame(0, $page1->json('data.0.completed_lessons_count'));
        $this->assertSame(0, $page1->json('data.0.quiz_attempts_count'));
        $this->assertSame(1, $page1->json('data.1.completed_lessons_count'));
        $this->assertSame(2, $page1->json('data.1.quiz_attempts_count'));
        $this->assertArrayNotHasKey('password', $page1->json('data.0'));

        // Page 2 -> [admin]
        $page2 = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/users?page=2&per_page=2')
            ->assertOk();
        $this->assertSame([$admin->id], array_column($page2->json('data'), 'id'));

        // Filter by role
        $onlyAdmins = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/users?role=admin')
            ->assertOk();
        $this->assertSame([$admin->id], array_column($onlyAdmins->json('data'), 'id'));

        // Filter by status
        $onlyInactive = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/users?status=inactive')
            ->assertOk();
        $this->assertSame([$bob->id], array_column($onlyInactive->json('data'), 'id'));

        // Search by username, email, fullname
        $byUsername = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/users?search=alice_01')
            ->assertOk();
        $this->assertSame([$alice->id], array_column($byUsername->json('data'), 'id'));

        $byEmail = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/users?search=stem.edu')
            ->assertOk();
        $this->assertSame([$bob->id], array_column($byEmail->json('data'), 'id'));

        $byFullname = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/users?search=Tran Van')
            ->assertOk();
        $this->assertSame([$bob->id], array_column($byFullname->json('data'), 'id'));

        // Invalid query params -> 422
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/users?role=teacher&status=banned&page=0&per_page=101')
            ->assertStatus(422)
            ->assertJson(['message' => CommonMessages::VALIDATION_ERROR])
            ->assertJsonStructure(['errors' => ['role', 'status', 'page', 'per_page']]);
    }

    public function test_admin_can_get_user_detail_with_learning_summary(): void
    {
        $admin = $this->createUser('admin_detail', 'admindetail@example.com', 'Admin Detail', Roles::ADMIN);
        $studentWithData = $this->createUser('student_data', 'studentdata@example.com', 'Student Data', Roles::STUDENT);
        $emptyStudent = $this->createUser('student_empty', 'studentempty@example.com', 'Student Empty', Roles::STUDENT);

        $grade = Grade::create(['name' => 'Lớp 6', 'slug' => 'lop-6', 'order_index' => 1]);
        $topic = Topic::create(['grade_id' => $grade->id, 'name' => 'Chủ đề 1', 'slug' => 'chu-de-1', 'order_index' => 1]);
        $lesson1 = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài 1', 'slug' => 'bai-1', 'is_published' => true, 'order_index' => 1]);
        $lesson2 = Lesson::create(['topic_id' => $topic->id, 'title' => 'Bài 2', 'slug' => 'bai-2', 'is_published' => true, 'order_index' => 2]);

        LessonProgress::create([
            'user_id' => $studentWithData->id,
            'lesson_id' => $lesson1->id,
            'theory_read' => true,
            'simulation_completed' => true,
            'quiz_completed' => true,
            'completed_at' => now(),
        ]);

        LessonProgress::create([
            'user_id' => $studentWithData->id,
            'lesson_id' => $lesson2->id,
            'theory_read' => true,
            'simulation_completed' => false,
            'quiz_completed' => false,
            'completed_at' => null,
        ]);

        QuizAttempt::create([
            'user_id' => $studentWithData->id,
            'lesson_id' => $lesson1->id,
            'score' => 6.0,
            'correct_count' => 3,
            'total_questions' => 5,
            'answers_detail' => [],
        ]);

        QuizAttempt::create([
            'user_id' => $studentWithData->id,
            'lesson_id' => $lesson1->id,
            'score' => 8.5,
            'correct_count' => 17,
            'total_questions' => 20,
            'answers_detail' => [],
        ]);

        $adminToken = $this->tokenFor($admin);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/users/{$studentWithData->id}")
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => UserMessages::GET_DETAIL_SUCCESS,
                'data' => [
                    'id' => $studentWithData->id,
                    'username' => 'student_data',
                    'email' => 'studentdata@example.com',
                    'fullname' => 'Student Data',
                    'role' => Roles::STUDENT,
                    'status' => UserStatuses::ACTIVE,
                    'learning_summary' => [
                        'completed_lessons_count' => 1,
                        'in_progress_lessons_count' => 1,
                        'quiz_attempts_count' => 2,
                        'average_quiz_score' => 7.25,
                    ],
                ],
            ])
            ->assertJsonMissingPath('data.password');

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson("/api/v1/users/{$emptyStudent->id}")
            ->assertOk()
            ->assertJson([
                'data' => [
                    'id' => $emptyStudent->id,
                    'learning_summary' => [
                        'completed_lessons_count' => 0,
                        'in_progress_lessons_count' => 0,
                        'quiz_attempts_count' => 0,
                        'average_quiz_score' => null,
                    ],
                ],
            ]);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->getJson('/api/v1/users/99999')
            ->assertStatus(404)
            ->assertJson(['message' => UserMessages::NOT_FOUND]);
    }

    public function test_admin_can_create_admin_account_and_it_can_log_in(): void
    {
        $admin = $this->createUser('admin_creator', 'creator@example.com', 'Admin Creator', Roles::ADMIN);
        $adminToken = $this->tokenFor($admin);

        // Even if client tries to inject role=student or status=inactive, created user is always active admin
        $response = $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/users', [
                'username' => 'New_Admin_02',
                'email' => 'NewAdmin02@Example.COM',
                'fullname' => '  Quản Trị Viên 2  ',
                'password' => 'strongPass123',
                'role' => Roles::STUDENT,
                'status' => UserStatuses::INACTIVE,
            ])
            ->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => UserMessages::CREATE_ADMIN_SUCCESS,
                'data' => [
                    'username' => 'new_admin_02',
                    'email' => 'newadmin02@example.com',
                    'fullname' => 'Quản Trị Viên 2',
                    'role' => Roles::ADMIN,
                    'status' => UserStatuses::ACTIVE,
                ],
            ])
            ->assertJsonMissingPath('data.password');

        $createdId = $response->json('data.id');
        $createdUser = User::findOrFail($createdId);
        $this->assertTrue(PasswordHelper::comparePassword('strongPass123', $createdUser->password));

        // Created admin can log in immediately
        $this->postJson('/api/v1/auth/login', [
            'username' => 'new_admin_02',
            'password' => 'strongPass123',
        ])->assertOk()
            ->assertJson([
                'success' => true,
                'data' => [
                    'user' => [
                        'id' => $createdId,
                        'role' => Roles::ADMIN,
                    ],
                ],
            ]);

        // Duplicate username -> 409
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/users', [
                'username' => 'NEW_ADMIN_02',
                'email' => 'another@example.com',
                'fullname' => 'Another Admin',
                'password' => 'strongPass123',
            ])
            ->assertStatus(409)
            ->assertJson(['message' => UserMessages::USERNAME_EXISTS]);

        // Duplicate email -> 409
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/users', [
                'username' => 'another_admin',
                'email' => 'newadmin02@example.com',
                'fullname' => 'Another Admin',
                'password' => 'strongPass123',
            ])
            ->assertStatus(409)
            ->assertJson(['message' => UserMessages::EMAIL_EXISTS]);

        // Validation errors -> 422
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->postJson('/api/v1/users', [
                'username' => 'a!',
                'email' => 'not-an-email',
                'fullname' => 'Ab',
                'password' => '123',
            ])
            ->assertStatus(422)
            ->assertJson(['message' => CommonMessages::VALIDATION_ERROR])
            ->assertJsonStructure(['errors' => ['username', 'email', 'fullname', 'password']]);
    }

    public function test_admin_can_lock_and_unlock_student_and_revokes_refresh_tokens_but_cannot_lock_admins(): void
    {
        $admin = $this->createUser('admin_one', 'admin1@example.com', 'Admin One', Roles::ADMIN);
        $otherAdmin = $this->createUser('admin_two', 'admin2@example.com', 'Admin Two', Roles::ADMIN);
        $student = $this->createUser('student_lock', 'studentlock@example.com', 'Student Lock', Roles::STUDENT);

        $studentRefreshToken = JwtHelper::generateRefreshToken(['sub' => $student->id, 'role' => $student->role]);
        RefreshToken::create([
            'user_id' => $student->id,
            'token' => $studentRefreshToken,
            'expires_at' => now()->addDays(7),
        ]);

        $otherAdminRefreshToken = JwtHelper::generateRefreshToken(['sub' => $otherAdmin->id, 'role' => $otherAdmin->role]);
        RefreshToken::create([
            'user_id' => $otherAdmin->id,
            'token' => $otherAdminRefreshToken,
            'expires_at' => now()->addDays(7),
        ]);

        $adminToken = $this->tokenFor($admin);

        // Lock student -> 200, status becomes inactive, refresh tokens deleted
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/v1/users/{$student->id}/status", [
                'status' => UserStatuses::INACTIVE,
            ])
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => UserMessages::UPDATE_STATUS_SUCCESS,
                'data' => [
                    'id' => $student->id,
                    'status' => UserStatuses::INACTIVE,
                ],
            ])
            ->assertJsonMissingPath('data.password');

        $this->assertDatabaseHas('users', [
            'id' => $student->id,
            'status' => UserStatuses::INACTIVE,
        ]);
        $this->assertDatabaseMissing('refresh_tokens', [
            'user_id' => $student->id,
        ]);

        // Locked student can no longer log in
        $this->postJson('/api/v1/auth/login', [
            'username' => 'student_lock',
            'password' => 'secret123',
        ])->assertStatus(403)
            ->assertJson(['message' => AuthMessages::ACCOUNT_INACTIVE_OR_LOCKED]);

        // Unlock student -> 200, can log in again
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/v1/users/{$student->id}/status", [
                'status' => UserStatuses::ACTIVE,
            ])
            ->assertOk()
            ->assertJson([
                'data' => [
                    'id' => $student->id,
                    'status' => UserStatuses::ACTIVE,
                ],
            ]);

        $this->postJson('/api/v1/auth/login', [
            'username' => 'student_lock',
            'password' => 'secret123',
        ])->assertOk();

        // Cannot change status of self (admin) -> 403
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/v1/users/{$admin->id}/status", [
                'status' => UserStatuses::INACTIVE,
            ])
            ->assertStatus(403)
            ->assertJson(['message' => UserMessages::CANNOT_CHANGE_ADMIN_STATUS]);

        // Cannot change status of another admin -> 403, refresh token preserved
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/v1/users/{$otherAdmin->id}/status", [
                'status' => UserStatuses::INACTIVE,
            ])
            ->assertStatus(403)
            ->assertJson(['message' => UserMessages::CANNOT_CHANGE_ADMIN_STATUS]);

        $this->assertDatabaseHas('users', [
            'id' => $otherAdmin->id,
            'status' => UserStatuses::ACTIVE,
        ]);
        $this->assertDatabaseHas('refresh_tokens', [
            'user_id' => $otherAdmin->id,
        ]);

        // Validation error -> 422
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/v1/users/{$student->id}/status", [
                'status' => 'deleted',
            ])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['status']]);

        // Nonexistent user -> 404
        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson('/api/v1/users/99999/status', [
                'status' => UserStatuses::INACTIVE,
            ])
            ->assertStatus(404)
            ->assertJson(['message' => UserMessages::NOT_FOUND]);
    }

    private function createUser(
        string $username,
        string $email,
        string $fullname,
        string $role,
        string $status = UserStatuses::ACTIVE,
    ): User {
        return User::create([
            'username' => $username,
            'email' => $email,
            'password' => PasswordHelper::hashPassword('secret123'),
            'fullname' => $fullname,
            'role' => $role,
            'status' => $status,
        ]);
    }

    private function tokenFor(User $user): string
    {
        return JwtHelper::generateAccessToken([
            'sub' => $user->id,
            'role' => $user->role,
        ]);
    }
}
