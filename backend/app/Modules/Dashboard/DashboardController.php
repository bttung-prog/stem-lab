<?php

namespace App\Modules\Dashboard;

use App\Constants\DashboardMessages;
use App\Utils\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class DashboardController
{
    public function __construct(
        private readonly DashboardService $dashboardService,
    ) {}

    public function getDashboard(Request $request): JsonResponse
    {
        $rawDays = $request->query('days');
        $days = $rawDays !== null && $rawDays !== ''
            ? (int) $rawDays
            : DashboardService::DEFAULT_DAYS;

        $data = $this->dashboardService->getDashboard($days);

        return ApiResponse::success(
            data: $data,
            message: DashboardMessages::GET_DASHBOARD_SUCCESS,
        );
    }
}
