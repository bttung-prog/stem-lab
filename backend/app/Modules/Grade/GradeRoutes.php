<?php

use App\Constants\Roles;
use App\Middlewares\Authentication;
use App\Middlewares\Authorization;
use App\Middlewares\OptionalAuthentication;
use App\Middlewares\ValidateRequest;
use App\Modules\Grade\GradeController;
use App\Modules\Grade\GradeValidator;
use Illuminate\Support\Facades\Route;

Route::prefix('grades')->group(function () {
    Route::middleware(OptionalAuthentication::class)->group(function () {
        Route::get('/', [GradeController::class, 'getAll']);
        Route::get('/{id}', [GradeController::class, 'getById'])->whereNumber('id');
    });

    Route::middleware([
        Authentication::class,
        Authorization::class.':'.Roles::ADMIN,
    ])->group(function () {
        Route::post('/', [GradeController::class, 'create'])
            ->middleware(ValidateRequest::class.':'.GradeValidator::class.',create');

        Route::patch('/{id}', [GradeController::class, 'update'])
            ->whereNumber('id')
            ->middleware(ValidateRequest::class.':'.GradeValidator::class.',update');

        Route::delete('/{id}', [GradeController::class, 'delete'])
            ->whereNumber('id');
    });
});
