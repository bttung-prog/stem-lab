<?php

namespace App\Modules\Quiz;

final class QuizValidator
{
    public static function createQuestion(): array
    {
        return [
            'lesson_id' => ['required', 'integer', 'min:1'],
            'content' => ['required', 'string', 'min:2', 'max:5000'],
            'explanation' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'order_index' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'options' => ['required', 'array', 'list', 'min:2', 'max:6'],
            'options.*' => ['required', 'array'],
            'options.*.option_text' => ['required', 'string', 'min:1', 'max:1000'],
            'options.*.is_correct' => ['required', 'boolean'],
        ];
    }

    public static function createQuestionsBulk(): array
    {
        return [
            'questions' => ['required', 'array', 'list', 'min:1', 'max:50'],
            'questions.*' => ['required', 'array'],
            'questions.*.content' => ['required', 'string', 'min:2', 'max:5000'],
            'questions.*.explanation' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'questions.*.order_index' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'questions.*.options' => ['required', 'array', 'list', 'min:2', 'max:6'],
            'questions.*.options.*' => ['required', 'array'],
            'questions.*.options.*.option_text' => ['required', 'string', 'min:1', 'max:1000'],
            'questions.*.options.*.is_correct' => ['required', 'boolean'],
        ];
    }

    public static function updateQuestion(): array
    {
        return [
            'lesson_id' => ['sometimes', 'required', 'integer', 'min:1'],
            'content' => ['sometimes', 'required', 'string', 'min:2', 'max:5000'],
            'explanation' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'order_index' => ['sometimes', 'required', 'integer', 'min:0'],
            'options' => ['sometimes', 'required', 'array', 'list', 'min:2', 'max:6'],
            'options.*' => ['required', 'array'],
            'options.*.option_text' => ['required', 'string', 'min:1', 'max:1000'],
            'options.*.is_correct' => ['required', 'boolean'],
        ];
    }

    public static function submit(): array
    {
        return [
            'answers' => ['present', 'array', 'list', 'max:100'],
            'answers.*' => ['required', 'array'],
            'answers.*.question_id' => ['required', 'integer', 'min:1'],
            'answers.*.selected_option_id' => ['present', 'nullable', 'integer', 'min:1'],
        ];
    }

