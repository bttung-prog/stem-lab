<?php

return [
    'access_secret' => env('JWT_ACCESS_SECRET'),
    'refresh_secret' => env('JWT_REFRESH_SECRET'),
    'access_ttl' => (int) env('JWT_ACCESS_TTL', 900),
    'refresh_ttl' => (int) env('JWT_REFRESH_TTL', 604800),
    'issuer' => env('JWT_ISSUER', env('APP_URL', 'http://localhost')),
];
