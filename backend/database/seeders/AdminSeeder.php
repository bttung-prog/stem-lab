<?php

namespace Database\Seeders;

use App\Constants\Roles;
use App\Constants\UserStatuses;
use App\Modules\User\User;
use App\Utils\PasswordHelper;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $username = strtolower(trim((string) config('admin.username', 'admin')));
        $email = strtolower(trim((string) config('admin.email', 'admin@stemlab.local')));
        $fullname = trim((string) config('admin.fullname', 'Quản trị viên STEM Lab'));
        $password = (string) config('admin.password', 'Admin@123');

        $existing = User::query()
            ->where('username', $username)
            ->orWhere('email', $email)
            ->first();

        if ($existing !== null) {
            return;
        }

        User::query()->create([
            'username' => $username,
            'email' => $email,
            'password' => PasswordHelper::hashPassword($password),
            'fullname' => $fullname,
            'role' => Roles::ADMIN,
            'status' => UserStatuses::ACTIVE,
        ]);
    }
}
