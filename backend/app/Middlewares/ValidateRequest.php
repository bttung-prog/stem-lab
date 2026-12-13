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
        string $source = 'body',
    ): Response {
        $data = match ($source) {
            'body' => $request->all(),
            'query' => $request->query(),
            default => throw new LogicException("Unsupported validation source: {$source}"),
        };

        if (!is_callable([$rulesClass, 'rules'])) {
            throw new LogicException("Validation rules must be defined by {$rulesClass}::rules().");
        }

        $messages = is_callable([$rulesClass, 'messages']) ? $rulesClass::messages() : [];
        $validator = Validator::make($data, $rulesClass::rules(), $messages);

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
        } else {
            $request->query->replace($validated);
        }

        return $next($request);
    }
}