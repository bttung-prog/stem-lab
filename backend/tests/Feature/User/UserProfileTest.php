<?php

namespace Tests\Feature\User;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\Roles;
use App\Constants\UserMessages;
use App\Constants\UserStatuses;
use App\Modules\User\User;
use App\Utils\JwtHelper;
use App\Utils\PasswordHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserProfileTest extends TestCase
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

    public function test_get_me_requires_authentication(): void
    {
        $this->getJson('/api/v1/users/me')
            ->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::UNAUTHORIZED,
            ]);
    }

    public function test_get_me_rejects_invalid_access_token(): void
    {
        $this->withHeader('Authorization', 'Bearer invalid-token')
            ->getJson('/api/v1/users/me')
            ->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::INVALID_ACCESS_TOKEN,
            ]);
    }

    public function test_get_me_returns_authenticated_user_profile_without_password(): void
    {
        $user = $this->createUser();
        $accessToken = JwtHelper::generateAccessToken(['sub' => $user->id, 'role' => $user->role]);

        $this->withHeader('Authorization', "Bearer {$accessToken}")
            ->getJson('/api/v1/users/me')
            ->assertOk()
            ->assertJson([
                'success' => true,
                'message' => UserMessages::GET_PROFILE_SUCCESS,
                'data' => [
                    'id' => $user->id,
                    'username' => 'alice_01',
                    'email' => 'alice@example.com',
                    'fullname' => 'Alice Nguyen',
                    'role' => Roles::STUDENT,
                    'status' => UserStatuses::ACTIVE,
                ],
            ])
            ->assertJsonMissingPath('data.password');
    }

    public function test_get_me_returns_404_when_user_no_longer_exists(): void
    {
        $accessToken = JwtHelper::generateAccessToken(['sub' => 99999, 'role' => Roles::STUDENT]);

        $this->withHeader('Authorization', "Bearer {$accessToken}")
            ->getJson('/api/v1/users/me')
            ->assertStatus(404)
            ->assertJson([
                'success' => false,
                'message' => UserMessages::NOT_FOUND,
            ]);
    }

    public function test_update_me_requires_authentication(): void
    {
        $this->patchJson('/api/v1/users/me', [
            'fullname' => 'Updated Name',
        ])->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => AuthMessages::UNAUTHORIZED,
            ]);
    }

    public function test_update_me_trims_and_updates_fullname_only(): void
    {
        $user = $this->createUser();
        $accessToken = JwtHelper::generateAccessToken(['sub' => $user->id, 'role' => $user->role]);

        $this->withHeader('Authorization', "Bearer {$accessToken}")
            ->patchJson('/api/v1/users/me', [
                'fullname' => '  Alice Tran  ',
                'role' => Roles::ADMIN,
                'email' => 'hacked@example.com',
            ])->assertOk()
            ->assertJson([
                'success' => true,
                'message' => UserMessages::UPDATE_PROFILE_SUCCESS,
                'data' => [
                    'id' => $user->id,
                    'fullname' => 'Alice Tran',
                    'role' => Roles::STUDENT,
                    'email' => 'alice@example.com',
                ],
            ])
            ->assertJsonMissingPath('data.password');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'fullname' => 'Alice Tran',
            'role' => Roles::STUDENT,
            'email' => 'alice@example.com',
        ]);
    }

    public function test_update_me_validates_fullname_rules(): void
    {
        $user = $this->createUser();
        $accessToken = JwtHelper::generateAccessToken(['sub' => $user->id, 'role' => $user->role]);

        $this->withHeader('Authorization', "Bearer {$accessToken}")
            ->patchJson('/api/v1/users/me', [])
            ->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::VALIDATION_ERROR,
            ])
            ->assertJsonStructure(['errors' => ['fullname']]);

        $this->withHeader('Authorization', "Bearer {$accessToken}")
            ->patchJson('/api/v1/users/me', ['fullname' => 'Ab'])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['fullname']]);

        $this->withHeader('Authorization', "Bearer {$accessToken}")
            ->patchJson('/api/v1/users/me', ['fullname' => str_repeat('a', 101)])
            ->assertStatus(422)
            ->assertJsonStructure(['errors' => ['fullname']]);
    }

    public function test_update_me_returns_404_when_user_no_longer_exists(): void
    {
        $accessToken = JwtHelper::generateAccessToken(['sub' => 99999, 'role' => Roles::STUDENT]);

        $this->withHeader('Authorization', "Bearer {$accessToken}")
            ->patchJson('/api/v1/users/me', [
                'fullname' => 'Ghost User',
            ])->assertStatus(404)
            ->assertJson([
                'success' => false,
                'message' => UserMessages::NOT_FOUND,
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
