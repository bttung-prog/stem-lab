<?php

use App\Middlewares\Authentication;
use App\Middlewares\ValidateRequest;
use App\Modules\Auth\AuthController;
use App\Modules\Auth\AuthValidator;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::middleware('throttle:10,1')->group(function () {
        Route::post('/register', [AuthController::class, 'register'])
            ->middleware(ValidateRequest::class . ':' . AuthValidator::class . ',register');

        Route::post('/login', [AuthController::class, 'login'])
            ->middleware(ValidateRequest::class . ':' . AuthValidator::class . ',login');

        Route::post('/google', [AuthController::class, 'googleLogin'])
            ->middleware(ValidateRequest::class . ':' . AuthValidator::class . ',googleLogin');

        Route::prefix('/forgot-password')->group(function () {
            Route::post('/otp', [AuthController::class, 'requestForgotPasswordOtp'])
                ->middleware(ValidateRequest::class . ':' . AuthValidator::class . ',requestForgotPasswordOtp');

            Route::post('/verify-otp', [AuthController::class, 'verifyForgotPasswordOtp'])
                ->middleware(ValidateRequest::class . ':' . AuthValidator::class . ',verifyForgotPasswordOtp');

            Route::post('/reset', [AuthController::class, 'resetPassword'])
                ->middleware(ValidateRequest::class . ':' . AuthValidator::class . ',resetPassword');
        });
    });

    Route::post('/refresh-token', [AuthController::class, 'refreshToken']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::put('/change-password', [AuthController::class, 'changePassword'])
        ->middleware([
            Authentication::class,
            ValidateRequest::class . ':' . AuthValidator::class . ',changePassword',
        ]);
});
