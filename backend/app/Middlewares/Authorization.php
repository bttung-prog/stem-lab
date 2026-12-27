<?php

namespace App\Middlewares;

use App\Constants\AuthMessages;
use App\Constants\CommonMessages;
use App\Utils\ApiException;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class Authorization
{
    public function handle(Request $request, Closure $next, string ...$allowedRoles): Response
    {
        $user = $request->user();

        if ($user === null) {
            throw new ApiException(401, AuthMessages::UNAUTHORIZED);
        }

        if (! isset($user->role) || ! in_array($user->role, $allowedRoles, true)) {
            throw new ApiException(403, CommonMessages::FORBIDDEN_DEFAULT);
        }

        return $next($request);
    }
}
