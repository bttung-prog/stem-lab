<?php

namespace Tests\Unit;

use App\Constants\AuthMessages;
use App\Middlewares\Authentication;
use App\Utils\ApiException;
use App\Utils\JwtHelper;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class AuthMiddlewareTest extends TestCase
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

    public function test_it_rejects_requests_without_a_bearer_token(): void
    {
        $this->expectException(ApiException::class);
        $this->expectExceptionMessage(AuthMessages::UNAUTHORIZED);
        $this->expectExceptionCode(401);

        (new Authentication())->handle(
            Request::create('/'),
            static fn (): Response => response()->noContent(),
        );
    }

    public function test_it_exposes_verified_claims_as_the_request_user(): void
    {
        $token = JwtHelper::generateAccessToken(['sub' => 'user-123']);
        $request = Request::create('/', 'GET', server: [
            'HTTP_AUTHORIZATION' => "Bearer {$token}",
        ]);

        $response = (new Authentication())->handle(
            $request,
            static fn (Request $request): Response => response()->json([
                'sub' => $request->user()->sub,
            ]),
        );

        $this->assertSame(200, $response->getStatusCode());
        $this->assertSame(['sub' => 'user-123'], json_decode($response->getContent(), true));
    }
}