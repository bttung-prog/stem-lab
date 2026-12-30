<?php

namespace App\Constants;

final class LessonMessages
{
    public const GET_LIST_SUCCESS = 'Lấy danh sách bài học thành công';

    public const GET_DETAIL_SUCCESS = 'Lấy thông tin bài học thành công';

    public const GET_STATS_SUCCESS = 'Lấy thống kê bài học thành công';

    public const CREATE_SUCCESS = 'Tạo bài học thành công';

    public const UPDATE_SUCCESS = 'Cập nhật bài học thành công';

    public const DELETE_SUCCESS = 'Xóa bài học thành công';

    public const NOT_FOUND = 'Không tìm thấy bài học';

    public const TITLE_EXISTS = 'Tiêu đề bài học đã tồn tại trong chủ đề này';

    public const SLUG_EXISTS = 'Đường dẫn bài học đã tồn tại';

    public const INVALID_TITLE = 'Tiêu đề bài học không hợp lệ để tạo đường dẫn';

    public const INVALID_OBJECTIVES = 'Mục tiêu bài học không hợp lệ';

    public const INVALID_THEORY_CONTENT = 'Nội dung lý thuyết không hợp lệ';

    public const INVALID_TOOLS_MATERIALS = 'Danh sách dụng cụ, vật liệu không hợp lệ';

    public const INVALID_ACTIVITIES = 'Danh sách hoạt động thực hành không hợp lệ';

    public const HAS_QUESTIONS = 'Không thể xóa bài học đang có câu hỏi trắc nghiệm';

    public const HAS_QUIZ_ATTEMPTS = 'Không thể xóa bài học đã có lịch sử làm bài kiểm tra';

    public const HAS_PROGRESS = 'Không thể xóa bài học đã có tiến độ học tập của học sinh';
}
