<?php

namespace App\Constants;

final class QuizMessages
{
    public const GET_QUIZ_SUCCESS = 'Lấy danh sách câu hỏi trắc nghiệm thành công';

    public const GET_QUESTIONS_SUCCESS = 'Lấy danh sách câu hỏi thành công';

    public const GET_QUESTION_DETAIL_SUCCESS = 'Lấy thông tin câu hỏi thành công';

    public const CREATE_QUESTION_SUCCESS = 'Tạo câu hỏi thành công';

    public const CREATE_QUESTIONS_BULK_SUCCESS = 'Tạo danh sách câu hỏi thành công';

    public const UPDATE_QUESTION_SUCCESS = 'Cập nhật câu hỏi thành công';

    public const DELETE_QUESTION_SUCCESS = 'Xóa câu hỏi thành công';

    public const SUBMIT_SUCCESS = 'Nộp bài kiểm tra thành công';

    public const GET_ATTEMPTS_SUCCESS = 'Lấy lịch sử làm bài kiểm tra thành công';

    public const GET_ATTEMPT_DETAIL_SUCCESS = 'Lấy chi tiết bài làm kiểm tra thành công';

    public const QUESTION_NOT_FOUND = 'Không tìm thấy câu hỏi';

    public const ATTEMPT_NOT_FOUND = 'Không tìm thấy lượt làm bài kiểm tra';

    public const INVALID_CONTENT = 'Nội dung câu hỏi không được để trống';

    public const INVALID_QUESTIONS = 'Danh sách câu hỏi không hợp lệ';

    public const INVALID_OPTIONS = 'Danh sách đáp án không hợp lệ';

    public const DUPLICATE_OPTION_TEXT = 'Các đáp án trong cùng một câu hỏi không được trùng nhau';

    public const EXACTLY_ONE_CORRECT_OPTION = 'Mỗi câu hỏi phải có đúng một đáp án đúng';

    public const LESSON_HAS_NO_QUESTIONS = 'Bài học hiện chưa có câu hỏi trắc nghiệm';

    public const DUPLICATE_ANSWER_QUESTION = 'Không được gửi trùng câu hỏi trong cùng một lượt nộp bài';

    public const QUESTION_NOT_IN_LESSON = 'Câu hỏi không thuộc bài học này';

    public const OPTION_NOT_IN_QUESTION = 'Đáp án đã chọn không thuộc câu hỏi tương ứng';
}
