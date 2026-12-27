<?php

namespace App\Utils;

use App\Constants\AuthMessages;
use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

class GoogleTokenVerifier
{
    private const JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

    private const JWKS_CACHE_KEY = 'google_oauth_jwks';

    private const JWKS_CACHE_TTL_SECONDS = 3600;

    private const VALID_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

    /**
     * @return array{google_id: string, email: string, fullname: string}
     */
    public function verify(string $idToken): array
    {
        $clientId = (string) config('services.google.client_id');
        if (empty($clientId)) {
            throw new ApiException(500, AuthMessages::GOOGLE_LOGIN_NOT_CONFIGURED);
        }

        try {
            $keys = $this->getGooglePublicKeys();
            $payload = JWT::decode($idToken, $keys);
        } catch (Throwable) {
            // Retry once with fresh JWKS in case Google rotated keys
            try {
                Cache::forget(self::JWKS_CACHE_KEY);
                $keys = $this->getGooglePublicKeys();
                $payload = JWT::decode($idToken, $keys);
            } catch (Throwable) {
                throw new ApiException(401, AuthMessages::GOOGLE_LOGIN_INVALID_TOKEN);
            }
        }

        $issuer = $payload->iss ?? null;
        $audience = $payload->aud ?? null;
        $sub = $payload->sub ?? null;
        $email = $payload->email ?? null;
        $emailVerified = $payload->email_verified ?? false;

        if (
            ! in_array($issuer, self::VALID_ISSUERS, true)
            || $audience !== $clientId
            || empty($sub)
            || empty($email)
        ) {
            throw new ApiException(401, AuthMessages::GOOGLE_LOGIN_INVALID_TOKEN);
        }

        if ($emailVerified !== true && $emailVerified !== 'true') {
            throw new ApiException(403, AuthMessages::GOOGLE_EMAIL_NOT_VERIFIED);
        }

        $fullname = trim((string) ($payload->name ?? ''));
        if (mb_strlen($fullname) < 3) {
            $fullname = explode('@', (string) $email)[0] ?: 'Google User';
        }

        return [
            'google_id' => (string) $sub,
            'email' => strtolower(trim((string) $email)),
            'fullname' => $fullname,
        ];
    }

    /**
     * Fetch and cache Google's public keys (JWKS) used to verify Google ID token signatures.
     */
    private function getGooglePublicKeys(): array
    {
        $jwks = Cache::remember(self::JWKS_CACHE_KEY, self::JWKS_CACHE_TTL_SECONDS, function () {
            // Force IPv4 to avoid slow IPv6 DNS/connection fallback delays in cURL
            $options = defined('CURLOPT_IPRESOLVE')
                ? ['curl' => [CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4]]
                : [];

            $response = Http::timeout(5)->withOptions($options)->get(self::JWKS_URL);

            if (! $response->successful() || ! is_array($response->json())) {
                throw new ApiException(502, AuthMessages::GOOGLE_LOGIN_INVALID_TOKEN);
            }

            return $response->json();
        });

        return JWK::parseKeySet($jwks);
    }
}
