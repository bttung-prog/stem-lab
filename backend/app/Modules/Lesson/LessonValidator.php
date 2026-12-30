<?php

namespace App\Modules\Lesson;

final class LessonValidator
{
    public static function getAll(): array
    {
        return [
            'grade_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'topic_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'is_published' => ['sometimes', 'nullable', 'in:true,false,1,0'],
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
        ];
    }

    public static function create(): array
    {
        return [
            'topic_id' => ['required', 'integer', 'min:1'],
            'title' => ['required', 'string', 'min:2', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'thumbnail' => ['sometimes', 'nullable', 'string', 'max:255'],
            'objectives' => ['sometimes', 'nullable', 'array', 'list', 'max:20'],
            'objectives.*' => ['required', 'string', 'min:1', 'max:500'],
            'theory_content' => ['sometimes', 'nullable', 'array', 'list', 'max:50'],
            'theory_content.*' => ['required', 'array'],
            'theory_content.*.heading' => ['required', 'string', 'min:1', 'max:255'],
            'theory_content.*.body' => ['required', 'string', 'min:1', 'max:20000'],
            'tools_materials' => ['sometimes', 'nullable', 'array', 'list', 'max:30'],
            'tools_materials.*' => ['required', 'string', 'min:1', 'max:255'],
            'activities' => ['sometimes', 'nullable', 'array', 'list', 'max:20'],
            'activities.*' => ['required', 'array'],
            'activities.*.title' => ['required', 'string', 'min:1', 'max:255'],
            'activities.*.description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'activities.*.simulation_key' => ['sometimes', 'nullable', 'string', 'max:100', 'regex:/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/i'],
            'is_published' => ['sometimes', 'required', 'boolean'],
            'order_index' => ['sometimes', 'nullable', 'integer', 'min:0'],
        ];
    }

    public static function update(): array
    {
        return [
            'topic_id' => ['sometimes', 'required', 'integer', 'min:1'],
            'title' => ['sometimes', 'required', 'string', 'min:2', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'thumbnail' => ['sometimes', 'nullable', 'string', 'max:255'],
            'objectives' => ['sometimes', 'nullable', 'array', 'list', 'max:20'],
            'objectives.*' => ['required', 'string', 'min:1', 'max:500'],
            'theory_content' => ['sometimes', 'nullable', 'array', 'list', 'max:50'],
            'theory_content.*' => ['required', 'array'],
            'theory_content.*.heading' => ['required', 'string', 'min:1', 'max:255'],
            'theory_content.*.body' => ['required', 'string', 'min:1', 'max:20000'],
            'tools_materials' => ['sometimes', 'nullable', 'array', 'list', 'max:30'],
            'tools_materials.*' => ['required', 'string', 'min:1', 'max:255'],
            'activities' => ['sometimes', 'nullable', 'array', 'list', 'max:20'],
            'activities.*' => ['required', 'array'],
            'activities.*.title' => ['required', 'string', 'min:1', 'max:255'],
            'activities.*.description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'activities.*.simulation_key' => ['sometimes', 'nullable', 'string', 'max:100', 'regex:/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/i'],
            'is_published' => ['sometimes', 'required', 'boolean'],
            'order_index' => ['sometimes', 'required', 'integer', 'min:0'],
        ];
    }

    public static function messages(): array
    {
        return [
            'grade_id.integer' => 'Mã khối lớp phải là số nguyên',
            'grade_id.min' => 'Mã khối lớp phải lớn hơn hoặc bằng 1',
            'topic_id.required' => 'Chủ đề là bắt buộc',
            'topic_id.integer' => 'Mã chủ đề phải là số nguyên',
            'topic_id.min' => 'Mã chủ đề phải lớn hơn hoặc bằng 1',
            'title.required' => 'Tiêu đề bài học là bắt buộc',
            'title.string' => 'Tiêu đề bài học phải là chuỗi ký tự',
            'title.min' => 'Tiêu đề bài học phải có ít nhất 2 ký tự',
            'title.max' => 'Tiêu đề bài học không được vượt quá 255 ký tự',
            'description.string' => 'Mô tả bài học phải là chuỗi ký tự',
            'description.max' => 'Mô tả bài học không được vượt quá 2000 ký tự',
            'thumbnail.string' => 'Ảnh đại diện phải là chuỗi ký tự',
            'thumbnail.max' => 'Ảnh đại diện không được vượt quá 255 ký tự',
            'objectives.array' => 'Mục tiêu bài học phải là mảng',
            'objectives.list' => 'Mục tiêu bài học phải là danh sách hợp lệ',
            'objectives.max' => 'Mục tiêu bài học không được vượt quá 20 mục',
            'objectives.*.required' => 'Mục tiêu bài học không được để trống',
            'objectives.*.string' => 'Mục tiêu bài học phải là chuỗi ký tự',
            'objectives.*.min' => 'Mục tiêu bài học không được để trống',
            'objectives.*.max' => 'Mỗi mục tiêu bài học không được vượt quá 500 ký tự',
            'theory_content.array' => 'Nội dung lý thuyết phải là mảng',
            'theory_content.list' => 'Nội dung lý thuyết phải là danh sách hợp lệ',
            'theory_content.max' => 'Nội dung lý thuyết không được vượt quá 50 mục',
            'theory_content.*.required' => 'Mục nội dung lý thuyết không được để trống',
            'theory_content.*.array' => 'Mỗi mục nội dung lý thuyết phải là đối tượng hợp lệ',
            'theory_content.*.heading.required' => 'Tiêu đề mục lý thuyết là bắt buộc',
            'theory_content.*.heading.string' => 'Tiêu đề mục lý thuyết phải là chuỗi ký tự',
            'theory_content.*.heading.min' => 'Tiêu đề mục lý thuyết không được để trống',
            'theory_content.*.heading.max' => 'Tiêu đề mục lý thuyết không được vượt quá 255 ký tự',
            'theory_content.*.body.required' => 'Nội dung mục lý thuyết là bắt buộc',
            'theory_content.*.body.string' => 'Nội dung mục lý thuyết phải là chuỗi ký tự',
            'theory_content.*.body.min' => 'Nội dung mục lý thuyết không được để trống',
            'theory_content.*.body.max' => 'Nội dung mục lý thuyết không được vượt quá 20000 ký tự',
            'tools_materials.array' => 'Danh sách dụng cụ, vật liệu phải là mảng',
            'tools_materials.list' => 'Danh sách dụng cụ, vật liệu phải là danh sách hợp lệ',
            'tools_materials.max' => 'Danh sách dụng cụ, vật liệu không được vượt quá 30 mục',
            'tools_materials.*.required' => 'Tên dụng cụ, vật liệu không được để trống',
            'tools_materials.*.string' => 'Tên dụng cụ, vật liệu phải là chuỗi ký tự',
            'tools_materials.*.min' => 'Tên dụng cụ, vật liệu không được để trống',
            'tools_materials.*.max' => 'Tên dụng cụ, vật liệu không được vượt quá 255 ký tự',
            'activities.array' => 'Danh sách hoạt động thực hành phải là mảng',
            'activities.list' => 'Danh sách hoạt động thực hành phải là danh sách hợp lệ',
            'activities.max' => 'Danh sách hoạt động thực hành không được vượt quá 20 mục',
            'activities.*.required' => 'Hoạt động thực hành không được để trống',
            'activities.*.array' => 'Mỗi hoạt động thực hành phải là đối tượng hợp lệ',
            'activities.*.title.required' => 'Tên hoạt động thực hành là bắt buộc',
            'activities.*.title.string' => 'Tên hoạt động thực hành phải là chuỗi ký tự',
            'activities.*.title.min' => 'Tên hoạt động thực hành không được để trống',
            'activities.*.title.max' => 'Tên hoạt động thực hành không được vượt quá 255 ký tự',
            'activities.*.description.string' => 'Mô tả hoạt động thực hành phải là chuỗi ký tự',
            'activities.*.description.max' => 'Mô tả hoạt động thực hành không được vượt quá 2000 ký tự',
            'activities.*.simulation_key.string' => 'Mã mô phỏng phải là chuỗi ký tự',
            'activities.*.simulation_key.max' => 'Mã mô phỏng không được vượt quá 100 ký tự',
            'activities.*.simulation_key.regex' => 'Mã mô phỏng chỉ được chứa chữ cái, chữ số, dấu gạch ngang và gạch dưới',
            'is_published.required' => 'Trạng thái xuất bản không được để trống',
            'is_published.boolean' => 'Trạng thái xuất bản phải là giá trị đúng hoặc sai',
            'is_published.in' => 'Trạng thái xuất bản phải là true, false, 1 hoặc 0',
            'order_index.required' => 'Thứ tự hiển thị không được để trống',
            'order_index.integer' => 'Thứ tự hiển thị phải là số nguyên',
            'order_index.min' => 'Thứ tự hiển thị phải lớn hơn hoặc bằng 0',
            'search.string' => 'Từ khóa tìm kiếm phải là chuỗi ký tự',
            'search.max' => 'Từ khóa tìm kiếm không được vượt quá 100 ký tự',
        ];
    }
}
