<?php

namespace Tests\Feature\Auth;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Constants\Roles;
use App\Constants\UserMessages;
use App\Modules\User\User;
use App\Utils\PasswordHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegisterTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_creates_user_with_normalized_fields_and_hashed_password(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'username' => 'Alice_01',
            'email' => 'ALICE@Example.com',
            'fullname' => '  Alice Nguyen  ',
            'password' => 'secret123',
            'confirmPassword' => 'secret123',
        ]);

        $response->assertCreated()
            ->assertJson([
                'success' => true,
                'message' => AuthMessages::REGISTER_SUCCESS,
                'data' => [
                    'username' => 'alice_01',
                    'email' => 'alice@example.com',
                    'fullname' => 'Alice Nguyen',
                    'role' => Roles::STUDENT,
                ],
            ])
            ->assertJsonMissingPath('data.password');

        $user = User::where('username', 'alice_01')->first();
        $this->assertNotNull($user);
        $this->assertNotSame('secret123', $user->password);
        $this->assertTrue(PasswordHelper::comparePassword('secret123', $user->password));
    }

    public function test_register_rejects_duplicate_username_case_insensitively(): void
    {
        User::create([
            'username' => 'alice_01',
            'email' => 'alice@example.com',
            'password' => PasswordHelper::hashPassword('secret123'),
            'fullname' => 'Alice Nguyen',
            'role' => Roles::STUDENT,
        ]);

        $response = $this->postJson('/api/v1/auth/register', [
            'username' => 'ALICE_01',
            'email' => 'other@example.com',
            'fullname' => 'Other Alice',
            'password' => 'secret123',
            'confirmPassword' => 'secret123',
        ]);

        $response->assertStatus(409)
            ->assertJson([
                'success' => false,
                'message' => UserMessages::USERNAME_EXISTS,
            ]);
    }

    public function test_register_rejects_duplicate_email_case_insensitively(): void
    {
        User::create([
            'username' => 'alice_01',
            'email' => 'alice@example.com',
            'password' => PasswordHelper::hashPassword('secret123'),
            'fullname' => 'Alice Nguyen',
            'role' => Roles::STUDENT,
        ]);

        $response = $this->postJson('/api/v1/auth/register', [
            'username' => 'bob_02',
            'email' => 'ALICE@EXAMPLE.COM',
            'fullname' => 'Bob Tran',
            'password' => 'secret123',
            'confirmPassword' => 'secret123',
        ]);

        $response->assertStatus(409)
            ->assertJson([
                'success' => false,
                'message' => UserMessages::EMAIL_EXISTS,
            ]);
    }

    public function test_register_validates_required_and_malformed_fields(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'username' => 'ab!',
            'email' => 'not-an-email',
            'fullname' => 'Al',
            'password' => '123',
            'confirmPassword' => '456',
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => CommonMessages::VALIDATION_ERROR,
            ])
            ->assertJsonStructure([
                'errors' => [
                    'username',
                    'email',
                    'fullname',
                    'password',
                    'confirmPassword',
                ],
            ]);
    }

    public function test_register_is_rate_limited_after_ten_requests_per_minute(): void
    {
        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/auth/register', [])->assertStatus(422);
        }

        $this->postJson('/api/v1/auth/register', [])->assertStatus(429);
    }
}
