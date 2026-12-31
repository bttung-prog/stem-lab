<?php

namespace App\Modules\Auth;

use App\Constants\AuthMessages;
use App\Constants\UserMessages;
use App\Constants\UserStatuses;
use App\Modules\User\User;
use App\Modules\User\UserService;
use App\Utils\ApiException;
use App\Utils\GenerateCode;
use App\Utils\GoogleTokenVerifier;
use App\Utils\JwtHelper;
use App\Utils\PasswordHelper;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

class AuthService
{
    private const OTP_TTL_MINUTES = 5;

    private const OTP_MAX_ATTEMPTS = 5;

    private const OTP_RESEND_COOLDOWN_SECONDS = 60;

    public function __construct(
        private AuthRepository $authRepository,
        private UserService $userService,
        private GoogleTokenVerifier $googleTokenVerifier,
    ) {}

    public function register(
        string $username,
        string $email,
        string $password,
        string $fullname,
    ): User {
        $passwordHash = PasswordHelper::hashPassword($password);

        return $this->userService->createWithHashedPassword(
            username: $username,
            email: $email,
            passwordHash: $passwordHash,
            fullname: $fullname,
        );
    }

    public function login(string $username, string $password): array
    {
        $user = str_contains($username, '@')
            ? $this->userService->findByEmail($username)
            : $this->userService->findByUsername($username);

        if (! $user) {
            throw new ApiException(401, AuthMessages::INVALID_CREDENTIALS);
        }

        if (empty($user->password) && ! empty($user->google_id)) {
            throw new ApiException(401, AuthMessages::GOOGLE_ACCOUNT_PASSWORD_LOGIN_NOT_ALLOWED);
        }

        if (empty($user->password) || ! PasswordHelper::comparePassword($password, $user->password)) {
            throw new ApiException(401, AuthMessages::INVALID_CREDENTIALS);
        }

        return $this->issueTokensForUser($user);
    }

    public function loginWithGoogle(string $idToken): array
    {
        $googleProfile = $this->googleTokenVerifier->verify($idToken);

        $user = $this->userService->findByGoogleId($googleProfile['google_id']);

        if (! $user) {
            $existingEmailUser = $this->userService->findByEmail($googleProfile['email']);

            if ($existingEmailUser) {
                $user = $this->userService->linkGoogleId($existingEmailUser->id, $googleProfile['google_id']);
            } else {
                $user = $this->userService->createFromGoogle(
                    googleId: $googleProfile['google_id'],
                    email: $googleProfile['email'],
                    fullname: $googleProfile['fullname'],
                );
            }
        }

        return $this->issueTokensForUser($user);
    }

    private function issueTokensForUser(User $user): array
    {
        if ($user->status !== UserStatuses::ACTIVE) {
            throw new ApiException(403, AuthMessages::ACCOUNT_INACTIVE_OR_LOCKED);
        }

        $claims = [
            'sub' => $user->id,
            'role' => $user->role,
        ];

        $accessToken = JwtHelper::generateAccessToken($claims);
        $refreshToken = JwtHelper::generateRefreshToken($claims);

        $this->authRepository->createRefreshToken($user->id, $refreshToken);
        $updatedUser = $this->userService->updateLastLoginAt($user->id);

        return [
            'user' => $updatedUser,
            'accessToken' => $accessToken,
            'refreshToken' => $refreshToken,
        ];
    }

    public function refreshToken(?string $refreshToken): array
    {
        if (empty($refreshToken)) {
            throw new ApiException(401, AuthMessages::INVALID_OR_EXPIRED_REFRESH_TOKEN);
        }

        $claims = JwtHelper::verifyRefreshToken($refreshToken);

        $storedToken = $this->authRepository->findRefreshToken($refreshToken);
        if (! $storedToken || Carbon::parse($storedToken->expires_at)->isPast()) {
            if ($storedToken) {
                $this->authRepository->deleteRefreshToken($refreshToken);
            }
            throw new ApiException(401, AuthMessages::INVALID_OR_EXPIRED_REFRESH_TOKEN);
        }

        $user = $this->userService->getById((int) $claims->sub);
        if ($user->status !== UserStatuses::ACTIVE) {
            $this->authRepository->deleteRefreshTokenByUserId($user->id);
            throw new ApiException(403, AuthMessages::ACCOUNT_INACTIVE_OR_LOCKED);
        }

        $newClaims = [
            'sub' => $user->id,
            'role' => $user->role,
        ];

        $newAccessToken = JwtHelper::generateAccessToken($newClaims);
        $newRefreshToken = JwtHelper::generateRefreshToken($newClaims);

        $this->authRepository->createRefreshToken($user->id, $newRefreshToken);

        return [
            'accessToken' => $newAccessToken,
            'refreshToken' => $newRefreshToken,
        ];
    }

