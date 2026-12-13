<?php

namespace App\Utils;

use Exception;

class ApiException extends Exception
{
    public function __construct(
        public int $statusCode,
        string $message,
        public array $errors = [],
        ?\Throwable $previous = null
    ) {
        parent::__construct($message, $statusCode, $previous);
    }
}
