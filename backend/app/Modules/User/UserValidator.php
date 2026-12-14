<?php

namespace App\Modules\User;

final class UserValidator
{
    public static function updateMe(): array
    {
        return [
            'fullname' => ['required', 'string', 'min:3', 'max:100'],
        ];
    }

    public static function messages(): array
    {
        return [
            'fullname.required' => 'Họ và tên là bắt buộc',
            'fullname.string'   => 'Họ và tên phải là chuỗi ký tự',
            'fullname.min'      => 'Họ và tên phải có ít nhất 3 ký tự',
            'fullname.max'      => 'Họ và tên không được vượt quá 100 ký tự',
        ];
    }
}
