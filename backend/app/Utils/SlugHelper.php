<?php

namespace App\Utils;

use Illuminate\Support\Str;

final class SlugHelper
{
    public static function generate(string $value, string $invalidMessage): string
    {
        $slug = Str::slug($value);

        if ($slug === '') {
            throw new ApiException(422, $invalidMessage);
        }

        return $slug;
    }
}