    public function logout(?string $refreshToken): void
    {
        if (! empty($refreshToken)) {
            $this->authRepository->deleteRefreshToken($refreshToken);
        }
    }

    public function changePassword(int $userId, string $oldPassword, string $newPassword): void
    {
        $currentPasswordHash = $this->userService->getPasswordHash($userId);

        if (empty($currentPasswordHash) || ! PasswordHelper::comparePassword($oldPassword, $currentPasswordHash)) {
            throw new ApiException(400, UserMessages::OLD_PASSWORD_INCORRECT);
        }

        DB::transaction(function () use ($userId, $newPassword) {
            $newPasswordHash = PasswordHelper::hashPassword($newPassword);
            $this->userService->updatePasswordHash($userId, $newPasswordHash);
            $this->authRepository->deleteRefreshTokenByUserId($userId);
        });
    }

    public function requestForgotPasswordOtp(string $username, string $email): void
    {
        $cleanEmail = strtolower(trim($email));
        $user = $this->userService->findByUsername($username);

        if (! $user || strtolower($user->email) !== $cleanEmail) {
            throw new ApiException(404, AuthMessages::USER_NOT_FOUND);
        }

        $existingOtp = $this->authRepository->findForgotPasswordOtpByUserId($user->id);
        if ($existingOtp && $existingOtp->updated_at) {
            $elapsed = (int) Carbon::parse($existingOtp->updated_at)->diffInSeconds(now());
            if ($elapsed < self::OTP_RESEND_COOLDOWN_SECONDS) {
                $remaining = self::OTP_RESEND_COOLDOWN_SECONDS - $elapsed;
                throw new ApiException(429, AuthMessages::otpResendTooSoon($remaining));
            }
        }

        $otp = GenerateCode::generateOtp();
        $otpHash = hash('sha256', $otp);

        $this->authRepository->upsertForgotPasswordOtp(
            $user->id,
            $cleanEmail,
            $otpHash,
            now()->addMinutes(self::OTP_TTL_MINUTES),
        );

        Mail::raw(
            "Mã OTP đặt lại mật khẩu của bạn là: {$otp}\nMã có hiệu lực trong ".self::OTP_TTL_MINUTES.' phút. Không chia sẻ mã này cho bất kỳ ai.',
            function ($message) use ($cleanEmail) {
                $message->to($cleanEmail)
                    ->subject('Mã OTP đặt lại mật khẩu - STEM Lab');
            }
        );
    }

    public function verifyForgotPasswordOtp(string $username, string $otp): void
    {
        $user = $this->userService->findByUsername($username);
        if (! $user) {
            throw new ApiException(404, AuthMessages::USER_NOT_FOUND);
        }

        $record = $this->authRepository->findForgotPasswordOtpByUserId($user->id);
        if (! $record) {
            throw new ApiException(400, AuthMessages::INVALID_OR_EXPIRED_OTP);
        }

        if (Carbon::parse($record->expires_at)->isPast() || $record->attempts >= self::OTP_MAX_ATTEMPTS) {
            $this->authRepository->deleteForgotPasswordOtpByUserId($user->id);
            throw new ApiException(400, AuthMessages::INVALID_OR_EXPIRED_OTP);
        }

        $otpHash = hash('sha256', trim($otp));
        if (! hash_equals($record->otp, $otpHash)) {
            $this->authRepository->incrementForgotPasswordOtpAttempts($user->id);

            if ($record->attempts + 1 >= self::OTP_MAX_ATTEMPTS) {
                $this->authRepository->deleteForgotPasswordOtpByUserId($user->id);
            }

            throw new ApiException(400, AuthMessages::INVALID_OR_EXPIRED_OTP);
        }

        $this->authRepository->markForgotPasswordOtpVerified($user->id);
    }

    public function resetPassword(string $username, string $newPassword): void
    {
        $user = $this->userService->findByUsername($username);
        if (! $user) {
            throw new ApiException(404, AuthMessages::USER_NOT_FOUND);
        }

        $record = $this->authRepository->findForgotPasswordOtpByUserId($user->id);
        if (! $record || $record->verified_at === null) {
            throw new ApiException(400, AuthMessages::INVALID_OR_EXPIRED_OTP);
        }

        if (Carbon::parse($record->expires_at)->isPast()) {
            $this->authRepository->deleteForgotPasswordOtpByUserId($user->id);
            throw new ApiException(400, AuthMessages::INVALID_OR_EXPIRED_OTP);
        }

        DB::transaction(function () use ($user, $newPassword) {
            $passwordHash = PasswordHelper::hashPassword($newPassword);
            $this->userService->updatePasswordHash($user->id, $passwordHash);
            $this->authRepository->deleteForgotPasswordOtpByUserId($user->id);
            $this->authRepository->deleteRefreshTokenByUserId($user->id);
        });
    }
}
