<?php

namespace App\Middlewares;

use App\Constants\AuthMessages;
use App\Utils\ApiException;
use App\Utils\JwtHelper;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class Authentication
{
    public function handle(Request $request, Closure $next): Response
    {
        $authHeader = $request->header('Authorization');

        if (! is_string($authHeader) || ! preg_match('/\ABearer\s+(\S+)\z/i', $authHeader, $matches)) {
            throw new ApiException(401, AuthMessages::UNAUTHORIZED);
        }

        $claims = JwtHelper::verifyAccessToken($matches[1]);
        $request->setUserResolver(static fn () => $claims);

        return $next($request);
    }
}
