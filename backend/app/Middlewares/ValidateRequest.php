<?php

namespace App\Middlewares;

use App\Constants\CommonMessages;
use App\Utils\ApiException;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use LogicException;
use Symfony\Component\HttpFoundation\Response;

final class ValidateRequest
{
    public function handle(
        Request $request,
        Closure $next,
        string $rulesClass,
        string $action,
        string $source = 'body',
    ): Response {
        $data = match ($source) {
            'body' => $request->all(),
            'query' => $request->query(),
            'params' => $request->route()?->parameters() ?? [],
            default => throw new LogicException("Unsupported validation source: {$source}"),
        };

        if (! is_callable([$rulesClass, $action])) {
            throw new LogicException("Validation rules must be defined by {$rulesClass}::{$action}().");
        }

        $messages = is_callable([$rulesClass, 'messages']) ? $rulesClass::messages() : [];
        $validator = Validator::make($data, $rulesClass::$action(), $messages);

        if ($validator->fails()) {
            throw new ApiException(
                statusCode: 422,
                message: CommonMessages::VALIDATION_ERROR,
                errors: $validator->errors()->toArray(),
            );
        }

        $validated = $validator->validated();

        if ($source === 'body') {
            $request->replace($validated);
        } elseif ($source === 'query') {
            $request->query->replace($validated);
        } elseif ($source === 'params') {
            foreach ($validated as $key => $value) {
                $request->route()?->setParameter($key, $value);
            }
        }

        return $next($request);
    }
}
