<?php

namespace App\Constants;

final class TopicMessages
{
    public const GET_LIST_SUCCESS = 'Lấy danh sách chủ đề thành công';

    public const GET_DETAIL_SUCCESS = 'Lấy thông tin chủ đề thành công';

    public const CREATE_SUCCESS = 'Tạo chủ đề thành công';

    public const UPDATE_SUCCESS = 'Cập nhật chủ đề thành công';

    public const DELETE_SUCCESS = 'Xóa chủ đề thành công';

    public const NOT_FOUND = 'Không tìm thấy chủ đề';

    public const NAME_EXISTS = 'Tên chủ đề đã tồn tại trong khối lớp này';

    public const SLUG_EXISTS = 'Đường dẫn chủ đề đã tồn tại trong khối lớp này';

    public const INVALID_NAME = 'Tên chủ đề không hợp lệ để tạo đường dẫn';

    public const INVALID_HIGHLIGHTS = 'Nội dung trọng tâm không hợp lệ';

    public const HAS_LESSONS = 'Không thể xóa chủ đề đang có bài học';
}
