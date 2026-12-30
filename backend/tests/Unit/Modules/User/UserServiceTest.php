<?php

namespace Tests\Unit\Modules\User;

use App\Constants\CommonMessages;
use App\Constants\Roles;
use App\Constants\UserMessages;
use App\Constants\UserStatuses;
use App\Modules\User\User;
use App\Modules\User\UserRepository;
use App\Modules\User\UserService;
use App\Utils\ApiException;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Mockery;
use Mockery\MockInterface;
use Tests\TestCase;

class UserServiceTest extends TestCase
{
    private UserRepository&MockInterface $userRepository;

    private UserService $userService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->userRepository = Mockery::mock(UserRepository::class);
        $this->userService = new UserService($this->userRepository);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_create_with_hashed_password_rejects_empty_password_hash(): void
    {
        $this->expectException(ApiException::class);
        $this->expectExceptionCode(400);
        $this->expectExceptionMessage(CommonMessages::ALL_FIELDS_REQUIRED);

        $this->userService->createWithHashedPassword(
            username: 'alice',
            email: 'alice@example.com',
            passwordHash: '',
            fullname: 'Alice Nguyen',
        );
    }

    public function test_create_with_hashed_password_rejects_duplicate_username(): void
    {
        $existing = new User(['username' => 'alice']);

        $this->userRepository
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturn($existing);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(UserMessages::USERNAME_EXISTS);

        $this->userService->createWithHashedPassword(
            username: '  Alice  ',
            email: 'alice@example.com',
            passwordHash: 'hashed-password',
            fullname: 'Alice Nguyen',
        );
    }

    public function test_create_with_hashed_password_rejects_duplicate_email(): void
    {
        $existing = new User(['email' => 'alice@example.com']);

        $this->userRepository
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturnNull();

        $this->userRepository
            ->shouldReceive('findByEmail')
            ->once()
            ->with('alice@example.com')
            ->andReturn($existing);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(409);
        $this->expectExceptionMessage(UserMessages::EMAIL_EXISTS);

        $this->userService->createWithHashedPassword(
            username: 'alice',
            email: '  ALICE@Example.COM ',
            passwordHash: 'hashed-password',
            fullname: 'Alice Nguyen',
        );
    }

    public function test_create_with_hashed_password_normalizes_inputs_and_creates_user_in_transaction(): void
    {
        $createdUser = new User([
            'username' => 'alice',
            'email' => 'alice@example.com',
            'fullname' => 'Alice Nguyen',
            'role' => Roles::STUDENT,
        ]);

        $this->userRepository
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturnNull();

        $this->userRepository
            ->shouldReceive('findByEmail')
            ->once()
            ->with('alice@example.com')
            ->andReturnNull();

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->userRepository
            ->shouldReceive('create')
            ->once()
            ->with([
                'username' => 'alice',
                'email' => 'alice@example.com',
                'password' => 'hashed-password',
                'fullname' => 'Alice Nguyen',
                'role' => Roles::STUDENT,
                'status' => UserStatuses::ACTIVE,
            ])
            ->andReturn($createdUser);

        $result = $this->userService->createWithHashedPassword(
            username: '  Alice  ',
            email: '  ALICE@Example.COM  ',
            passwordHash: 'hashed-password',
            fullname: '  Alice Nguyen  ',
        );

        $this->assertSame($createdUser, $result);
    }

    public function test_get_by_id_returns_user_when_found(): void
    {
        $user = new User(['username' => 'alice']);
        $user->id = 10;

        $this->userRepository
            ->shouldReceive('findById')
            ->once()
            ->with(10)
            ->andReturn($user);

        $this->assertSame($user, $this->userService->getById(10));
    }

    public function test_get_by_id_throws_not_found_when_missing(): void
    {
        $this->userRepository
            ->shouldReceive('findById')
            ->once()
            ->with(999)
            ->andReturnNull();

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(UserMessages::NOT_FOUND);

        $this->userService->getById(999);
    }

    public function test_find_by_username_normalizes_input(): void
    {
        $user = new User(['username' => 'alice']);

        $this->userRepository
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturn($user);

        $this->assertSame($user, $this->userService->findByUsername('  ALICE '));
    }

    public function test_get_password_hash_verifies_user_exists_and_returns_hash(): void
    {
        $user = new User(['username' => 'alice']);
        $user->id = 7;

        $this->userRepository
            ->shouldReceive('findById')
            ->once()
            ->with(7)
            ->andReturn($user);

        $this->userRepository
            ->shouldReceive('findPassword')
            ->once()
            ->with(7)
            ->andReturn('$2y$hash');

        $this->assertSame('$2y$hash', $this->userService->getPasswordHash(7));
    }

    public function test_update_fullname_trims_value_and_updates_user(): void
    {
        $user = new User(['username' => 'alice', 'fullname' => 'Old Name']);
        $user->id = 5;

        $updated = new User(['username' => 'alice', 'fullname' => 'New Name']);
        $updated->id = 5;

        $this->userRepository
            ->shouldReceive('findById')
            ->once()
            ->with(5)
            ->andReturn($user);

        $this->userRepository
            ->shouldReceive('update')
            ->once()
            ->with($user, ['fullname' => 'New Name'])
            ->andReturn($updated);

        $this->assertSame($updated, $this->userService->updateFullname(5, '  New Name  '));
    }

