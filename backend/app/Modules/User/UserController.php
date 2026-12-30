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

    public function getAll(Request $request): JsonResponse
    {
        $rawSearch = $request->query('search');
        $search = is_string($rawSearch) && trim($rawSearch) !== '' ? trim($rawSearch) : null;

        $rawRole = $request->query('role');
        $role = is_string($rawRole) && $rawRole !== '' ? $rawRole : null;

        $rawStatus = $request->query('status');
        $status = is_string($rawStatus) && $rawStatus !== '' ? $rawStatus : null;

        $rawPage = $request->query('page');
        $page = $rawPage !== null && $rawPage !== '' ? (int) $rawPage : 1;

        $rawPerPage = $request->query('per_page');
        $perPage = $rawPerPage !== null && $rawPerPage !== '' ? (int) $rawPerPage : UserService::DEFAULT_PER_PAGE;

        $result = $this->userService->getAll(
            search: $search,
            role: $role,
            status: $status,
            page: $page,
            perPage: $perPage,
        );

        return ApiResponse::success(
            data: $result['data'],
            message: UserMessages::GET_LIST_SUCCESS,
            meta: $result['meta'],
        );
    }

    public function getById(int $id): JsonResponse
    {
        $user = $this->userService->getDetailById($id);

        return ApiResponse::success(
            data: $user,
            message: UserMessages::GET_DETAIL_SUCCESS,
        );
    }

    public function createAdmin(Request $request): JsonResponse
    {
        $user = $this->userService->createAdmin(
            username: (string) $request->input('username'),
            email: (string) $request->input('email'),
            password: (string) $request->input('password'),
            fullname: (string) $request->input('fullname'),
        );

        return ApiResponse::created(
            data: $user,
            message: UserMessages::CREATE_ADMIN_SUCCESS,
        );
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $user = $this->userService->updateStatus(
            userId: $id,
            status: (string) $request->input('status'),
        );

        return ApiResponse::success(
            data: $user,
            message: UserMessages::UPDATE_STATUS_SUCCESS,
        );
    }
}
