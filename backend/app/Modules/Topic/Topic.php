<?php

namespace App\Modules\Topic;

use App\Modules\Grade\Grade;
use App\Modules\Lesson\Lesson;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['grade_id', 'name', 'slug', 'description', 'highlights', 'order_index'])]
class Topic extends Model
{
    protected function casts(): array
    {
        return [
            'grade_id' => 'integer',
            'highlights' => 'array',
            'order_index' => 'integer',
        ];
    }

    public function grade(): BelongsTo
    {
        return $this->belongsTo(Grade::class, 'grade_id', 'id');
    }

    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class, 'topic_id', 'id');
    }
}
