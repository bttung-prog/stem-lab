<?php

use App\Middlewares\ValidateRequest;
use App\Modules\User\UserController;
use App\Modules\User\UserValidator;
use Illuminate\Support\Facades\Route;

Route::prefix('users')->group(function () {
    Route::get('/me', [UserController::class, 'getMe']);

    Route::patch('/me', [UserController::class, 'updateMe'])
        ->middleware(ValidateRequest::class . ':' . UserValidator::class . ',updateMe');
});
