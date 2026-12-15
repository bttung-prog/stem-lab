<?php

namespace Tests\Feature\Auth;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\Roles;
use App\Constants\UserStatuses;
use App\Modules\Auth\ForgotPasswordOtp;
use App\Modules\Auth\RefreshToken;
use App\Modules\User\User;
use App\Utils\JwtHelper;
use App\Utils\PasswordHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class ForgotPasswordTest extends TestCase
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

    public function test_full_forgot_password_flow_resets_password_and_revokes_tokens(): void
    {
        $user = $this->createUser();
        RefreshToken::create([
            'user_id' => $user->id,
            'token' => JwtHelper::generateRefreshToken(['sub' => $user->id, 'role' => $user->role]),
            'expires_at' => now()->addDay(),
        ]);

        // 1. Request OTP
        $this->postJson('/api/v1/auth/forgot-password/otp', [
            'username' => 'alice_01',
            'email' => 'ALICE@example.com',
        ])->assertOk()
            ->assertJson([
                'success' => true,
                'message' => AuthMessages::PASSWORD_RESET_OTP_SENT,
            ]);

        $sentMessages = app('mailer')->getSymfonyTransport()->messages();
        $this->assertCount(1, $sentMessages);
        $emailBody = (string) $sentMessages[0]->getOriginalMessage()->getTextBody();
        preg_match('/\b(\d{8})\b/', $emailBody, $matches);
        $otp = $matches[1] ?? null;
        $this->assertNotNull($otp);

        // 2. Verify OTP
        $this->postJson('/api/v1/auth/forgot-password/verify-otp', [
            'username' => 'alice_01',
            'otp' => $otp,
        ])->assertOk()
            ->assertJson([
                'success' => true,
                'message' => AuthMessages::PASSWORD_RESET_OTP_VERIFIED,
            ]);

        $otpRecord = ForgotPasswordOtp::where('user_id', $user->id)->first();
        $this->assertNotNull($otpRecord?->verified_at);

        // 3. Reset Password
        $this->postJson('/api/v1/auth/forgot-password/reset', [
            'username' => 'alice_01',
            'newPassword' => 'brandNew123',
            'confirmPassword' => 'brandNew123',
        ])->assertOk()
            ->assertJson([
                'success' => true,
                'message' => AuthMessages::PASSWORD_RESET_SUCCESS,
            ])
            ->assertCookieExpired('refreshToken');

        $user->refresh();
        $this->assertTrue(PasswordHelper::comparePassword('brandNew123', $user->password));
        $this->assertDatabaseMissing('forgot_password_otps', ['user_id' => $user->id]);
        $this->assertDatabaseMissing('refresh_tokens', ['user_id' => $user->id]);
    }

    public function test_request_otp_rejects_unknown_user_or_mismatched_email(): void
    {
        $this->createUser();

        $this->postJson('/api/v1/auth/forgot-password/otp', [
            'username' => 'alice_01',
            'email' => 'wrong@example.com',
        ])->assertStatus(404)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::USER_NOT_FOUND,
            ]);
    }

    public function test_request_otp_enforces_60_second_resend_cooldown(): void
    {
        $now = Carbon::parse('2026-12-14 15:00:00');
        Carbon::setTestNow($now);
        $this->createUser();

        $this->postJson('/api/v1/auth/forgot-password/otp', [
            'username' => 'alice_01',
            'email' => 'alice@example.com',
        ])->assertOk();

        Carbon::setTestNow($now->copy()->addSeconds(25));

        $this->postJson('/api/v1/auth/forgot-password/otp', [
            'username' => 'alice_01',
            'email' => 'alice@example.com',
        ])->assertStatus(429)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::otpResendTooSoon(35),
            ]);

        Carbon::setTestNow($now->copy()->addSeconds(61));

        $this->postJson('/api/v1/auth/forgot-password/otp', [
            'username' => 'alice_01',
            'email' => 'alice@example.com',
        ])->assertOk();
    }

    public function test_verify_otp_deletes_record_after_five_wrong_attempts(): void
    {
        $user = $this->createUser();

        ForgotPasswordOtp::create([
            'user_id' => $user->id,
            'email' => $user->email,
            'otp' => hash('sha256', '12345678'),
            'expires_at' => now()->addMinutes(5),
            'attempts' => 0,
        ]);

        for ($i = 1; $i <= 4; $i++) {
            $this->postJson('/api/v1/auth/forgot-password/verify-otp', [
                'username' => 'alice_01',
                'otp' => '00000000',
            ])->assertStatus(400)
                ->assertJson([
                    'success' => false,
                    'message' => AuthMessages::INVALID_OR_EXPIRED_OTP,
                ]);

            $this->assertDatabaseHas('forgot_password_otps', [
                'user_id' => $user->id,
                'attempts' => $i,
            ]);
        }

        // 5th wrong attempt removes OTP record
        $this->postJson('/api/v1/auth/forgot-password/verify-otp', [
            'username' => 'alice_01',
            'otp' => '00000000',
        ])->assertStatus(400);

        $this->assertDatabaseMissing('forgot_password_otps', ['user_id' => $user->id]);
    }

    public function test_verify_otp_deletes_and_rejects_expired_otp(): void
    {
        $user = $this->createUser();

        ForgotPasswordOtp::create([
            'user_id' => $user->id,
            'email' => $user->email,
            'otp' => hash('sha256', '12345678'),
            'expires_at' => now()->subMinute(),
            'attempts' => 0,
        ]);

        $this->postJson('/api/v1/auth/forgot-password/verify-otp', [
            'username' => 'alice_01',
            'otp' => '12345678',
        ])->assertStatus(400)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::INVALID_OR_EXPIRED_OTP,
            ]);

        $this->assertDatabaseMissing('forgot_password_otps', ['user_id' => $user->id]);
    }

    public function test_reset_password_rejects_unverified_or_expired_otp(): void
    {
        $user = $this->createUser();

        ForgotPasswordOtp::create([
            'user_id' => $user->id,
            'email' => $user->email,
            'otp' => hash('sha256', '12345678'),
            'expires_at' => now()->addMinutes(5),
            'attempts' => 0,
            'verified_at' => null,
        ]);

        $this->postJson('/api/v1/auth/forgot-password/reset', [
            'username' => 'alice_01',
            'newPassword' => 'brandNew123',
            'confirmPassword' => 'brandNew123',
        ])->assertStatus(400)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::INVALID_OR_EXPIRED_OTP,
            ]);

        ForgotPasswordOtp::where('user_id', $user->id)->update([
            'verified_at' => now(),
            'expires_at' => now()->subMinute(),
        ]);

        $this->postJson('/api/v1/auth/forgot-password/reset', [
            'username' => 'alice_01',
            'newPassword' => 'brandNew123',
            'confirmPassword' => 'brandNew123',
        ])->assertStatus(400)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::INVALID_OR_EXPIRED_OTP,
            ]);

        $this->assertDatabaseMissing('forgot_password_otps', ['user_id' => $user->id]);
    }

    public function test_forgot_password_endpoints_validate_input_payloads(): void
    {
        $this->postJson('/api/v1/auth/forgot-password/otp', [
            'username' => '',
            'email' => 'bad-email',
        ])->assertStatus(422)
            ->assertJson(['message' => CommonMessages::VALIDATION_ERROR])
            ->assertJsonStructure(['errors' => ['username', 'email']]);

        $this->postJson('/api/v1/auth/forgot-password/verify-otp', [
            'username' => 'alice_01',
            'otp' => '1234',
        ])->assertStatus(422)
            ->assertJson(['message' => CommonMessages::VALIDATION_ERROR])
            ->assertJsonStructure(['errors' => ['otp']]);

        $this->postJson('/api/v1/auth/forgot-password/reset', [
            'username' => 'alice_01',
            'newPassword' => '123',
            'confirmPassword' => '456',
        ])->assertStatus(422)
            ->assertJson(['message' => CommonMessages::VALIDATION_ERROR])
            ->assertJsonStructure(['errors' => ['newPassword', 'confirmPassword']]);
    }

    public function test_forgot_password_otp_is_rate_limited(): void
    {
        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/auth/forgot-password/otp', [
                'username' => 'ghost',
                'email' => 'ghost@example.com',
            ])->assertStatus(404);
        }

        $this->postJson('/api/v1/auth/forgot-password/otp', [
            'username' => 'ghost',
            'email' => 'ghost@example.com',
        ])->assertStatus(429);
    }

    private function createUser(): User
    {
        return User::create([
            'username' => 'alice_01',
            'email' => 'alice@example.com',
            'password' => PasswordHelper::hashPassword('secret123'),
            'fullname' => 'Alice Nguyen',
            'role' => Roles::STUDENT,
            'status' => UserStatuses::ACTIVE,
        ]);
    }
}
