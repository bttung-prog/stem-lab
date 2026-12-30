<?php

use App\Constants\Roles;
use App\Middlewares\Authentication;
use App\Middlewares\Authorization;
use App\Middlewares\OptionalAuthentication;
use App\Middlewares\ValidateRequest;
use App\Modules\Lesson\LessonController;
use App\Modules\Lesson\LessonValidator;
use Illuminate\Support\Facades\Route;

Route::prefix('lessons')->group(function () {
    Route::middleware(OptionalAuthentication::class)->group(function () {
        Route::get('/', [LessonController::class, 'getAll'])
            ->middleware(ValidateRequest::class.':'.LessonValidator::class.',getAll,query');

        Route::get('/slug/{slug}', [LessonController::class, 'getBySlug'])
            ->where('slug', '[a-z0-9]+(?:-[a-z0-9]+)*');

        Route::get('/{id}', [LessonController::class, 'getById'])
            ->whereNumber('id');
    });

    Route::middleware([
        Authentication::class,
        Authorization::class.':'.Roles::ADMIN,
    ])->group(function () {
        Route::get('/{id}/stats', [LessonController::class, 'getStats'])
            ->whereNumber('id');

        Route::post('/', [LessonController::class, 'create'])
            ->middleware(ValidateRequest::class.':'.LessonValidator::class.',create');

        Route::patch('/{id}', [LessonController::class, 'update'])
            ->whereNumber('id')
            ->middleware(ValidateRequest::class.':'.LessonValidator::class.',update');

        Route::delete('/{id}', [LessonController::class, 'delete'])
            ->whereNumber('id');
    });
});
