<?php

namespace Tests\Unit;

use App\Utils\ApiException;
use App\Utils\JwtHelper;
use Tests\TestCase;

class JwtHelperTest extends TestCase
{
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

    public function test_it_generates_and_verifies_access_and_refresh_tokens(): void
    {
        $accessToken = JwtHelper::generateAccessToken(['sub' => 'user-123']);
        $refreshToken = JwtHelper::generateRefreshToken(['sub' => 'user-123']);

        $accessClaims = JwtHelper::verifyAccessToken($accessToken);
        $refreshClaims = JwtHelper::verifyRefreshToken($refreshToken);

        $this->assertSame('user-123', $accessClaims->sub);
        $this->assertSame('access', $accessClaims->token_type);
        $this->assertSame('user-123', $refreshClaims->sub);
        $this->assertSame('refresh', $refreshClaims->token_type);
    }

    public function test_it_rejects_a_token_verified_for_the_wrong_purpose(): void
    {
        $accessToken = JwtHelper::generateAccessToken(['sub' => 'user-123']);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(401);

        JwtHelper::verifyRefreshToken($accessToken);
    }

}
