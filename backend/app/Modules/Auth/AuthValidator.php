<?php

namespace App\Modules\Auth;

final class AuthValidator
{
    public static function register(): array
    {
        return [
            'username' => ['required', 'string', 'min:3', 'max:50', 'regex:/^[a-zA-Z0-9_]+$/'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'fullname' => ['required', 'string', 'min:3', 'max:100'],
            'password' => ['required', 'string', 'min:6', 'max:100'],
            'confirmPassword' => ['required', 'string', 'same:password'],
        ];
    }

    public static function login(): array
    {
        return [
            'username' => ['required', 'string'],
            'password' => ['required', 'string'],
        ];
    }

    public static function googleLogin(): array
    {
        return [
            'idToken' => ['required', 'string'],
        ];
    }

    public static function changePassword(): array
    {
        return [
            'oldPassword' => ['required', 'string'],
            'newPassword' => ['required', 'string', 'min:6', 'max:100', 'different:oldPassword'],
            'confirmPassword' => ['required', 'string', 'same:newPassword'],
        ];
    }

    public static function requestForgotPasswordOtp(): array
    {
        return [
            'username' => ['required', 'string'],
            'email' => ['required', 'string', 'email', 'max:255'],
        ];
    }

    public static function verifyForgotPasswordOtp(): array
    {
        return [
            'username' => ['required', 'string'],
            'otp' => ['required', 'string', 'digits:8'],
        ];
    }

    public static function resetPassword(): array
    {
        return [
            'username' => ['required', 'string'],
            'newPassword' => ['required', 'string', 'min:6', 'max:100'],
            'confirmPassword' => ['required', 'string', 'same:newPassword'],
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

            'oldPassword.required' => 'Mật khẩu cũ là bắt buộc',
            'oldPassword.string' => 'Mật khẩu cũ phải là chuỗi ký tự',

            'newPassword.required' => 'Mật khẩu mới là bắt buộc',
            'newPassword.string' => 'Mật khẩu mới phải là chuỗi ký tự',
            'newPassword.min' => 'Mật khẩu mới phải có ít nhất 6 ký tự',
            'newPassword.max' => 'Mật khẩu mới không được vượt quá 100 ký tự',
            'newPassword.different' => 'Mật khẩu mới phải khác mật khẩu cũ',

            'confirmPassword.required' => 'Xác nhận mật khẩu là bắt buộc',
            'confirmPassword.string' => 'Xác nhận mật khẩu phải là chuỗi ký tự',
            'confirmPassword.same' => 'Xác nhận mật khẩu không khớp',

            'otp.required' => 'Mã OTP là bắt buộc',
            'otp.string' => 'Mã OTP phải là chuỗi ký tự',
            'otp.digits' => 'Mã OTP phải gồm đúng 8 chữ số',

            'idToken.required' => 'Mã xác thực Google là bắt buộc',
            'idToken.string' => 'Mã xác thực Google phải là chuỗi ký tự',
        ];
    }
}
