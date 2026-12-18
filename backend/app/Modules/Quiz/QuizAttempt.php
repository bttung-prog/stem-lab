<?php

namespace App\Modules\Quiz;

use App\Modules\Lesson\Lesson;
use App\Modules\User\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id',
    'lesson_id',
    'score',
    'correct_count',
    'total_questions',
    'answers_detail',
])]
class QuizAttempt extends Model
{
    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'lesson_id' => 'integer',
            'score' => 'float',
            'correct_count' => 'integer',
            'total_questions' => 'integer',
            'answers_detail' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', 'id');
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class, 'lesson_id', 'id');
    }
}
