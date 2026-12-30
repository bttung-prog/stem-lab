<?php

namespace App\Modules\Dashboard;

final class DashboardValidator
{
    public static function getDashboard(): array
    {
        return [
            'days' => ['sometimes', 'nullable', 'integer', 'in:7,30'],
        ];
    }

    public static function messages(): array
    {
        return [
            'days.integer' => 'Số ngày thống kê phải là số nguyên',
            'days.in' => 'Số ngày thống kê chỉ hỗ trợ 7 hoặc 30 ngày',
        ];
    }
}
