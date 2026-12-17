<?php

namespace App\Modules\User;

use App\Constants\Roles;
use App\Constants\UserStatuses;

class UserRepository
{
    public function create(array $data): User
    {
        return User::create([
            'username'  => $data['username'],
            'email'     => $data['email'],
            'google_id' => $data['google_id'] ?? null,
            'password'  => $data['password'] ?? null,
            'fullname'  => $data['fullname'],
            'role'      => $data['role'] ?? Roles::STUDENT,
            'status'    => $data['status'] ?? UserStatuses::ACTIVE,
        ]);
    }

    public function findById(int $userId): ?User
    {
        return User::find($userId);
    }

    public function findByUsername(string $username): ?User
    {
        return User::where('username', $username)->first();
    }

    public function findByEmail(string $email): ?User
    {
        return User::where('email', $email)->first();
    }

    public function findByGoogleId(string $googleId): ?User
    {
        return User::where('google_id', $googleId)->first();
    }

    public function findPassword(int $userId): ?string
    {
        return User::where('id', $userId)->value('password');
    }

    public function updateById(int $userId, array $updateData): User
    {
        $user = User::findOrFail($userId);
        $user->update($updateData);

        return $user;
    }
}
