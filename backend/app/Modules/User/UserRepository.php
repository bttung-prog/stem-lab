<?php

namespace App\Modules\User;

use App\Constants\Roles;
use App\Constants\UserStatuses;
use Illuminate\Database\Eloquent\Collection;

class UserRepository
{
    public function create(array $data): User
    {
        return User::create([
            'username' => $data['username'],
            'email' => $data['email'],
            'google_id' => $data['google_id'] ?? null,
            'password' => $data['password'] ?? null,
            'fullname' => $data['fullname'],
            'role' => $data['role'] ?? Roles::STUDENT,
            'status' => $data['status'] ?? UserStatuses::ACTIVE,
        ]);
    }

    /**
     * @return array{items: Collection, total: int}
     */
    public function findAll(
        ?string $search = null,
        ?string $role = null,
        ?string $status = null,
        int $page = 1,
        int $perPage = 20,
    ): array {
        $baseQuery = User::query();

        if ($search !== null) {
            $pattern = '%'.$search.'%';
            // Pass a Closure to create a nested WHERE condition.
            // $query: Child Query Builder automatically passed by Laravel.
            $baseQuery->where(static function ($query) use ($pattern): void {
                $query->where('username', 'like', $pattern)
                    ->orWhere('email', 'like', $pattern)
                    ->orWhere('fullname', 'like', $pattern);
            });
        }

        if ($role !== null) {
            $baseQuery->where('role', $role);
        }

        if ($status !== null) {
            $baseQuery->where('status', $status);
        }

        $total = (clone $baseQuery)->count();

        $items = $total === 0
            ? new Collection
            : (clone $baseQuery)
                ->withCount([
                    'lessonProgress as completed_lessons_count' => static fn ($query) => $query->whereNotNull('completed_at'),
                    'quizAttempts as quiz_attempts_count',
                ])
                ->orderByDesc('created_at')
                ->orderByDesc('id')
                ->forPage($page, $perPage)
                ->get();

        return [
            'items' => $items,
            'total' => $total,
        ];
    }

    /**
     * @return array{
     *     completed_lessons_count: int,
     *     in_progress_lessons_count: int,
     *     quiz_attempts_count: int,
     *     average_quiz_score: ?float
     * }
     */
    public function findLearningSummary(User $user): array
    {
        $progressStats = $user->lessonProgress()
            ->selectRaw('SUM(CASE WHEN completed_at IS NOT NULL THEN 1 ELSE 0 END) as completed_count')
            ->selectRaw('SUM(CASE WHEN completed_at IS NULL THEN 1 ELSE 0 END) as in_progress_count')
            ->first();

        $quizStats = $user->quizAttempts()
            ->selectRaw('COUNT(*) as attempts_count, AVG(score) as avg_score')
            ->first();

        return [
            'completed_lessons_count' => (int) ($progressStats->completed_count ?? 0),
            'in_progress_lessons_count' => (int) ($progressStats->in_progress_count ?? 0),
            'quiz_attempts_count' => (int) ($quizStats->attempts_count ?? 0),
            'average_quiz_score' => $quizStats?->avg_score !== null
                ? (float) $quizStats->avg_score
                : null,
        ];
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

    public function update(User $user, array $updateData): User
    {
        $user->update($updateData);

        return $user;
    }

    public function revokeRefreshTokens(User $user): void
    {
        $user->refreshTokens()->delete();
    }
}
