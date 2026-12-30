<?php

use App\Constants\Roles;
use App\Middlewares\Authentication;
use App\Middlewares\Authorization;
use App\Middlewares\ValidateRequest;
use App\Modules\Quiz\QuizController;
use App\Modules\Quiz\QuizValidator;
use Illuminate\Support\Facades\Route;

Route::prefix('quizzes')->group(function () {
    Route::get('/lessons/{lessonId}', [QuizController::class, 'getQuizByLesson'])
        ->whereNumber('lessonId');

    Route::middleware(Authentication::class)->group(function () {
        Route::post('/lessons/{lessonId}/submit', [QuizController::class, 'submitQuiz'])
            ->whereNumber('lessonId')
            ->middleware(ValidateRequest::class.':'.QuizValidator::class.',submit');

        Route::get('/attempts/me', [QuizController::class, 'getMyAttempts'])
            ->middleware(ValidateRequest::class.':'.QuizValidator::class.',getAttempts,query');

        Route::get('/attempts/me/{attemptId}', [QuizController::class, 'getMyAttemptDetail'])
            ->whereNumber('attemptId');

        Route::middleware(Authorization::class.':'.Roles::ADMIN)->group(function () {
            Route::get('/lessons/{lessonId}/questions', [QuizController::class, 'getQuestionsByLesson'])
                ->whereNumber('lessonId');

            Route::post('/lessons/{lessonId}/questions/bulk', [QuizController::class, 'createQuestionsBulk'])
                ->whereNumber('lessonId')
                ->middleware(ValidateRequest::class.':'.QuizValidator::class.',createQuestionsBulk');

            Route::get('/questions/{id}', [QuizController::class, 'getQuestionById'])
                ->whereNumber('id');

            Route::post('/questions', [QuizController::class, 'createQuestion'])
                ->middleware(ValidateRequest::class.':'.QuizValidator::class.',createQuestion');

            Route::patch('/questions/{id}', [QuizController::class, 'updateQuestion'])
                ->whereNumber('id')
                ->middleware(ValidateRequest::class.':'.QuizValidator::class.',updateQuestion');

            Route::delete('/questions/{id}', [QuizController::class, 'deleteQuestion'])
                ->whereNumber('id');

            Route::get('/attempts', [QuizController::class, 'getAllAttempts'])
                ->middleware(ValidateRequest::class.':'.QuizValidator::class.',getAllAttempts,query');

            Route::get('/attempts/{attemptId}', [QuizController::class, 'getAttemptDetailById'])
                ->whereNumber('attemptId');

            Route::get('/users/{userId}/attempts', [QuizController::class, 'getUserAttempts'])
                ->whereNumber('userId')
                ->middleware(ValidateRequest::class.':'.QuizValidator::class.',getAttempts,query');

            Route::get('/users/{userId}/attempts/{attemptId}', [QuizController::class, 'getUserAttemptDetail'])
                ->whereNumber('userId')
                ->whereNumber('attemptId');
        });
    });
});
