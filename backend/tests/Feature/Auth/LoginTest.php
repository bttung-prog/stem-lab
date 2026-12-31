<?php

namespace Tests\Feature\Auth;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\Roles;
use App\Constants\UserStatuses;
use App\Modules\Auth\RefreshToken;
use App\Modules\User\User;
use App\Utils\JwtHelper;
use App\Utils\PasswordHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LoginTest extends TestCase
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

    public function test_login_succeeds_sets_refresh_cookie_persists_token_and_updates_last_login(): void
    {
        $user = User::create([
            'username' => 'alice_01',
            'email' => 'alice@example.com',
            'password' => PasswordHelper::hashPassword('secret123'),
            'fullname' => 'Alice Nguyen',
            'role' => Roles::STUDENT,
            'status' => UserStatuses::ACTIVE,
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'username' => '  ALICE_01 ',
            'password' => 'secret123',
        ]);

        $response->assertOk()
            ->assertJson([
                'success' => true,
                'message' => AuthMessages::LOGIN_SUCCESS,
                'data' => [
                    'user' => [
                        'id' => $user->id,
                        'username' => 'alice_01',
                        'email' => 'alice@example.com',
                    ],
                ],
            ])
            ->assertJsonMissingPath('data.user.password')
            ->assertCookie('refreshToken');

        $accessToken = $response->json('data.accessToken');
        $this->assertIsString($accessToken);
        $claims = JwtHelper::verifyAccessToken($accessToken);
        $this->assertSame($user->id, $claims->sub);
        $this->assertSame(Roles::STUDENT, $claims->role);

        $cookie = $response->getCookie('refreshToken', false);
        $this->assertNotNull($cookie);
        $this->assertTrue($cookie->isHttpOnly());

        $storedToken = RefreshToken::where('user_id', $user->id)->first();
        $this->assertNotNull($storedToken);
        $this->assertSame($cookie->getValue(), $storedToken->token);

        $user->refresh();
        $this->assertNotNull($user->lastlogin);
    }

    public function test_login_succeeds_with_email_identifier(): void
    {
        $user = User::create([
            'username' => 'admin_test',
            'email' => 'admin@example.com',
            'password' => PasswordHelper::hashPassword('Admin@123'),
            'fullname' => 'Admin Test',
            'role' => Roles::ADMIN,
            'status' => UserStatuses::ACTIVE,
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'username' => '  ADMIN@Example.com ',
            'password' => 'Admin@123',
        ]);

        $response->assertOk()
            ->assertJson([
                'success' => true,
                'message' => AuthMessages::LOGIN_SUCCESS,
                'data' => [
                    'user' => [
                        'id' => $user->id,
                        'username' => 'admin_test',
                        'role' => Roles::ADMIN,
                    ],
                ],
            ]);
    }

    public function test_login_rejects_unknown_username(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'username' => 'nonexistent',
            'password' => 'secret123',
        ]);

        $response->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::INVALID_CREDENTIALS,
            ]);
    }

    public function test_login_rejects_wrong_password(): void
    {
        User::create([
            'username' => 'alice_01',
            'email' => 'alice@example.com',
            'password' => PasswordHelper::hashPassword('secret123'),
            'fullname' => 'Alice Nguyen',
            'role' => Roles::STUDENT,
            'status' => UserStatuses::ACTIVE,
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'username' => 'alice_01',
            'password' => 'wrong-password',
        ]);

        $response->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::INVALID_CREDENTIALS,
            ]);
    }

    public function test_login_rejects_inactive_account(): void
    {
        User::create([
            'username' => 'locked_user',
            'email' => 'locked@example.com',
            'password' => PasswordHelper::hashPassword('secret123'),
            'fullname' => 'Locked User',
            'role' => Roles::STUDENT,
            'status' => UserStatuses::INACTIVE,
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'username' => 'locked_user',
            'password' => 'secret123',
        ]);

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::ACCOUNT_INACTIVE_OR_LOCKED,
            ]);
    }

    public function test_login_validates_required_fields(): void
    {
        $response = $this->postJson('/api/v1/auth/login', []);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::VALIDATION_ERROR,
            ])
            ->assertJsonStructure([
                'errors' => ['username', 'password'],
            ]);
    }

    public function test_login_is_rate_limited_after_ten_requests_per_minute(): void
    {
        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/auth/login', [
                'username' => 'nobody',
                'password' => 'secret123',
            ])->assertStatus(401);
        }

        $this->postJson('/api/v1/auth/login', [
            'username' => 'nobody',
            'password' => 'secret123',
        ])->assertStatus(429);
    }
}
