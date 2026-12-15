<?php

namespace App\Modules\Auth;

use App\Constants\AuthMessages;
use App\Utils\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Cookie;

final class AuthController
{
    private const REFRESH_TOKEN_COOKIE = 'refreshToken';

    public function __construct(
        private readonly AuthService $authService,
    ) {}

    public function register(Request $request): JsonResponse
    {
        $user = $this->authService->register(
            username: $request->input('username'),
            email: $request->input('email'),
            password: $request->input('password'),
            fullname: $request->input('fullname'),
        );

        return ApiResponse::created($user, AuthMessages::REGISTER_SUCCESS);
    }

    public function login(Request $request): JsonResponse
    {
        $result = $this->authService->login(
            username: $request->input('username'),
            password: $request->input('password'),
        );

        return ApiResponse::success(
            data: [
                'user' => $result['user'],
                'accessToken' => $result['accessToken'],
            ],
            message: AuthMessages::LOGIN_SUCCESS,
        )->withCookie($this->makeRefreshTokenCookie($result['refreshToken']));
    }

    public function googleLogin(Request $request): JsonResponse
    {
        $result = $this->authService->loginWithGoogle(
            idToken: $request->input('idToken'),
        );

        return ApiResponse::success(
            data: [
                'user' => $result['user'],
                'accessToken' => $result['accessToken'],
            ],
            message: AuthMessages::LOGIN_SUCCESS,
        )->withCookie($this->makeRefreshTokenCookie($result['refreshToken']));
    }

    public function refreshToken(Request $request): JsonResponse
    {
        $refreshToken = $request->cookie(self::REFRESH_TOKEN_COOKIE);
        $result = $this->authService->refreshToken($refreshToken);

        return ApiResponse::success(
            data: [
                'accessToken' => $result['accessToken'],
            ],
            message: AuthMessages::REFRESH_TOKEN_SUCCESS,
        )->withCookie($this->makeRefreshTokenCookie($result['refreshToken']));
    }

    public function logout(Request $request): JsonResponse
    {
        $refreshToken = $request->cookie(self::REFRESH_TOKEN_COOKIE);
        $this->authService->logout($refreshToken);

        return ApiResponse::success(
            data: null,
            message: AuthMessages::LOGOUT_SUCCESS,
        )->withCookie($this->forgetRefreshTokenCookie());
    }

    public function changePassword(Request $request): JsonResponse
    {
        $userId = (int) $request->user()->sub;

        $this->authService->changePassword(
            userId: $userId,
            oldPassword: $request->input('oldPassword'),
            newPassword: $request->input('newPassword'),
        );

        return ApiResponse::success(
            data: null,
            message: AuthMessages::CHANGE_PASSWORD_SUCCESS,
        )->withCookie($this->forgetRefreshTokenCookie());
    }

    public function requestForgotPasswordOtp(Request $request): JsonResponse
    {
        $this->authService->requestForgotPasswordOtp(
            username: $request->input('username'),
            email: $request->input('email'),
        );

        return ApiResponse::success(
            data: null,
            message: AuthMessages::PASSWORD_RESET_OTP_SENT,
        );
    }

    public function verifyForgotPasswordOtp(Request $request): JsonResponse
    {
        $this->authService->verifyForgotPasswordOtp(
            username: $request->input('username'),
            otp: $request->input('otp'),
        );

        return ApiResponse::success(
            data: null,
            message: AuthMessages::PASSWORD_RESET_OTP_VERIFIED,
        );
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $this->authService->resetPassword(
            username: $request->input('username'),
            newPassword: $request->input('newPassword'),
        );

        return ApiResponse::success(
            data: null,
            message: AuthMessages::PASSWORD_RESET_SUCCESS,
        )->withCookie($this->forgetRefreshTokenCookie());
    }

    private function makeRefreshTokenCookie(string $refreshToken): Cookie
    {
        $minutes = (int) ceil(((int) config('jwt.refresh_ttl')) / 60);

        return cookie(
            name: self::REFRESH_TOKEN_COOKIE,
            value: $refreshToken,
            minutes: $minutes,
            path: '/',
            domain: null,
            secure: app()->isProduction(),
            httpOnly: true,
            raw: false,
            sameSite: app()->isProduction() ? 'none' : 'lax',
        );
    }

    private function forgetRefreshTokenCookie(): Cookie
    {
        return cookie(
            name: self::REFRESH_TOKEN_COOKIE,
            value: '',
            minutes: -2628000,
            path: '/',
            domain: null,
            secure: app()->isProduction(),
            httpOnly: true,
            raw: false,
            sameSite: app()->isProduction() ? 'none' : 'lax',
        );
    }
}
