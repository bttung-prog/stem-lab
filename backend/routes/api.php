<?php

use App\Middlewares\Authentication;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    require app_path('Modules/Auth/AuthRoutes.php');
    require app_path('Modules/Grade/GradeRoutes.php');
    require app_path('Modules/Topic/TopicRoutes.php');
    require app_path('Modules/Lesson/LessonRoutes.php');
    require app_path('Modules/Quiz/QuizRoutes.php');

    Route::middleware(Authentication::class)->group(function () {
        require app_path('Modules/User/UserRoutes.php');
        require app_path('Modules/LessonProgress/LessonProgressRoutes.php');
        require app_path('Modules/Dashboard/DashboardRoutes.php');
    });
});
