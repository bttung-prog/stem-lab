<?php

namespace App\Middlewares;

use App\Constants\AuthMessages;
use App\Utils\ApiException;
use App\Utils\JwtHelper;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class OptionalAuthentication
{
    public function handle(Request $request, Closure $next): Response
    {
        $authHeader = $request->header('Authorization');

        if ($authHeader === null || (is_string($authHeader) && trim($authHeader) === '')) {
            return $next($request);
        }

        if (! is_string($authHeader) || ! preg_match('/\ABearer\s+(\S+)\z/i', trim($authHeader), $matches)) {
            throw new ApiException(401, AuthMessages::UNAUTHORIZED);
        }

        $claims = JwtHelper::verifyAccessToken($matches[1]);
        $request->setUserResolver(static fn () => $claims);

        return $next($request);
    }
}
