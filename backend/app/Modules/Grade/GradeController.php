<?php

namespace App\Modules\Grade;

use App\Constants\GradeMessages;
use App\Constants\Roles;
use App\Utils\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class GradeController
{
    public function __construct(
        private readonly GradeService $gradeService,
    ) {}

    public function create(Request $request): JsonResponse
    {
        $orderIndex = $request->input('order_index') !== null
            ? (int) $request->input('order_index')
            : null;

        $grade = $this->gradeService->create(
            name: (string) $request->input('name'),
            orderIndex: $orderIndex,
        );

        return ApiResponse::created(
            data: $grade,
            message: GradeMessages::CREATE_SUCCESS,
        );
    }

    public function getAll(Request $request): JsonResponse
    {
        $grades = $this->gradeService->getAll(
            isAdmin: $this->isAdmin($request),
        );

        return ApiResponse::success(
            data: $grades,
            message: GradeMessages::GET_LIST_SUCCESS,
        );
    }

    public function getById(Request $request, int $id): JsonResponse
    {
        $grade = $this->gradeService->getDetailById(
            gradeId: $id,
            isAdmin: $this->isAdmin($request),
        );

        return ApiResponse::success(
            data: $grade,
            message: GradeMessages::GET_DETAIL_SUCCESS,
        );
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $grade = $this->gradeService->update(
            gradeId: $id,
            data: $request->all(),
        );

        return ApiResponse::success(
            data: $grade,
            message: GradeMessages::UPDATE_SUCCESS,
        );
    }

    public function delete(int $id): JsonResponse
    {
        $this->gradeService->delete($id);

        return ApiResponse::success(
            message: GradeMessages::DELETE_SUCCESS,
        );
    }

    private function isAdmin(Request $request): bool
    {
        $user = $request->user();

        return $user !== null && ($user->role ?? null) === Roles::ADMIN;
    }
}
