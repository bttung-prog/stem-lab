<?php

use App\Constants\Roles;
use App\Middlewares\Authorization;
use App\Middlewares\ValidateRequest;
use App\Modules\User\UserController;
use App\Modules\User\UserValidator;
use Illuminate\Support\Facades\Route;

Route::prefix('users')->group(function () {
    Route::get('/me', [UserController::class, 'getMe']);

    Route::patch('/me', [UserController::class, 'updateMe'])
        ->middleware(ValidateRequest::class.':'.UserValidator::class.',updateMe');

    Route::middleware(Authorization::class.':'.Roles::ADMIN)->group(function () {
        Route::get('/', [UserController::class, 'getAll'])
            ->middleware(ValidateRequest::class.':'.UserValidator::class.',getAll,query');

        Route::post('/', [UserController::class, 'createAdmin'])
            ->middleware(ValidateRequest::class.':'.UserValidator::class.',createAdmin');

        Route::get('/{id}', [UserController::class, 'getById'])
            ->whereNumber('id');

        Route::patch('/{id}/status', [UserController::class, 'updateStatus'])
            ->whereNumber('id')
            ->middleware(ValidateRequest::class.':'.UserValidator::class.',updateStatus');
    });
});
