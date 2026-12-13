<?php

namespace App\Utils;

use Illuminate\Support\Facades\Hash;

final class PasswordHelper
{
    public static function hashPassword(string $password): string
    {
        return Hash::make($password);
    }

    public static function comparePassword(string $password, string $hashedPassword): bool
    {
        return Hash::check($password, $hashedPassword);
    }
}
