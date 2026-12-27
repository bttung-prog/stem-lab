<?php

namespace Tests\Unit\Modules\Auth;

use App\Constants\AuthMessages;
use App\Constants\Roles;
use App\Constants\UserMessages;
use App\Constants\UserStatuses;
use App\Modules\Auth\AuthRepository;
use App\Modules\Auth\AuthService;
use App\Modules\Auth\ForgotPasswordOtp;
use App\Modules\Auth\RefreshToken;
use App\Modules\User\User;
use App\Modules\User\UserService;
use App\Utils\ApiException;
use App\Utils\GoogleTokenVerifier;
use App\Utils\JwtHelper;
use App\Utils\PasswordHelper;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Mockery;
use Mockery\MockInterface;
use Tests\TestCase;

class AuthServiceTest extends TestCase
{
    private AuthRepository&MockInterface $authRepository;

    private UserService&MockInterface $userService;

    private GoogleTokenVerifier&MockInterface $googleTokenVerifier;

    private AuthService $authService;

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

        $this->authRepository = Mockery::mock(AuthRepository::class);
        $this->userService = Mockery::mock(UserService::class);
        $this->googleTokenVerifier = Mockery::mock(GoogleTokenVerifier::class);
        $this->authService = new AuthService(
            $this->authRepository,
            $this->userService,
            $this->googleTokenVerifier,
        );
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_register_hashes_password_and_delegates_to_user_service(): void
    {
        $createdUser = $this->makeUser();

        $this->userService
            ->shouldReceive('createWithHashedPassword')
            ->once()
            ->withArgs(function (string $username, string $email, string $passwordHash, string $fullname): bool {
                return $username === 'alice'
                    && $email === 'alice@example.com'
                    && $fullname === 'Alice Nguyen'
                    && $passwordHash !== 'secret123'
                    && PasswordHelper::comparePassword('secret123', $passwordHash);
            })
            ->andReturn($createdUser);

        $result = $this->authService->register('alice', 'alice@example.com', 'secret123', 'Alice Nguyen');

        $this->assertSame($createdUser, $result);
    }

    public function test_login_rejects_unknown_user(): void
    {
        $this->userService
            ->shouldReceive('findByUsername')
            ->once()
            ->with('ghost')
            ->andReturnNull();

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(401);
        $this->expectExceptionMessage(AuthMessages::INVALID_CREDENTIALS);

        $this->authService->login('ghost', 'secret123');
    }

    public function test_login_rejects_wrong_password(): void
    {
        $user = $this->makeUser(password: PasswordHelper::hashPassword('correct123'));

        $this->userService
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturn($user);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(401);
        $this->expectExceptionMessage(AuthMessages::INVALID_CREDENTIALS);

        $this->authService->login('alice', 'wrong123');
    }

    public function test_login_rejects_inactive_account(): void
    {
        $user = $this->makeUser(
            password: PasswordHelper::hashPassword('secret123'),
            status: UserStatuses::INACTIVE,
        );

        $this->userService
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturn($user);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(403);
        $this->expectExceptionMessage(AuthMessages::ACCOUNT_INACTIVE_OR_LOCKED);

        $this->authService->login('alice', 'secret123');
    }

    public function test_login_returns_tokens_persists_refresh_token_and_updates_last_login(): void
    {
        $user = $this->makeUser(password: PasswordHelper::hashPassword('secret123'));

        $this->userService
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturn($user);

        $this->authRepository
            ->shouldReceive('createRefreshToken')
            ->once()
            ->withArgs(fn (int $userId, string $token): bool => $userId === $user->id && $token !== '')
            ->andReturn(new RefreshToken);

        $this->userService
            ->shouldReceive('updateLastLoginAt')
            ->once()
            ->with($user->id)
            ->andReturn($user);

        $result = $this->authService->login('alice', 'secret123');

        $this->assertSame($user, $result['user']);
        $this->assertSame($user->id, JwtHelper::verifyAccessToken($result['accessToken'])->sub);
        $this->assertSame($user->role, JwtHelper::verifyAccessToken($result['accessToken'])->role);
        $this->assertSame($user->id, JwtHelper::verifyRefreshToken($result['refreshToken'])->sub);
    }

