<?php

namespace Tests\Unit;

use App\Utils\ApiException;
use App\Utils\SlugHelper;
use Tests\TestCase;

class SlugHelperTest extends TestCase
{
    public function test_it_generates_slug_from_vietnamese_and_trimmed_text(): void
    {
        $this->assertSame('lop-6', SlugHelper::generate('Lớp 6', 'Invalid'));
        $this->assertSame(
            'chat-va-su-bien-doi-cua-chat',
            SlugHelper::generate('  Chất và sự biến đổi của chất  ', 'Invalid')
        );
    }

    public function test_it_throws_422_when_slug_is_empty(): void
    {
        $this->expectException(ApiException::class);
        $this->expectExceptionCode(422);
        $this->expectExceptionMessage('Tên không hợp lệ');

        SlugHelper::generate('!!!', 'Tên không hợp lệ');
    }
}
