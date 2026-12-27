<?php

namespace Tests\Unit;

use App\Constants\AuthMessages;
use App\Constants\Roles;
use App\Middlewares\OptionalAuthentication;
use App\Utils\ApiException;
use App\Utils\JwtHelper;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class OptionalAuthMiddlewareTest extends TestCase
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

    public function test_it_allows_guest_requests_without_authorization_header(): void
    {
        $response = (new OptionalAuthentication)->handle(
            Request::create('/'),
            static fn (Request $request): Response => response()->json([
                'user' => $request->user(),
            ]),
        );

        $this->assertSame(200, $response->getStatusCode());
        $this->assertSame(['user' => null], json_decode($response->getContent(), true));
    }

    public function test_it_allows_guest_requests_with_blank_authorization_header(): void
    {
        $request = Request::create('/', 'GET', server: [
            'HTTP_AUTHORIZATION' => '   ',
        ]);

        $response = (new OptionalAuthentication)->handle(
            $request,
            static fn (Request $request): Response => response()->json([
                'user' => $request->user(),
            ]),
        );

        $this->assertSame(200, $response->getStatusCode());
        $this->assertSame(['user' => null], json_decode($response->getContent(), true));
    }

    public function test_it_exposes_verified_claims_when_valid_bearer_token_is_present(): void
    {
        $token = JwtHelper::generateAccessToken(['sub' => 1, 'role' => Roles::ADMIN]);
        $request = Request::create('/', 'GET', server: [
            'HTTP_AUTHORIZATION' => "Bearer {$token}",
        ]);

        $response = (new OptionalAuthentication)->handle(
            $request,
            static fn (Request $request): Response => response()->json([
                'sub' => $request->user()->sub,
                'role' => $request->user()->role,
            ]),
        );

        $this->assertSame(200, $response->getStatusCode());
        $this->assertSame(['sub' => 1, 'role' => Roles::ADMIN], json_decode($response->getContent(), true));
    }

    public function test_it_rejects_malformed_authorization_header(): void
    {
        $request = Request::create('/', 'GET', server: [
            'HTTP_AUTHORIZATION' => 'Basic abc123',
        ]);

        $this->expectException(ApiException::class);
        $this->expectExceptionMessage(AuthMessages::UNAUTHORIZED);
        $this->expectExceptionCode(401);

        (new OptionalAuthentication)->handle(
            $request,
            static fn (): Response => response()->noContent(),
        );
    }

    public function test_it_rejects_invalid_bearer_token(): void
    {
        $request = Request::create('/', 'GET', server: [
            'HTTP_AUTHORIZATION' => 'Bearer invalid.jwt.token',
        ]);

        $this->expectException(ApiException::class);
        $this->expectExceptionCode(401);

        (new OptionalAuthentication)->handle(
            $request,
            static fn (): Response => response()->noContent(),
        );
    }
}
