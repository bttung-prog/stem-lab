<?php

namespace App\Modules\Grade;

use App\Modules\Lesson\Lesson;
use App\Modules\Topic\Topic;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

#[Fillable(['name', 'slug', 'order_index'])]
class Grade extends Model
{
    protected function casts(): array
    {
        return [
            'order_index' => 'integer',
        ];
    }

    public function topics(): HasMany
    {
        return $this->hasMany(Topic::class, 'grade_id', 'id');
    }

    public function lessons(): HasManyThrough
    {
        return $this->hasManyThrough(
            Lesson::class,
            Topic::class,
            'grade_id',
            'topic_id',
            'id',
            'id',
        );
    }
}