    public static function getAttempts(): array
    {
        return [
            'lesson_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'topic_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'grade_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'page' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public static function getAllAttempts(): array
    {
        return [
            'user_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'lesson_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'topic_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'grade_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'passed' => ['sometimes', 'nullable', 'in:true,false,1,0'],
            'page' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public static function messages(): array
    {
        return [
            'user_id.integer' => 'Mã người dùng phải là số nguyên',
            'user_id.min' => 'Mã người dùng phải lớn hơn hoặc bằng 1',
            'passed.in' => 'Trạng thái đạt phải là true, false, 1 hoặc 0',
            'lesson_id.required' => 'Bài học là bắt buộc',
            'lesson_id.integer' => 'Mã bài học phải là số nguyên',
            'lesson_id.min' => 'Mã bài học phải lớn hơn hoặc bằng 1',
            'topic_id.integer' => 'Mã chủ đề phải là số nguyên',
            'topic_id.min' => 'Mã chủ đề phải lớn hơn hoặc bằng 1',
            'grade_id.integer' => 'Mã khối lớp phải là số nguyên',
            'grade_id.min' => 'Mã khối lớp phải lớn hơn hoặc bằng 1',
            'page.integer' => 'Số trang phải là số nguyên',
            'page.min' => 'Số trang phải lớn hơn hoặc bằng 1',
            'per_page.integer' => 'Số bản ghi mỗi trang phải là số nguyên',
            'per_page.min' => 'Số bản ghi mỗi trang phải lớn hơn hoặc bằng 1',
            'per_page.max' => 'Số bản ghi mỗi trang không được vượt quá 100',
            'content.required' => 'Nội dung câu hỏi là bắt buộc',
            'content.string' => 'Nội dung câu hỏi phải là chuỗi ký tự',
            'content.min' => 'Nội dung câu hỏi phải có ít nhất 2 ký tự',
            'content.max' => 'Nội dung câu hỏi không được vượt quá 5000 ký tự',
            'explanation.string' => 'Lời giải thích phải là chuỗi ký tự',
            'explanation.max' => 'Lời giải thích không được vượt quá 5000 ký tự',
            'order_index.required' => 'Thứ tự hiển thị không được để trống',
            'order_index.integer' => 'Thứ tự hiển thị phải là số nguyên',
            'order_index.min' => 'Thứ tự hiển thị phải lớn hơn hoặc bằng 0',
            'options.required' => 'Danh sách đáp án là bắt buộc',
            'options.array' => 'Danh sách đáp án phải là mảng',
            'options.list' => 'Danh sách đáp án phải là danh sách hợp lệ',
            'options.min' => 'Mỗi câu hỏi phải có ít nhất 2 đáp án',
            'options.max' => 'Mỗi câu hỏi không được vượt quá 6 đáp án',
            'options.*.required' => 'Thông tin đáp án không được để trống',
            'options.*.array' => 'Mỗi đáp án phải là đối tượng hợp lệ',
            'options.*.option_text.required' => 'Nội dung đáp án là bắt buộc',
            'options.*.option_text.string' => 'Nội dung đáp án phải là chuỗi ký tự',
            'options.*.option_text.min' => 'Nội dung đáp án không được để trống',
            'options.*.option_text.max' => 'Nội dung đáp án không được vượt quá 1000 ký tự',
            'options.*.is_correct.required' => 'Trạng thái đáp án đúng là bắt buộc',
            'options.*.is_correct.boolean' => 'Trạng thái đáp án đúng phải là giá trị đúng hoặc sai',
            'questions.required' => 'Danh sách câu hỏi là bắt buộc',
            'questions.array' => 'Danh sách câu hỏi phải là mảng',
            'questions.list' => 'Danh sách câu hỏi phải là danh sách hợp lệ',
            'questions.min' => 'Phải có ít nhất 1 câu hỏi',
            'questions.max' => 'Không được tạo quá 50 câu hỏi trong một lần',
            'questions.*.required' => 'Thông tin câu hỏi không được để trống',
            'questions.*.array' => 'Mỗi câu hỏi phải là đối tượng hợp lệ',
            'questions.*.content.required' => 'Nội dung câu hỏi là bắt buộc',
            'questions.*.content.string' => 'Nội dung câu hỏi phải là chuỗi ký tự',
            'questions.*.content.min' => 'Nội dung câu hỏi phải có ít nhất 2 ký tự',
            'questions.*.content.max' => 'Nội dung câu hỏi không được vượt quá 5000 ký tự',
            'questions.*.explanation.string' => 'Lời giải thích phải là chuỗi ký tự',
            'questions.*.explanation.max' => 'Lời giải thích không được vượt quá 5000 ký tự',
            'questions.*.order_index.integer' => 'Thứ tự hiển thị phải là số nguyên',
            'questions.*.order_index.min' => 'Thứ tự hiển thị phải lớn hơn hoặc bằng 0',
            'questions.*.options.required' => 'Danh sách đáp án là bắt buộc',
            'questions.*.options.array' => 'Danh sách đáp án phải là mảng',
            'questions.*.options.list' => 'Danh sách đáp án phải là danh sách hợp lệ',
            'questions.*.options.min' => 'Mỗi câu hỏi phải có ít nhất 2 đáp án',
            'questions.*.options.max' => 'Mỗi câu hỏi không được vượt quá 6 đáp án',
            'questions.*.options.*.required' => 'Thông tin đáp án không được để trống',
            'questions.*.options.*.array' => 'Mỗi đáp án phải là đối tượng hợp lệ',
            'questions.*.options.*.option_text.required' => 'Nội dung đáp án là bắt buộc',
            'questions.*.options.*.option_text.string' => 'Nội dung đáp án phải là chuỗi ký tự',
            'questions.*.options.*.option_text.min' => 'Nội dung đáp án không được để trống',
            'questions.*.options.*.option_text.max' => 'Nội dung đáp án không được vượt quá 1000 ký tự',
            'questions.*.options.*.is_correct.required' => 'Trạng thái đáp án đúng là bắt buộc',
            'questions.*.options.*.is_correct.boolean' => 'Trạng thái đáp án đúng phải là giá trị đúng hoặc sai',
            'answers.present' => 'Danh sách câu trả lời là bắt buộc',
            'answers.array' => 'Danh sách câu trả lời phải là mảng',
            'answers.list' => 'Danh sách câu trả lời phải là danh sách hợp lệ',
            'answers.max' => 'Danh sách câu trả lời không được vượt quá 100 câu',
            'answers.*.required' => 'Thông tin câu trả lời không được để trống',
            'answers.*.array' => 'Mỗi câu trả lời phải là đối tượng hợp lệ',
            'answers.*.question_id.required' => 'Mã câu hỏi là bắt buộc',
            'answers.*.question_id.integer' => 'Mã câu hỏi phải là số nguyên',
            'answers.*.question_id.min' => 'Mã câu hỏi phải lớn hơn hoặc bằng 1',
            'answers.*.selected_option_id.present' => 'Trường đáp án đã chọn là bắt buộc',
            'answers.*.selected_option_id.integer' => 'Mã đáp án đã chọn phải là số nguyên',
            'answers.*.selected_option_id.min' => 'Mã đáp án đã chọn phải lớn hơn hoặc bằng 1',
        ];
    }
}
