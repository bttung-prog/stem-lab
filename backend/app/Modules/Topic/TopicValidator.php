<?php

namespace App\Modules\Topic;

final class TopicValidator
{
    public static function getAll(): array
    {
        return [
            'grade_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
        ];
    }

    public static function create(): array
    {
        return [
            'grade_id' => ['required', 'integer', 'min:1'],
            'name' => ['required', 'string', 'min:2', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'highlights' => ['sometimes', 'nullable', 'array', 'list', 'max:20'],
            'highlights.*' => ['required', 'string', 'min:1', 'max:255'],
            'order_index' => ['sometimes', 'nullable', 'integer', 'min:0'],
        ];
    }

    public static function update(): array
    {
        return [
            'grade_id' => ['sometimes', 'required', 'integer', 'min:1'],
            'name' => ['sometimes', 'required', 'string', 'min:2', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'highlights' => ['sometimes', 'nullable', 'array', 'list', 'max:20'],
            'highlights.*' => ['required', 'string', 'min:1', 'max:255'],
            'order_index' => ['sometimes', 'required', 'integer', 'min:0'],
        ];
    }

    public static function messages(): array
    {
        return [
            'grade_id.required' => 'Khối lớp là bắt buộc',
            'grade_id.integer' => 'Mã khối lớp phải là số nguyên',
            'grade_id.min' => 'Mã khối lớp phải lớn hơn hoặc bằng 1',
            'name.required' => 'Tên chủ đề là bắt buộc',
            'name.string' => 'Tên chủ đề phải là chuỗi ký tự',
            'name.min' => 'Tên chủ đề phải có ít nhất 2 ký tự',
            'name.max' => 'Tên chủ đề không được vượt quá 255 ký tự',
            'description.string' => 'Mô tả chủ đề phải là chuỗi ký tự',
            'description.max' => 'Mô tả chủ đề không được vượt quá 2000 ký tự',
            'highlights.array' => 'Nội dung trọng tâm phải là mảng',
            'highlights.list' => 'Nội dung trọng tâm phải là danh sách hợp lệ',
            'highlights.max' => 'Nội dung trọng tâm không được vượt quá 20 mục',
            'highlights.*.required' => 'Mục nội dung trọng tâm không được để trống',
            'highlights.*.string' => 'Mục nội dung trọng tâm phải là chuỗi ký tự',
            'highlights.*.min' => 'Mục nội dung trọng tâm không được để trống',
            'highlights.*.max' => 'Mục nội dung trọng tâm không được vượt quá 255 ký tự',
            'order_index.required' => 'Thứ tự hiển thị không được để trống',
            'order_index.integer' => 'Thứ tự hiển thị phải là số nguyên',
            'order_index.min' => 'Thứ tự hiển thị phải lớn hơn hoặc bằng 0',
            'search.string' => 'Từ khóa tìm kiếm phải là chuỗi ký tự',
            'search.max' => 'Từ khóa tìm kiếm không được vượt quá 100 ký tự',
        ];
    }
}
