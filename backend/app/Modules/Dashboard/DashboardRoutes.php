<?php

use App\Constants\Roles;
use App\Middlewares\Authorization;
use App\Middlewares\ValidateRequest;
use App\Modules\Dashboard\DashboardController;
use App\Modules\Dashboard\DashboardValidator;
use Illuminate\Support\Facades\Route;

Route::prefix('dashboard')
    ->middleware(Authorization::class.':'.Roles::ADMIN)
    ->group(function () {
        Route::get('/', [DashboardController::class, 'getDashboard'])
            ->middleware(ValidateRequest::class.':'.DashboardValidator::class.',getDashboard,query');
    });