    public function test_refresh_token_rejects_empty_token(): void
    {
        $this->expectException(ApiException::class);
        $this->expectExceptionCode(401);
        $this->expectExceptionMessage(AuthMessages::INVALID_OR_EXPIRED_REFRESH_TOKEN);

        $this->authService->refreshToken(null);
    }

    public function test_refresh_token_rejects_unlisted_token(): void
    {
        $token = JwtHelper::generateRefreshToken(['sub' => 1, 'role' => Roles::STUDENT]);

        $this->authRepository
            ->shouldReceive('findRefreshToken')
            ->once()
            ->with($token)
            ->andReturnNull();

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(401);
        $this->expectExceptionMessage(AuthMessages::INVALID_OR_EXPIRED_REFRESH_TOKEN);

        $this->authService->refreshToken($token);
    }

    public function test_refresh_token_deletes_and_rejects_expired_stored_token(): void
    {
        $token = JwtHelper::generateRefreshToken(['sub' => 1, 'role' => Roles::STUDENT]);
        $stored = new RefreshToken(['expires_at' => now()->subMinute()]);

        $this->authRepository
            ->shouldReceive('findRefreshToken')
            ->once()
            ->with($token)
            ->andReturn($stored);

        $this->authRepository
            ->shouldReceive('deleteRefreshToken')
            ->once()
            ->with($token)
            ->andReturn(1);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(401);
        $this->expectExceptionMessage(AuthMessages::INVALID_OR_EXPIRED_REFRESH_TOKEN);

        $this->authService->refreshToken($token);
    }

    public function test_refresh_token_revokes_tokens_and_rejects_inactive_user(): void
    {
        $token = JwtHelper::generateRefreshToken(['sub' => 1, 'role' => Roles::STUDENT]);
        $stored = new RefreshToken(['expires_at' => now()->addHour()]);
        $inactiveUser = $this->makeUser(status: UserStatuses::INACTIVE);

        $this->authRepository
            ->shouldReceive('findRefreshToken')
            ->once()
            ->with($token)
            ->andReturn($stored);

        $this->userService
            ->shouldReceive('getById')
            ->once()
            ->with(1)
            ->andReturn($inactiveUser);

        $this->authRepository
            ->shouldReceive('deleteRefreshTokenByUserId')
            ->once()
            ->with(1)
            ->andReturn(1);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(403);
        $this->expectExceptionMessage(AuthMessages::ACCOUNT_INACTIVE_OR_LOCKED);

        $this->authService->refreshToken($token);
    }

    public function test_refresh_token_rotates_tokens_for_active_user(): void
    {
        $oldToken = JwtHelper::generateRefreshToken(['sub' => 1, 'role' => Roles::STUDENT]);
        $stored = new RefreshToken(['expires_at' => now()->addHour()]);
        $activeUser = $this->makeUser();

        $this->authRepository
            ->shouldReceive('findRefreshToken')
            ->once()
            ->with($oldToken)
            ->andReturn($stored);

        $this->userService
            ->shouldReceive('getById')
            ->once()
            ->with(1)
            ->andReturn($activeUser);

        $this->authRepository
            ->shouldReceive('createRefreshToken')
            ->once()
            ->withArgs(fn (int $userId, string $newToken): bool => $userId === 1 && $newToken !== $oldToken)
            ->andReturn(new RefreshToken);

        $result = $this->authService->refreshToken($oldToken);

        $this->assertSame(1, JwtHelper::verifyAccessToken($result['accessToken'])->sub);
        $this->assertNotSame($oldToken, $result['refreshToken']);
    }

    public function test_logout_skips_repository_when_token_is_empty(): void
    {
        $this->authRepository->shouldNotReceive('deleteRefreshToken');

        $this->authService->logout(null);
        $this->authService->logout('');
    }

    public function test_logout_deletes_provided_refresh_token(): void
    {
        $this->authRepository
            ->shouldReceive('deleteRefreshToken')
            ->once()
            ->with('some-token')
            ->andReturn(1);

        $this->authService->logout('some-token');
    }

