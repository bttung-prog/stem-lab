<?php

namespace App\Modules\Auth;

use DateTimeInterface;

class AuthRepository
{
    // ===== Refresh Token =====
    public function createRefreshToken(int $userId, string $refreshToken): RefreshToken
    {
        return RefreshToken::updateOrCreate(
            ['user_id' => $userId],
            [
                'token' => $refreshToken,
                'expires_at' => now()->addSeconds((int) config('jwt.refresh_ttl')),
            ]
        );
    }

    public function findRefreshToken(string $refreshToken): ?RefreshToken
    {
        return RefreshToken::where('token', $refreshToken)->first();
    }

    public function deleteRefreshToken(string $refreshToken): int
    {
        return RefreshToken::where('token', $refreshToken)->delete();
    }

    public function deleteRefreshTokenByUserId(int $userId): int
    {
        return RefreshToken::where('user_id', $userId)->delete();
    }
    
    // ===== Forgot Password OTP =====
    public function upsertForgotPasswordOtp(
        int $userId,
        string $email,
        string $otpHash,
        DateTimeInterface $expiresAt,
    ): ForgotPasswordOtp {
        return ForgotPasswordOtp::updateOrCreate(
            ['user_id' => $userId],
            [
                'email'       => $email,
                'otp'         => $otpHash,
                'expires_at'  => $expiresAt,
                'attempts'    => 0,
                'verified_at' => null,
            ]
        );
    }

    public function findForgotPasswordOtpByUserId(int $userId): ?ForgotPasswordOtp
    {
        return ForgotPasswordOtp::where('user_id', $userId)->first();
    }

    public function incrementForgotPasswordOtpAttempts(int $userId): int
    {
        return ForgotPasswordOtp::where('user_id', $userId)->increment('attempts');
    }

    public function markForgotPasswordOtpVerified(int $userId): int
    {
        return ForgotPasswordOtp::where('user_id', $userId)->update([
            'verified_at' => now(),
        ]);
    }

    public function deleteForgotPasswordOtpByUserId(int $userId): int
    {
        return ForgotPasswordOtp::where('user_id', $userId)->delete();
    }
}
