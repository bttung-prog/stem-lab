<?php

namespace Tests\Feature\Auth;

use App\Constants\AuthMessages;
use App\Constants\Roles;
use App\Constants\UserStatuses;
use App\Modules\Auth\RefreshToken;
use App\Modules\User\User;
use App\Utils\JwtHelper;
use App\Utils\PasswordHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TokenAndLogoutTest extends TestCase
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

    public function test_refresh_token_rotates_tokens_and_invalidates_previous_refresh_token(): void
    {
        $user = $this->createUser();
        $oldRefreshToken = JwtHelper::generateRefreshToken([
            'sub' => $user->id,
            'role' => $user->role,
        ]);

        RefreshToken::create([
            'user_id' => $user->id,
            'token' => $oldRefreshToken,
            'expires_at' => now()->addDay(),
        ]);

        $response = $this->withCredentials()
            ->withUnencryptedCookie('refreshToken', $oldRefreshToken)
            ->postJson('/api/v1/auth/refresh-token');

        $response->assertOk()
            ->assertJson([
                'success' => true,
                'message' => AuthMessages::REFRESH_TOKEN_SUCCESS,
            ])
            ->assertCookie('refreshToken');

        $newAccessToken = $response->json('data.accessToken');
        $this->assertSame($user->id, JwtHelper::verifyAccessToken($newAccessToken)->sub);

        $newCookie = $response->getCookie('refreshToken', false);
        $this->assertNotNull($newCookie);
        $this->assertNotSame($oldRefreshToken, $newCookie->getValue());

        $this->assertDatabaseHas('refresh_tokens', [
            'user_id' => $user->id,
            'token' => $newCookie->getValue(),
        ]);

        $this->withCredentials()
            ->withUnencryptedCookie('refreshToken', $oldRefreshToken)
            ->postJson('/api/v1/auth/refresh-token')
            ->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::INVALID_OR_EXPIRED_REFRESH_TOKEN,
            ]);
    }

    public function test_refresh_token_rejects_missing_cookie(): void
    {
        $this->postJson('/api/v1/auth/refresh-token')
            ->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::INVALID_OR_EXPIRED_REFRESH_TOKEN,
            ]);
    }

    public function test_refresh_token_rejects_invalid_jwt(): void
    {
        $this->withCredentials()
            ->withUnencryptedCookie('refreshToken', 'not-a-valid-jwt')
            ->postJson('/api/v1/auth/refresh-token')
            ->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::INVALID_OR_EXPIRED_REFRESH_TOKEN,
            ]);
    }

    public function test_refresh_token_deletes_and_rejects_expired_database_record(): void
    {
        $user = $this->createUser();
        $refreshToken = JwtHelper::generateRefreshToken([
            'sub' => $user->id,
            'role' => $user->role,
        ]);

        RefreshToken::create([
            'user_id' => $user->id,
            'token' => $refreshToken,
            'expires_at' => now()->subMinute(),
        ]);

        $this->withCredentials()
            ->withUnencryptedCookie('refreshToken', $refreshToken)
            ->postJson('/api/v1/auth/refresh-token')
            ->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::INVALID_OR_EXPIRED_REFRESH_TOKEN,
            ]);

        $this->assertDatabaseMissing('refresh_tokens', ['user_id' => $user->id]);
    }

    public function test_refresh_token_revokes_token_and_rejects_inactive_user(): void
    {
        $user = $this->createUser(status: UserStatuses::INACTIVE);
        $refreshToken = JwtHelper::generateRefreshToken([
            'sub' => $user->id,
            'role' => $user->role,
        ]);

        RefreshToken::create([
            'user_id' => $user->id,
            'token' => $refreshToken,
            'expires_at' => now()->addDay(),
        ]);

        $this->withCredentials()
            ->withUnencryptedCookie('refreshToken', $refreshToken)
            ->postJson('/api/v1/auth/refresh-token')
            ->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::ACCOUNT_INACTIVE_OR_LOCKED,
            ]);

        $this->assertDatabaseMissing('refresh_tokens', ['user_id' => $user->id]);
    }

    public function test_logout_deletes_refresh_token_and_expires_cookie(): void
    {
        $user = $this->createUser();
        $refreshToken = JwtHelper::generateRefreshToken([
            'sub' => $user->id,
            'role' => $user->role,
        ]);

        RefreshToken::create([
            'user_id' => $user->id,
            'token' => $refreshToken,
            'expires_at' => now()->addDay(),
        ]);

        $response = $this->withCredentials()
            ->withUnencryptedCookie('refreshToken', $refreshToken)
            ->postJson('/api/v1/auth/logout');

        $response->assertOk()
            ->assertJson([
                'success' => true,
                'message' => AuthMessages::LOGOUT_SUCCESS,
                'data' => null,
            ])
            ->assertCookieExpired('refreshToken');

        $this->assertDatabaseMissing('refresh_tokens', ['user_id' => $user->id]);
    }

    public function test_logout_succeeds_even_without_cookie(): void
    {
        $this->postJson('/api/v1/auth/logout')
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => AuthMessages::LOGOUT_SUCCESS,
                'data' => null,
            ])
            ->assertCookieExpired('refreshToken');
    }

    private function createUser(string $status = UserStatuses::ACTIVE): User
    {
        return User::create([
            'username' => 'alice_01',
            'email' => 'alice@example.com',
            'password' => PasswordHelper::hashPassword('secret123'),
            'fullname' => 'Alice Nguyen',
            'role' => Roles::STUDENT,
            'status' => $status,
        ]);
    }
}
