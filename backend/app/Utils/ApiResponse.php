<?php

namespace App\Utils;

use App\Constants\CommonMessages;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

final class ApiResponse
{
    public static function success(
        mixed $data = null,
        string $message = CommonMessages::SUCCESS,
        int $statusCode = 200,
        array $meta = []
    ): JsonResponse {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
            'meta' => $meta,
        ], $statusCode);
    }

    public static function created(
        mixed $data = null,
        string $message = CommonMessages::CREATED
    ): JsonResponse {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
        ], 201);
    }

    public static function noContent(): Response
    {
        return response()->noContent();
    }

    public static function error(
        string $message = CommonMessages::SERVER_ERROR,
        array $errors = [],
        int $statusCode = 500
    ): JsonResponse {
        return response()->json([
            'success' => false,
            'message' => $message,
            'errors' => $errors,
        ], $statusCode);
    }
}
