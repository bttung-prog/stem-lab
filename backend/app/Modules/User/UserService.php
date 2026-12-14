<?php

namespace App\Modules\User;

use App\Constants\CommonMessages;
use App\Constants\Roles;
use App\Constants\UserMessages;
use App\Utils\ApiException;
use Illuminate\Support\Facades\DB;

class UserService
{
    public function __construct(
        private UserRepository $userRepository
    ) {}

    public function createWithHashedPassword(
        string $username,
        string $email,
        string $passwordHash,
        string $fullname,
        string $role = Roles::STUDENT,
    ): User {
        if (empty($passwordHash)) {
            throw new ApiException(400, CommonMessages::ALL_FIELDS_REQUIRED);
        }

        $cleanUsername = strtolower(trim($username));
        $cleanEmail = strtolower(trim($email));
        $cleanFullname = trim($fullname);
        $cleanRole = trim($role);

        $existingUser = $this->userRepository->findByUsername($cleanUsername);
        if ($existingUser) {
            throw new ApiException(409, UserMessages::USERNAME_EXISTS);
        }

        $existingEmailUser = $this->userRepository->findByEmail($cleanEmail);
        if ($existingEmailUser) {
            throw new ApiException(409, UserMessages::EMAIL_EXISTS);
        }

        return DB::transaction(function () use ($cleanUsername, $cleanEmail, $passwordHash, $cleanFullname, $cleanRole) {
            return $this->userRepository->create([
                'username' => $cleanUsername,
                'email'    => $cleanEmail,
                'password' => $passwordHash,
                'fullname' => $cleanFullname,
                'role'     => $cleanRole,
            ]);
        });
    }

    public function getById(int $userId): User
    {
        $user = $this->userRepository->findById($userId);

        if (!$user) {
            throw new ApiException(404, UserMessages::NOT_FOUND);
        }

        return $user;
    }

    public function findByUsername(string $username): ?User
    {
        return $this->userRepository->findByUsername(strtolower(trim($username)));
    }

    public function getPasswordHash(int $userId): ?string
    {
        $this->getById($userId);

        return $this->userRepository->findPassword($userId);
    }

    public function updateFullname(int $userId, string $fullname): User
    {
        $this->getById($userId);

        return $this->userRepository->updateById($userId, [
            'fullname' => trim($fullname),
        ]);
    }

    public function updatePasswordHash(int $userId, string $passwordHash): User
    {
        $this->getById($userId);

        return $this->userRepository->updateById($userId, [
            'password' => $passwordHash,
        ]);
    }

    public function updateLastLoginAt(int $userId): User
    {
        $this->getById($userId);

        return $this->userRepository->updateById($userId, [
            'lastlogin' => now(),
        ]);
    }
}
