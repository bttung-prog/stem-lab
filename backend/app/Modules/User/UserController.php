<?php

namespace App\Modules\User;

use App\Constants\UserMessages;
use App\Utils\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class UserController
{
    public function __construct(
        private readonly UserService $userService,
    ) {}

    public function getMe(Request $request): JsonResponse
    {
        $userId = (int) $request->user()->sub;
        $user = $this->userService->getById($userId);

        return ApiResponse::success(
            data: $user,
            message: UserMessages::GET_PROFILE_SUCCESS,
        );
    }

    public function updateMe(Request $request): JsonResponse
    {
        $userId = (int) $request->user()->sub;
        $user = $this->userService->updateFullname(
            userId: $userId,
            fullname: $request->input('fullname'),
        );

        return ApiResponse::success(
            data: $user,
            message: UserMessages::UPDATE_PROFILE_SUCCESS,
        );
    }
}
