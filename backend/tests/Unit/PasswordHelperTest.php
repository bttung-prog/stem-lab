<?php

namespace Tests\Unit;

use App\Utils\PasswordHelper;
use Tests\TestCase;

class PasswordHelperTest extends TestCase
{
    public function test_it_hashes_and_compares_passwords(): void
    {
        $password = 'correct-horse-battery-staple';
        $hashedPassword = PasswordHelper::hashPassword($password);

        $this->assertNotSame($password, $hashedPassword);
        $this->assertTrue(PasswordHelper::comparePassword($password, $hashedPassword));
        $this->assertFalse(PasswordHelper::comparePassword('wrong-password', $hashedPassword));
    }
}
