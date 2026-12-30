<?php

namespace App\Constants;

final class UserMessages
{
    public const GET_PROFILE_SUCCESS = 'Lấy thông tin người dùng thành công';

    public const UPDATE_PROFILE_SUCCESS = 'Cập nhật thông tin người dùng thành công';

    public const GET_LIST_SUCCESS = 'Lấy danh sách người dùng thành công';

    public const GET_DETAIL_SUCCESS = 'Lấy thông tin chi tiết người dùng thành công';

    public const CREATE_ADMIN_SUCCESS = 'Tạo tài khoản quản trị viên thành công';

    public const UPDATE_STATUS_SUCCESS = 'Cập nhật trạng thái tài khoản thành công';

    public const USERNAME_EXISTS = 'Tên đăng nhập đã tồn tại';

    public const EMAIL_EXISTS = 'Email đã tồn tại';

    public const NOT_FOUND = 'Không tìm thấy người dùng';

    public const OLD_PASSWORD_INCORRECT = 'Mật khẩu cũ không chính xác';

    public const CANNOT_CHANGE_ADMIN_STATUS = 'Không thể thay đổi trạng thái của tài khoản quản trị viên';
}
