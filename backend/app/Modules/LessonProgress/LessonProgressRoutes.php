<?php

use App\Constants\Roles;
use App\Middlewares\Authorization;
use App\Middlewares\ValidateRequest;
use App\Modules\LessonProgress\LessonProgressController;
use App\Modules\LessonProgress\LessonProgressValidator;
use Illuminate\Support\Facades\Route;

Route::prefix('lesson-progress')->group(function () {
    Route::get('/me', [LessonProgressController::class, 'getMyProgress'])
        ->middleware(ValidateRequest::class.':'.LessonProgressValidator::class.',getList,query');

    Route::get('/me/lessons/{lessonId}', [LessonProgressController::class, 'getMyLessonProgress'])
        ->whereNumber('lessonId');

    Route::patch('/me/lessons/{lessonId}', [LessonProgressController::class, 'updateMyLessonProgress'])
        ->whereNumber('lessonId')
        ->middleware(ValidateRequest::class.':'.LessonProgressValidator::class.',update');

    Route::middleware(Authorization::class.':'.Roles::ADMIN)->group(function () {
        Route::get('/users/{userId}', [LessonProgressController::class, 'getUserProgress'])
            ->whereNumber('userId')
            ->middleware(ValidateRequest::class.':'.LessonProgressValidator::class.',getList,query');
    });
});
