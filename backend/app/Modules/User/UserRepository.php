<?php

namespace App\Modules\User;

use App\Constants\Roles;

class UserRepository
{
    public function create(array $data): User
    {
        return User::create([
            'username' => $data['username'],
            'email'    => $data['email'],
            'password' => $data['password'],
            'fullname' => $data['fullname'],
            'role'     => $data['role'] ?? Roles::STUDENT,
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
