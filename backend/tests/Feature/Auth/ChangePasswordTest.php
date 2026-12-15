<?php

namespace Tests\Feature\Auth;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\Roles;
use App\Constants\UserMessages;
use App\Constants\UserStatuses;
use App\Modules\Auth\RefreshToken;
use App\Modules\User\User;
use App\Utils\JwtHelper;
use App\Utils\PasswordHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ChangePasswordTest extends TestCase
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

    public function test_change_password_requires_authentication(): void
    {
        $this->putJson('/api/v1/auth/change-password', [
            'oldPassword' => 'secret123',
            'newPassword' => 'newpass123',
            'confirmPassword' => 'newpass123',
        ])->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::UNAUTHORIZED,
            ]);
    }

    public function test_change_password_updates_password_revokes_refresh_tokens_and_clears_cookie(): void
    {
        $user = $this->createUser();
        $accessToken = JwtHelper::generateAccessToken(['sub' => $user->id, 'role' => $user->role]);

        RefreshToken::create([
            'user_id' => $user->id,
            'token' => JwtHelper::generateRefreshToken(['sub' => $user->id, 'role' => $user->role]),
            'expires_at' => now()->addDay(),
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$accessToken}")
            ->putJson('/api/v1/auth/change-password', [
                'oldPassword' => 'secret123',
                'newPassword' => 'newpass123',
                'confirmPassword' => 'newpass123',
            ]);

        $response->assertOk()
            ->assertJson([
                'success' => true,
                'message' => AuthMessages::CHANGE_PASSWORD_SUCCESS,
                'data' => null,
            ])
            ->assertCookieExpired('refreshToken');

        $user->refresh();
        $this->assertTrue(PasswordHelper::comparePassword('newpass123', $user->password));
        $this->assertFalse(PasswordHelper::comparePassword('secret123', $user->password));
        $this->assertDatabaseMissing('refresh_tokens', ['user_id' => $user->id]);
    }

    public function test_change_password_rejects_wrong_old_password(): void
    {
        $user = $this->createUser();
        $accessToken = JwtHelper::generateAccessToken(['sub' => $user->id, 'role' => $user->role]);

        $this->withHeader('Authorization', "Bearer {$accessToken}")
            ->putJson('/api/v1/auth/change-password', [
                'oldPassword' => 'wrong-old',
                'newPassword' => 'newpass123',
                'confirmPassword' => 'newpass123',
            ])->assertStatus(400)
            ->assertJson([
                'success' => false,
                'message' => UserMessages::OLD_PASSWORD_INCORRECT,
            ]);
    }

    public function test_change_password_validates_payload(): void
    {
        $user = $this->createUser();
        $accessToken = JwtHelper::generateAccessToken(['sub' => $user->id, 'role' => $user->role]);

        $this->withHeader('Authorization', "Bearer {$accessToken}")
            ->putJson('/api/v1/auth/change-password', [
                'oldPassword' => 'secret123',
                'newPassword' => 'secret123',
                'confirmPassword' => 'different123',
            ])->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::VALIDATION_ERROR,
            ])
            ->assertJsonStructure([
                'errors' => ['newPassword', 'confirmPassword'],
            ]);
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
