<?php

namespace App\Constants;

final class UserMessages
{
    public const GET_PROFILE_SUCCESS = 'Lấy thông tin người dùng thành công';
    public const UPDATE_PROFILE_SUCCESS = 'Cập nhật thông tin người dùng thành công';
    public const EMAIL_EXISTS = 'Email đã tồn tại';
    public const PHONE_EXISTS = 'Số điện thoại đã tồn tại';
    public const NOT_FOUND = 'Không tìm thấy người dùng';
    public const OLD_PASSWORD_INCORRECT = 'Mật khẩu cũ không chính xác';
    public const ROLE_STATUS_CHANGE_REQUIRES_DEDICATED_OPERATION = 'Vui lòng dùng chức năng thay đổi vai trò hoặc trạng thái riêng để cập nhật quyền truy cập tài khoản';
}
