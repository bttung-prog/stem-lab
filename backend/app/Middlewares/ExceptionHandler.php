<?php

namespace App\Middlewares;

use App\Constants\CommonMessages;
use App\Utils\ApiException;
use App\Utils\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

final class ExceptionHandler
{
    public static function handle(Throwable $err, Request $request): JsonResponse
    {
        $statusCode = match (true) {
            $err instanceof ApiException => $err->statusCode,
            $err instanceof HttpExceptionInterface => $err->getStatusCode(),
            default => 500,
        };

        $logLevel = $statusCode >= 500 ? 'error' : 'warning';

        $context = [
            'statusCode' => $statusCode,
            'method' => $request->method(),
            'path' => '/' . ltrim($request->path(), '/'),
            'message' => $err->getMessage(),
        ];

        if ($err instanceof ApiException && !empty($err->errors)) {
            $context['errors'] = $err->errors;
        }

        if ($statusCode >= 500) {
            $context['stack'] = $err->getTraceAsString();
        }

        Log::log($logLevel, 'HTTP request failed', $context);

        if ($err instanceof ApiException) {
            return ApiResponse::error(
                message: $err->getMessage(),
                errors: $err->errors,
                statusCode: $err->statusCode,
            );
        }

        if ($err instanceof HttpExceptionInterface) {
            return ApiResponse::error(
                message: $err->getMessage() !== '' ? $err->getMessage() : CommonMessages::ERROR,
                errors: [],
                statusCode: $statusCode,
            );
        }

        return ApiResponse::error(
            message: CommonMessages::SERVER_ERROR,
            errors: [],
            statusCode: 500,
        );
    }
}
