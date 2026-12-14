<?php

namespace App\Utils;

final class GenerateCode
{
    public static function generateOtp(int $length = 8): string
    {
        $otp = '';

        for ($i = 0; $i < $length; $i++) {
            $otp .= (string) random_int(0, 9);
        }

        return $otp;
    }
}
