<?php

namespace Tests\Feature\Lesson;

use App\Constants\Roles;
use App\Modules\Grade\Grade;
use App\Modules\Lesson\Lesson;
use App\Modules\Topic\Topic;
use App\Utils\JwtHelper;
use Database\Seeders\Grade6LessonSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Grade6LessonSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'jwt.access_secret' => str_repeat('a', 64),
            'jwt.refresh_secret' => str_repeat('b', 64),
            'jwt.access_ttl' => 900,
            'jwt.refresh_ttl' => 604800,
            'jwt.issuer' => 'https://example.test',
        ]);
    }

    public function test_seeder_imports_grade6_topics_and_lessons_idempotently_and_matches_api_validation(): void
    {
        $this->seed(Grade6LessonSeeder::class);

        $grade = Grade::where('slug', 'lop-6')->firstOrFail();
        $this->assertSame(2, Topic::where('grade_id', $grade->id)->count());

        $expectedSlugs = [
            'khtn6-phep-do',
            'khtn6-chuyen-the',
            'khtn6-luc-nang-luong',
            'khtn6-oxygen-khong-khi',
            'khtn6-hoa-tan-tach-chat',
            'khtn6-kinh-hien-vi',
            'khtn6-quan-sat-te-bao',
            'khtn6-vi-khuan-nguyen-sinh',
            'toan6-tinh-doi-xung',
            'toan6-xac-suat-thuc-nghiem',
        ];

        $lessons = Lesson::orderBy('id')->get();
        $this->assertCount(10, $lessons);
        $this->assertEqualsCanonicalizing($expectedSlugs, $lessons->pluck('slug')->all());

        foreach ($lessons as $lesson) {
            $this->assertTrue($lesson->is_published);
            $this->assertNotEmpty($lesson->objectives);
            $this->assertNotEmpty($lesson->tools_materials);
            $this->assertNotEmpty($lesson->theory_content);
            $this->assertNotEmpty($lesson->activities);

            foreach ($lesson->activities as $activity) {
                $this->assertSame($lesson->slug, $activity['simulation_key']);
            }
        }

        // Tamper one lesson and re-seed to verify updateOrCreate refreshes content without duplicates
        $target = Lesson::where('slug', 'khtn6-hoa-tan-tach-chat')->firstOrFail();
        $target->update(['title' => 'Tạm đổi tiêu đề', 'theory_content' => null]);

        $this->seed(Grade6LessonSeeder::class);

        $this->assertSame(2, Topic::where('grade_id', $grade->id)->count());
        $this->assertSame(10, Lesson::count());

        $target->refresh();
        $this->assertSame('Hòa tan chất rắn & tách chất khỏi hỗn hợp', $target->title);
        $this->assertCount(3, $target->theory_content);
        $this->assertSame('concept', $target->theory_content[0]['type']);
        $this->assertSame('formula', $target->theory_content[1]['type']);
        $this->assertSame('pitfall', $target->theory_content[2]['type']);

        // Public detail API serves rich theory_content cleanly
        $this->getJson('/api/v1/lessons/slug/khtn6-hoa-tan-tach-chat')
            ->assertOk()
            ->assertJsonPath('data.slug', 'khtn6-hoa-tan-tach-chat')
            ->assertJsonPath('data.theory_content.1.type', 'formula')
            ->assertJsonPath('data.activities.0.simulation_key', 'khtn6-hoa-tan-tach-chat');

        // Admin PATCH API accepts seeded rich theory_content and preserves seeded slugs when title/name is unchanged
        $adminToken = JwtHelper::generateAccessToken([
            'sub' => 1,
            'role' => Roles::ADMIN,
        ]);

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/v1/lessons/{$target->id}", [
                'title' => $target->title,
                'theory_content' => $target->theory_content,
            ])
            ->assertOk()
            ->assertJsonPath('data.slug', 'khtn6-hoa-tan-tach-chat')
            ->assertJsonPath('data.theory_content', $target->theory_content);

        $khtnTopic = Topic::where('grade_id', $grade->id)->where('slug', 'khtn')->firstOrFail();

        $this->withHeader('Authorization', "Bearer {$adminToken}")
            ->patchJson("/api/v1/topics/{$khtnTopic->id}", [
                'name' => $khtnTopic->name,
                'description' => 'Mô tả cập nhật mới',
            ])
            ->assertOk()
            ->assertJsonPath('data.slug', 'khtn')
            ->assertJsonPath('data.description', 'Mô tả cập nhật mới');
    }
}
