<?php

use App\Constants\Roles;
use App\Middlewares\Authentication;
use App\Middlewares\Authorization;
use App\Middlewares\OptionalAuthentication;
use App\Middlewares\ValidateRequest;
use App\Modules\Topic\TopicController;
use App\Modules\Topic\TopicValidator;
use Illuminate\Support\Facades\Route;

Route::prefix('topics')->group(function () {
    Route::middleware(OptionalAuthentication::class)->group(function () {
        Route::get('/', [TopicController::class, 'getAll'])
            ->middleware(ValidateRequest::class.':'.TopicValidator::class.',getAll,query');

        Route::get('/{id}', [TopicController::class, 'getById'])
            ->whereNumber('id');
    });

    Route::middleware([
        Authentication::class,
        Authorization::class.':'.Roles::ADMIN,
    ])->group(function () {
        Route::post('/', [TopicController::class, 'create'])
            ->middleware(ValidateRequest::class.':'.TopicValidator::class.',create');

        Route::patch('/{id}', [TopicController::class, 'update'])
            ->whereNumber('id')
            ->middleware(ValidateRequest::class.':'.TopicValidator::class.',update');

        Route::delete('/{id}', [TopicController::class, 'delete'])
            ->whereNumber('id');
    });
});