    public function test_update_password_hash_updates_existing_user(): void
    {
        $user = new User(['username' => 'alice']);
        $user->id = 5;

        $this->userRepository
            ->shouldReceive('findById')
            ->once()
            ->with(5)
            ->andReturn($user);

        $this->userRepository
            ->shouldReceive('update')
            ->once()
            ->with($user, ['password' => 'new-hash'])
            ->andReturn($user);

        $this->assertSame($user, $this->userService->updatePasswordHash(5, 'new-hash'));
    }

    public function test_update_last_login_at_sets_current_timestamp(): void
    {
        $now = Carbon::parse('2026-12-14 15:00:00');
        Carbon::setTestNow($now);

        $user = new User(['username' => 'alice']);
        $user->id = 5;

        $this->userRepository
            ->shouldReceive('findById')
            ->once()
            ->with(5)
            ->andReturn($user);

        $this->userRepository
            ->shouldReceive('update')
            ->once()
            ->withArgs(function (User $targetUser, array $data) use ($user, $now): bool {
                return $targetUser === $user
                    && isset($data['lastlogin'])
                    && $data['lastlogin']->equalTo($now);
            })
            ->andReturn($user);

        $this->assertSame($user, $this->userService->updateLastLoginAt(5));
    }

    public function test_get_all_normalizes_blank_search_and_formats_pagination_meta(): void
    {
        $user = new User([
            'username' => 'alice',
            'email' => 'alice@example.com',
            'fullname' => 'Alice Nguyen',
            'role' => Roles::STUDENT,
            'status' => UserStatuses::ACTIVE,
        ]);
        $user->id = 3;
        $user->setAttribute('completed_lessons_count', '2');
        $user->setAttribute('quiz_attempts_count', '5');

        $this->userRepository
            ->shouldReceive('findAll')
            ->once()
            ->with(null, Roles::STUDENT, UserStatuses::ACTIVE, 2, 10)
            ->andReturn([
                'items' => new Collection([$user]),
                'total' => 11,
            ]);

        $result = $this->userService->getAll(
            search: '   ',
            role: Roles::STUDENT,
            status: UserStatuses::ACTIVE,
            page: 2,
            perPage: 10,
        );

        $this->assertCount(1, $result['data']);
        $this->assertSame(2, $result['data'][0]['completed_lessons_count']);
        $this->assertSame(5, $result['data'][0]['quiz_attempts_count']);
        $this->assertSame([
            'pagination' => [
                'current_page' => 2,
                'per_page' => 10,
                'total' => 11,
                'last_page' => 2,
            ],
        ], $result['meta']);
    }

    public function test_get_detail_by_id_merges_learning_summary(): void
    {
        $user = new User([
            'username' => 'alice',
            'email' => 'alice@example.com',
            'fullname' => 'Alice Nguyen',
            'role' => Roles::STUDENT,
            'status' => UserStatuses::ACTIVE,
        ]);
        $user->id = 9;

        $summary = [
            'completed_lessons_count' => 3,
            'in_progress_lessons_count' => 1,
            'quiz_attempts_count' => 4,
            'average_quiz_score' => 8.25,
        ];

        $this->userRepository
            ->shouldReceive('findById')
            ->once()
            ->with(9)
            ->andReturn($user);

        $this->userRepository
            ->shouldReceive('findLearningSummary')
            ->once()
            ->with($user)
            ->andReturn([
                'completed_lessons_count' => 3,
                'in_progress_lessons_count' => 1,
                'quiz_attempts_count' => 4,
                'average_quiz_score' => 8.254,
            ]);

        $detail = $this->userService->getDetailById(9);

        $this->assertSame(9, $detail['id']);
        $this->assertSame($summary, $detail['learning_summary']);
    }

    public function test_update_status_rejects_admin_accounts(): void
    {
        $admin = new User([
            'username' => 'admin_01',
            'role' => Roles::ADMIN,
            'status' => UserStatuses::ACTIVE,
        ]);
        $admin->id = 1;

        $this->userRepository
            ->shouldReceive('findById')
            ->once()
            ->with(1)
            ->andReturn($admin);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(403);
        $this->expectExceptionMessage(UserMessages::CANNOT_CHANGE_ADMIN_STATUS);

        $this->userService->updateStatus(1, UserStatuses::INACTIVE);
    }

    public function test_update_status_locks_student_and_revokes_refresh_tokens(): void
    {
        $student = new User([
            'username' => 'student_01',
            'role' => Roles::STUDENT,
            'status' => UserStatuses::ACTIVE,
        ]);
        $student->id = 4;

        $locked = new User([
            'username' => 'student_01',
            'role' => Roles::STUDENT,
            'status' => UserStatuses::INACTIVE,
        ]);
        $locked->id = 4;

        $this->userRepository
            ->shouldReceive('findById')
            ->once()
            ->with(4)
            ->andReturn($student);

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->userRepository
            ->shouldReceive('update')
            ->once()
            ->with($student, ['status' => UserStatuses::INACTIVE])
            ->andReturn($locked);

        $this->userRepository
            ->shouldReceive('revokeRefreshTokens')
            ->once()
            ->with($locked);

        $result = $this->userService->updateStatus(4, UserStatuses::INACTIVE);

        $this->assertSame($locked, $result);
    }
}