    public function test_change_password_rejects_incorrect_old_password(): void
    {
        $this->userService
            ->shouldReceive('getPasswordHash')
            ->once()
            ->with(1)
            ->andReturn(PasswordHelper::hashPassword('current123'));

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(400);
        $this->expectExceptionMessage(UserMessages::OLD_PASSWORD_INCORRECT);

        $this->authService->changePassword(1, 'wrong123', 'newpass123');
    }

    public function test_change_password_updates_hash_and_revokes_refresh_tokens_in_transaction(): void
    {
        $this->userService
            ->shouldReceive('getPasswordHash')
            ->once()
            ->with(1)
            ->andReturn(PasswordHelper::hashPassword('current123'));

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->userService
            ->shouldReceive('updatePasswordHash')
            ->once()
            ->withArgs(fn (int $userId, string $hash): bool => $userId === 1 && PasswordHelper::comparePassword('newpass123', $hash))
            ->andReturn($this->makeUser());

        $this->authRepository
            ->shouldReceive('deleteRefreshTokenByUserId')
            ->once()
            ->with(1)
            ->andReturn(1);

        $this->authService->changePassword(1, 'current123', 'newpass123');
    }

    public function test_request_forgot_password_otp_rejects_mismatched_email(): void
    {
        $user = $this->makeUser(email: 'alice@example.com');

        $this->userService
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturn($user);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(404);
        $this->expectExceptionMessage(AuthMessages::USER_NOT_FOUND);

        $this->authService->requestForgotPasswordOtp('alice', 'other@example.com');
    }

    public function test_request_forgot_password_otp_enforces_resend_cooldown(): void
    {
        $now = Carbon::parse('2026-12-14 15:00:00');
        Carbon::setTestNow($now);

        $user = $this->makeUser(email: 'alice@example.com');
        $existingOtp = new ForgotPasswordOtp;
        $existingOtp->updated_at = $now->copy()->subSeconds(20);

        $this->userService
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturn($user);

        $this->authRepository
            ->shouldReceive('findForgotPasswordOtpByUserId')
            ->once()
            ->with($user->id)
            ->andReturn($existingOtp);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(429);
        $this->expectExceptionMessage(AuthMessages::otpResendTooSoon(40));

        $this->authService->requestForgotPasswordOtp('alice', 'ALICE@example.com');
    }

    public function test_request_forgot_password_otp_upserts_hashed_otp_and_sends_mail(): void
    {
        $now = Carbon::parse('2026-12-14 15:00:00');
        Carbon::setTestNow($now);

        $user = $this->makeUser(email: 'alice@example.com');

        $this->userService
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturn($user);

        $this->authRepository
            ->shouldReceive('findForgotPasswordOtpByUserId')
            ->once()
            ->with($user->id)
            ->andReturnNull();

        $capturedHash = null;
        $this->authRepository
            ->shouldReceive('upsertForgotPasswordOtp')
            ->once()
            ->withArgs(function (int $userId, string $email, string $otpHash, Carbon $expiresAt) use ($user, $now, &$capturedHash): bool {
                $capturedHash = $otpHash;

                return $userId === $user->id
                    && $email === 'alice@example.com'
                    && strlen($otpHash) === 64
                    && $expiresAt->equalTo($now->copy()->addMinutes(5));
            })
            ->andReturn(new ForgotPasswordOtp);

        $sentBody = null;
        Mail::shouldReceive('raw')
            ->once()
            ->withArgs(function (string $text, callable $callback) use (&$sentBody): bool {
                $sentBody = $text;

                return str_contains($text, 'Mã OTP đặt lại mật khẩu của bạn là:');
            });

        $this->authService->requestForgotPasswordOtp('alice', '  ALICE@Example.com  ');

        $this->assertNotNull($sentBody);
        preg_match('/\b(\d{8})\b/', $sentBody, $matches);
        $this->assertNotEmpty($matches[1] ?? null);
        $this->assertSame(hash('sha256', $matches[1]), $capturedHash);
    }

