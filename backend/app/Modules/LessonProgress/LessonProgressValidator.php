<?php

namespace App\Modules\LessonProgress;

final class LessonProgressValidator
{
    public static function getList(): array
    {
        return [
            'grade_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'topic_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'completed' => ['sometimes', 'nullable', 'in:true,false,1,0'],
        ];
    }

    public static function update(): array
    {
        return [
            'theory_read' => ['sometimes', 'required', 'boolean'],
            'simulation_completed' => ['sometimes', 'required', 'boolean'],
        ];
    }

    public static function messages(): array
    {
        return [
            'grade_id.integer' => 'Mã khối lớp phải là số nguyên',
            'grade_id.min' => 'Mã khối lớp phải lớn hơn hoặc bằng 1',
            'topic_id.integer' => 'Mã chủ đề phải là số nguyên',
            'topic_id.min' => 'Mã chủ đề phải lớn hơn hoặc bằng 1',
            'completed.in' => 'Trạng thái hoàn thành phải là true, false, 1 hoặc 0',
            'theory_read.required' => 'Trạng thái đọc lý thuyết không được để trống',
            'theory_read.boolean' => 'Trạng thái đọc lý thuyết phải là giá trị đúng hoặc sai',
            'simulation_completed.required' => 'Trạng thái hoàn thành mô phỏng không được để trống',
            'simulation_completed.boolean' => 'Trạng thái hoàn thành mô phỏng phải là giá trị đúng hoặc sai',
        ];
    }
}
