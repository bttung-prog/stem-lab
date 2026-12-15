<?php

namespace Tests\Feature\Auth;

use App\Constants\AuthMessages;
use App\Constants\UserStatuses;
use App\Modules\User\User;
use App\Utils\ApiException;
use App\Utils\GoogleTokenVerifier;
use App\Utils\PasswordHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Mockery;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_google_login_creates_new_user_with_unique_username_and_returns_tokens(): void
    {
        $mock = Mockery::mock(GoogleTokenVerifier::class);
        $mock->shouldReceive('verify')
            ->once()
            ->with('valid-google-id-token')
            ->andReturn([
                'google_id' => 'google-sub-123',
                'email'     => 'Nguyen.Van.A@gmail.com',
                'fullname'  => 'Nguyen Van A',
            ]);
        $this->app->instance(GoogleTokenVerifier::class, $mock);

        $response = $this->postJson('/api/v1/auth/google', [
            'idToken' => 'valid-google-id-token',
        ]);

        $response->assertOk()
            ->assertJsonPath('message', AuthMessages::LOGIN_SUCCESS)
            ->assertJsonPath('data.user.email', 'nguyen.van.a@gmail.com')
            ->assertJsonPath('data.user.username', 'nguyen_van_a')
            ->assertJsonPath('data.user.fullname', 'Nguyen Van A')
            ->assertJsonStructure([
                'data' => [
                    'user' => ['id', 'username', 'email', 'fullname', 'role', 'status'],
                    'accessToken',
                ],
            ])
            ->assertCookie('refreshToken');

        $this->assertDatabaseHas('users', [
            'email'     => 'nguyen.van.a@gmail.com',
            'google_id' => 'google-sub-123',
            'password'  => null,
        ]);
    }

    public function test_google_login_links_existing_email_user(): void
    {
        $existingUser = User::create([
            'username' => 'existing_user',
            'email'    => 'existing@gmail.com',
            'password' => PasswordHelper::hashPassword('secret123'),
            'fullname' => 'Existing User',
        ]);

        $mock = Mockery::mock(GoogleTokenVerifier::class);
        $mock->shouldReceive('verify')
            ->once()
            ->with('link-token')
            ->andReturn([
                'google_id' => 'google-sub-999',
                'email'     => 'existing@gmail.com',
                'fullname'  => 'Existing User',
            ]);
        $this->app->instance(GoogleTokenVerifier::class, $mock);

        $response = $this->postJson('/api/v1/auth/google', [
            'idToken' => 'link-token',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.user.id', $existingUser->id)
            ->assertJsonPath('data.user.username', 'existing_user');

        $this->assertDatabaseHas('users', [
            'id'        => $existingUser->id,
            'google_id' => 'google-sub-999',
        ]);
    }

    public function test_google_only_user_cannot_login_with_password(): void
    {
        User::create([
            'username'  => 'google_user',
            'email'     => 'googleuser@gmail.com',
            'google_id' => 'google-sub-456',
            'password'  => null,
            'fullname'  => 'Google User',
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'username' => 'google_user',
            'password' => 'anypassword',
        ]);

        $response->assertStatus(401)
            ->assertJsonPath('message', AuthMessages::GOOGLE_ACCOUNT_PASSWORD_LOGIN_NOT_ALLOWED);
    }

    public function test_google_login_rejects_invalid_token(): void
    {
        $mock = Mockery::mock(GoogleTokenVerifier::class);
        $mock->shouldReceive('verify')
            ->once()
            ->with('bad-token')
            ->andThrow(new ApiException(401, AuthMessages::GOOGLE_LOGIN_INVALID_TOKEN));
        $this->app->instance(GoogleTokenVerifier::class, $mock);

        $response = $this->postJson('/api/v1/auth/google', [
            'idToken' => 'bad-token',
        ]);

        $response->assertStatus(401)
            ->assertJsonPath('message', AuthMessages::GOOGLE_LOGIN_INVALID_TOKEN);
    }

    public function test_google_login_rejects_inactive_user(): void
    {
        User::create([
            'username'  => 'locked_user',
            'email'     => 'locked@gmail.com',
            'google_id' => 'google-sub-locked',
            'password'  => null,
            'fullname'  => 'Locked User',
            'status'    => UserStatuses::INACTIVE,
        ]);

        $mock = Mockery::mock(GoogleTokenVerifier::class);
        $mock->shouldReceive('verify')
            ->once()
            ->with('locked-token')
            ->andReturn([
                'google_id' => 'google-sub-locked',
                'email'     => 'locked@gmail.com',
                'fullname'  => 'Locked User',
            ]);
        $this->app->instance(GoogleTokenVerifier::class, $mock);

        $response = $this->postJson('/api/v1/auth/google', [
            'idToken' => 'locked-token',
        ]);

        $response->assertStatus(403)
            ->assertJsonPath('message', AuthMessages::ACCOUNT_INACTIVE_OR_LOCKED);
    }
}