    public function test_verify_forgot_password_otp_deletes_record_on_fifth_failed_attempt(): void
    {
        $user = $this->makeUser();
        $record = new ForgotPasswordOtp([
            'otp' => hash('sha256', '12345678'),
            'expires_at' => now()->addMinutes(3),
            'attempts' => 4,
        ]);

        $this->userService
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturn($user);

        $this->authRepository
            ->shouldReceive('findForgotPasswordOtpByUserId')
            ->once()
            ->with($user->id)
            ->andReturn($record);

        $this->authRepository
            ->shouldReceive('incrementForgotPasswordOtpAttempts')
            ->once()
            ->with($user->id)
            ->andReturn(1);

        $this->authRepository
            ->shouldReceive('deleteForgotPasswordOtpByUserId')
            ->once()
            ->with($user->id)
            ->andReturn(1);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(400);
        $this->expectExceptionMessage(AuthMessages::INVALID_OR_EXPIRED_OTP);

        $this->authService->verifyForgotPasswordOtp('alice', '87654321');
    }

    public function test_verify_forgot_password_otp_marks_record_verified_on_match(): void
    {
        $user = $this->makeUser();
        $record = new ForgotPasswordOtp([
            'otp' => hash('sha256', '12345678'),
            'expires_at' => now()->addMinutes(3),
            'attempts' => 0,
        ]);

        $this->userService
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturn($user);

        $this->authRepository
            ->shouldReceive('findForgotPasswordOtpByUserId')
            ->once()
            ->with($user->id)
            ->andReturn($record);

        $this->authRepository
            ->shouldReceive('markForgotPasswordOtpVerified')
            ->once()
            ->with($user->id)
            ->andReturn(1);

        $this->authService->verifyForgotPasswordOtp('alice', ' 12345678 ');
    }

    public function test_reset_password_rejects_unverified_otp(): void
    {
        $user = $this->makeUser();
        $record = new ForgotPasswordOtp([
            'expires_at' => now()->addMinutes(3),
            'verified_at' => null,
        ]);

        $this->userService
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturn($user);

        $this->authRepository
            ->shouldReceive('findForgotPasswordOtpByUserId')
            ->once()
            ->with($user->id)
            ->andReturn($record);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(400);
        $this->expectExceptionMessage(AuthMessages::INVALID_OR_EXPIRED_OTP);

        $this->authService->resetPassword('alice', 'newpass123');
    }

    public function test_reset_password_updates_password_and_clears_otp_and_refresh_tokens(): void
    {
        $user = $this->makeUser();
        $record = new ForgotPasswordOtp([
            'expires_at' => now()->addMinutes(3),
            'verified_at' => now(),
        ]);

        $this->userService
            ->shouldReceive('findByUsername')
            ->once()
            ->with('alice')
            ->andReturn($user);

        $this->authRepository
            ->shouldReceive('findForgotPasswordOtpByUserId')
            ->once()
            ->with($user->id)
            ->andReturn($record);

        DB::shouldReceive('transaction')
            ->once()
            ->andReturnUsing(static fn (callable $callback) => $callback());

        $this->userService
            ->shouldReceive('updatePasswordHash')
            ->once()
            ->withArgs(fn (int $userId, string $hash): bool => $userId === $user->id && PasswordHelper::comparePassword('newpass123', $hash))
            ->andReturn($user);

        $this->authRepository
            ->shouldReceive('deleteForgotPasswordOtpByUserId')
            ->once()
            ->with($user->id)
            ->andReturn(1);

        $this->authRepository
            ->shouldReceive('deleteRefreshTokenByUserId')
            ->once()
            ->with($user->id)
            ->andReturn(1);

        $this->authService->resetPassword('alice', 'newpass123');
    }

    private function makeUser(
        int $id = 1,
        string $username = 'alice',
        string $email = 'alice@example.com',
        string $password = 'hashed-password',
        string $status = UserStatuses::ACTIVE,
        string $role = Roles::STUDENT,
    ): User {
        $user = new User([
            'username' => $username,
            'email' => $email,
            'password' => $password,
            'fullname' => 'Alice Nguyen',
            'status' => $status,
            'role' => $role,
        ]);
        $user->id = $id;

        return $user;
    }
}
