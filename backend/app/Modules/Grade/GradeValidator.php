<?php

namespace App\Modules\Grade;

final class GradeValidator
{
    public static function create(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:50'],
            'order_index' => ['sometimes', 'nullable', 'integer', 'min:0'],
        ];
    }

    public static function update(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'min:2', 'max:50'],
            'order_index' => ['sometimes', 'required', 'integer', 'min:0'],
        ];
    }

    public static function messages(): array
    {
        return [
            'name.required' => 'Tên khối lớp là bắt buộc',
            'name.string' => 'Tên khối lớp phải là chuỗi ký tự',
            'name.min' => 'Tên khối lớp phải có ít nhất 2 ký tự',
            'name.max' => 'Tên khối lớp không được vượt quá 50 ký tự',
            'order_index.required' => 'Thứ tự hiển thị không được để trống',
            'order_index.integer' => 'Thứ tự hiển thị phải là số nguyên',
            'order_index.min' => 'Thứ tự hiển thị phải lớn hơn hoặc bằng 0',
        ];
    }
}
