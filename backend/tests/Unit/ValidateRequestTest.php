<?php

namespace Tests\Unit;

use App\Middlewares\ValidateRequest;
use App\Utils\ApiException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

final class ValidateRequestTest extends TestCase
{
    public function test_it_validates_and_replaces_body_input(): void
    {
        $request = Request::create('/test', 'POST', [
            'email' => 'user@example.com',
            'ignored' => 'value',
        ]);

        $response = (new ValidateRequest())->handle(
            $request,
            static fn(Request $request): Response => response()->json($request->all()),
            ValidateRequestRules::class,
            'rules',
        );

        $this->assertInstanceOf(JsonResponse::class, $response);
        $this->assertSame([
            'email' => 'user@example.com',
        ], $response->getData(true));
    }

    public function test_it_validates_and_replaces_query_input(): void
    {
        $request = Request::create('/test?email=user@example.com&ignored=value');

        $response = (new ValidateRequest())->handle(
            $request,
            static fn(Request $request): Response => response()->json($request->query()),
            ValidateRequestRules::class,
            'rules',
            'query',
        );

        $this->assertInstanceOf(JsonResponse::class, $response);
        $this->assertSame([
            'email' => 'user@example.com',
        ], $response->getData(true));
    }

    public function test_it_throws_an_api_exception_when_validation_fails(): void
    {
        $request = Request::create('/test', 'POST', ['email' => 'invalid']);

        try {
            (new ValidateRequest())->handle(
                $request,
                static fn(): Response => response()->noContent(),
                ValidateRequestRules::class,
                'rules',
            );

            $this->fail('Expected validation to fail.');
        } catch (ApiException $exception) {
            $this->assertSame(422, $exception->statusCode);
            $this->assertSame([
                'email' => ['The email field must be a valid email address.'],
            ], $exception->errors);
        }
    }
}

final class ValidateRequestRules
{
    public static function rules(): array
    {
        return [
            'email' => ['required', 'email'],
        ];
    }
}
