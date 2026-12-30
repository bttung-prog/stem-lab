<?php

namespace App\Modules\User;

use App\Modules\Auth\RefreshToken;
use App\Modules\LessonProgress\LessonProgress;
use App\Modules\Quiz\QuizAttempt;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;

#[Fillable(['username', 'email', 'google_id', 'password', 'fullname', 'role', 'status', 'lastlogin'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    public function quizAttempts(): HasMany
    {
        return $this->hasMany(QuizAttempt::class, 'user_id', 'id');
    }

    public function lessonProgress(): HasMany
    {
        return $this->hasMany(LessonProgress::class, 'user_id', 'id');
    }

    public function refreshTokens(): HasMany
    {
        return $this->hasMany(RefreshToken::class, 'user_id', 'id');
    }
}
