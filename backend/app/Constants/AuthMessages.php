<?php

namespace App\Constants;

final class AuthMessages
{
    public const REGISTER_SUCCESS = 'Đăng ký tài khoản thành công';

    public const REGISTER_OTP_SENT = 'Mã OTP xác nhận đăng ký đã được gửi đến email';

    public const REGISTER_OTP_VERIFIED = 'Xác thực OTP đăng ký thành công';

    public const PASSWORD_RESET_OTP_SENT = 'Nếu email đã đăng ký, mã OTP đặt lại mật khẩu đã được gửi';

    public const PASSWORD_RESET_OTP_VERIFIED = 'Xác thực mã OTP thành công';

    public const PASSWORD_RESET_SUCCESS = 'Đặt lại mật khẩu thành công';

    public const CHANGE_PASSWORD_SUCCESS = 'Đổi mật khẩu thành công';

    public const INVALID_OR_EXPIRED_OTP = 'Mã OTP không hợp lệ, đã hết hạn hoặc vượt quá số lần thử';

    public const TOO_MANY_REQUESTS = 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.';

    public const LOGIN_SUCCESS = 'Đăng nhập thành công';

    public const REFRESH_TOKEN_SUCCESS = 'Làm mới mã truy cập thành công';

    public const LOGOUT_SUCCESS = 'Đăng xuất thành công';

    public const INVALID_CREDENTIALS = 'Tài khoản hoặc mật khẩu không chính xác';

    public const ACCOUNT_INACTIVE_OR_LOCKED = 'Tài khoản đã bị khóa';

    public const INVALID_OR_EXPIRED_REFRESH_TOKEN = 'Mã làm mới không hợp lệ hoặc đã hết hạn';

    public const TOKEN_EXPIRED = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';

    public const INVALID_ACCESS_TOKEN = 'Mã truy cập không hợp lệ';

    public const UNAUTHORIZED = 'Thông tin xác thực không hợp lệ';

    public const USER_NOT_FOUND = 'Không tìm thấy người dùng';

    public const GOOGLE_LOGIN_INVALID_TOKEN = 'Mã xác thực Google không hợp lệ hoặc đã hết hạn';

    public const GOOGLE_EMAIL_NOT_VERIFIED = 'Email Google chưa được xác minh';

    public const GOOGLE_LOGIN_NOT_CONFIGURED = 'Chức năng đăng nhập Google chưa được cấu hình';

    public const GOOGLE_ACCOUNT_PASSWORD_LOGIN_NOT_ALLOWED = 'Tài khoản này đăng nhập bằng Google. Vui lòng đăng nhập bằng Google hoặc đặt mật khẩu qua chức năng quên mật khẩu.';

    public static function otpResendTooSoon(int $seconds): string
    {
        return "Vui lòng chờ {$seconds} giây trước khi yêu cầu mã OTP mới";
    }
}
