<?php

namespace App\Modules\Grade;

use App\Modules\Topic\Topic;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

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
}
