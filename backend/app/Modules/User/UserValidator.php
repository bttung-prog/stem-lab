<?php

namespace App\Modules\User;

use App\Constants\Roles;
use App\Constants\UserStatuses;

final class UserValidator
{
    public static function updateMe(): array
    {
        return [
            'fullname' => ['required', 'string', 'min:3', 'max:100'],
        ];
    }

    public static function getAll(): array
    {
        return [
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'role' => ['sometimes', 'nullable', 'string', 'in:'.Roles::ADMIN.','.Roles::STUDENT],
            'status' => ['sometimes', 'nullable', 'string', 'in:'.UserStatuses::ACTIVE.','.UserStatuses::INACTIVE],
            'page' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public static function createAdmin(): array
    {
        return [
            'username' => ['required', 'string', 'min:3', 'max:50', 'regex:/^[a-zA-Z0-9_]+$/'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'fullname' => ['required', 'string', 'min:3', 'max:100'],
            'password' => ['required', 'string', 'min:6', 'max:100'],
        ];
    }

    public static function updateStatus(): array
    {
        return [
            'status' => ['required', 'string', 'in:'.UserStatuses::ACTIVE.','.UserStatuses::INACTIVE],
        ];
    }

    public static function messages(): array
    {
        return [
            'username.required' => 'Tên đăng nhập là bắt buộc',
            'username.string' => 'Tên đăng nhập phải là chuỗi ký tự',
            'username.min' => 'Tên đăng nhập phải có ít nhất 3 ký tự',
            'username.max' => 'Tên đăng nhập không được vượt quá 50 ký tự',
            'username.regex' => 'Tên đăng nhập chỉ được chứa chữ cái không dấu, số và dấu gạch dưới',

            'email.required' => 'Email là bắt buộc',
            'email.string' => 'Email phải là chuỗi ký tự',
            'email.email' => 'Email không đúng định dạng',
            'email.max' => 'Email không được vượt quá 255 ký tự',

            'fullname.required' => 'Họ và tên là bắt buộc',
            'fullname.string' => 'Họ và tên phải là chuỗi ký tự',
            'fullname.min' => 'Họ và tên phải có ít nhất 3 ký tự',
            'fullname.max' => 'Họ và tên không được vượt quá 100 ký tự',

            'password.required' => 'Mật khẩu là bắt buộc',
            'password.string' => 'Mật khẩu phải là chuỗi ký tự',
            'password.min' => 'Mật khẩu phải có ít nhất 6 ký tự',
            'password.max' => 'Mật khẩu không được vượt quá 100 ký tự',

            'search.string' => 'Từ khóa tìm kiếm phải là chuỗi ký tự',
            'search.max' => 'Từ khóa tìm kiếm không được vượt quá 100 ký tự',

            'role.string' => 'Vai trò phải là chuỗi ký tự',
            'role.in' => 'Vai trò không hợp lệ',

            'status.required' => 'Trạng thái tài khoản là bắt buộc',
            'status.string' => 'Trạng thái tài khoản phải là chuỗi ký tự',
            'status.in' => 'Trạng thái tài khoản không hợp lệ',

            'page.integer' => 'Số trang phải là số nguyên',
            'page.min' => 'Số trang phải lớn hơn hoặc bằng 1',

            'per_page.integer' => 'Số bản ghi mỗi trang phải là số nguyên',
            'per_page.min' => 'Số bản ghi mỗi trang phải lớn hơn hoặc bằng 1',
            'per_page.max' => 'Số bản ghi mỗi trang không được vượt quá 100',
        ];
    }
}
