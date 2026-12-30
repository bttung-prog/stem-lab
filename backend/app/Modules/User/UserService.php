<?php

namespace App\Modules\User;

use App\Constants\CommonMessages;
use App\Constants\Roles;
use App\Constants\UserMessages;
use App\Constants\UserStatuses;
use App\Utils\ApiException;
use App\Utils\PasswordHelper;
use Illuminate\Support\Facades\DB;

class UserService
{
    public const DEFAULT_PER_PAGE = 20;

    public function __construct(
        private UserRepository $userRepository
    ) {}

    /**
     * @return array{data: array<int, array<string, mixed>>, meta: array<string, mixed>}
     */
    public function getAll(
        ?string $search = null,
        ?string $role = null,
        ?string $status = null,
        int $page = 1,
        int $perPage = self::DEFAULT_PER_PAGE,
    ): array {
        $cleanSearch = $search !== null ? trim($search) : null;
        if ($cleanSearch === '') {
            $cleanSearch = null;
        }

        $result = $this->userRepository->findAll(
            search: $cleanSearch,
            role: $role,
            status: $status,
            page: $page,
            perPage: $perPage,
        );

        $formattedItems = [];

        foreach ($result['items'] as $user) {
            $payload = $user->toArray();
            $payload['completed_lessons_count'] = (int) ($user->completed_lessons_count ?? 0);
            $payload['quiz_attempts_count'] = (int) ($user->quiz_attempts_count ?? 0);
            $formattedItems[] = $payload;
        }

        $total = $result['total'];
        $lastPage = max(1, (int) ceil($total / $perPage));

        return [
            'data' => $formattedItems,
            'meta' => [
                'pagination' => [
                    'current_page' => $page,
                    'per_page' => $perPage,
                    'total' => $total,
                    'last_page' => $lastPage,
                ],
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getDetailById(int $userId): array
    {
        $user = $this->getById($userId);
        $rawSummary = $this->userRepository->findLearningSummary($user);

        return array_merge($user->toArray(), [
            'learning_summary' => [
                'completed_lessons_count' => $rawSummary['completed_lessons_count'],
                'in_progress_lessons_count' => $rawSummary['in_progress_lessons_count'],
                'quiz_attempts_count' => $rawSummary['quiz_attempts_count'],
                'average_quiz_score' => $rawSummary['average_quiz_score'] !== null
                    ? round($rawSummary['average_quiz_score'], 2)
                    : null,
            ],
        ]);
    }

    public function createAdmin(
        string $username,
        string $email,
        string $password,
        string $fullname,
    ): User {
        $passwordHash = PasswordHelper::hashPassword($password);

        return $this->createWithHashedPassword(
            username: $username,
            email: $email,
            passwordHash: $passwordHash,
            fullname: $fullname,
            role: Roles::ADMIN,
        );
    }

    public function updateStatus(int $userId, string $status): User
    {
        $user = $this->getById($userId);

        if ($user->role === Roles::ADMIN) {
            throw new ApiException(403, UserMessages::CANNOT_CHANGE_ADMIN_STATUS);
        }

        return DB::transaction(function () use ($user, $status): User {
            if ($user->status !== $status) {
                $user = $this->userRepository->update($user, [
                    'status' => $status,
                ]);
            }

            if ($status === UserStatuses::INACTIVE) {
                $this->userRepository->revokeRefreshTokens($user);
            }

            return $user;
        });
    }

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
                'email' => $cleanEmail,
                'password' => $passwordHash,
                'fullname' => $cleanFullname,
                'role' => $cleanRole,
                'status' => UserStatuses::ACTIVE,
            ]);
        });
    }

    public function getById(int $userId): User
    {
        $user = $this->userRepository->findById($userId);

        if (! $user) {
            throw new ApiException(404, UserMessages::NOT_FOUND);
        }

        return $user;
    }

    public function findByUsername(string $username): ?User
    {
        return $this->userRepository->findByUsername(strtolower(trim($username)));
    }

    public function findByEmail(string $email): ?User
    {
        return $this->userRepository->findByEmail(strtolower(trim($email)));
    }

    public function findByGoogleId(string $googleId): ?User
    {
        return $this->userRepository->findByGoogleId(trim($googleId));
    }

    public function linkGoogleId(int $userId, string $googleId): User
    {
        $user = $this->getById($userId);

        return $this->userRepository->update($user, [
            'google_id' => trim($googleId),
        ]);
    }

    public function createFromGoogle(
        string $googleId,
        string $email,
        string $fullname,
        string $role = Roles::STUDENT,
    ): User {
        $cleanEmail = strtolower(trim($email));
        $cleanFullname = trim($fullname);
        $username = $this->generateUniqueUsernameFromEmail($cleanEmail);

        return DB::transaction(function () use ($username, $cleanEmail, $googleId, $cleanFullname, $role) {
            return $this->userRepository->create([
                'username' => $username,
                'email' => $cleanEmail,
                'google_id' => trim($googleId),
                'password' => null,
                'fullname' => $cleanFullname,
                'role' => trim($role),
                'status' => UserStatuses::ACTIVE,
            ]);
        });
    }

    private function generateUniqueUsernameFromEmail(string $email): string
    {
        $localPart = explode('@', $email)[0] ?? 'user';
        $base = preg_replace('/[^a-z0-9_]/', '_', strtolower($localPart)) ?? '';
        $base = trim(preg_replace('/_+/', '_', $base) ?? '', '_');

        if (strlen($base) < 3) {
            $base = 'user_'.($base !== '' ? $base : random_int(100, 999));
        }

        $base = substr($base, 0, 40);
        $candidate = $base;
        $attempt = 0;

        while ($this->userRepository->findByUsername($candidate) !== null) {
            $attempt++;
            $suffix = $attempt <= 5 ? (string) random_int(100, 9999) : (string) random_int(10000, 999999);
            $candidate = substr($base, 0, 50 - strlen($suffix) - 1).'_'.$suffix;
        }

        return $candidate;
    }

    public function getPasswordHash(int $userId): ?string
    {
        $this->getById($userId);

        return $this->userRepository->findPassword($userId);
    }

    public function updateFullname(int $userId, string $fullname): User
    {
        $user = $this->getById($userId);

        return $this->userRepository->update($user, [
            'fullname' => trim($fullname),
        ]);
    }

    public function updatePasswordHash(int $userId, string $passwordHash): User
    {
        $user = $this->getById($userId);

        return $this->userRepository->update($user, [
            'password' => $passwordHash,
        ]);
    }

    public function updateLastLoginAt(int $userId): User
    {
        $user = $this->getById($userId);

        return $this->userRepository->update($user, [
            'lastlogin' => now(),
        ]);
    }
}
