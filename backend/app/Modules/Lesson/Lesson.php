<?php

namespace App\Modules\Lesson;

use App\Modules\LessonProgress\LessonProgress;
use App\Modules\Quiz\Question;
use App\Modules\Quiz\QuizAttempt;
use App\Modules\Topic\Topic;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'topic_id',
    'title',
    'slug',
    'description',
    'thumbnail',
    'objectives',
    'theory_content',
    'tools_materials',
    'activities',
    'is_published',
    'order_index',
])]
class Lesson extends Model
{
    protected function casts(): array
    {
        return [
            'topic_id' => 'integer',
            'objectives' => 'array',
            'theory_content' => 'array',
            'tools_materials' => 'array',
            'activities' => 'array',
            'is_published' => 'boolean',
            'order_index' => 'integer',
        ];
    }

    public function topic(): BelongsTo
    {
        return $this->belongsTo(Topic::class, 'topic_id', 'id');
    }

    public function questions(): HasMany
    {
        return $this->hasMany(Question::class, 'lesson_id', 'id');
    }

    public function quizAttempts(): HasMany
    {
        return $this->hasMany(QuizAttempt::class, 'lesson_id', 'id');
    }

    public function lessonProgress(): HasMany
    {
        return $this->hasMany(LessonProgress::class, 'lesson_id', 'id');
    }
}
