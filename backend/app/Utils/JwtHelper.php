<?php

namespace App\Utils;

use App\Constants\AuthMessages;
use DomainException;
use Firebase\JWT\ExpiredException;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use LogicException;
use stdClass;
use UnexpectedValueException;

final class JwtHelper
{
    private const ALGORITHM = 'HS256';

    public static function generateAccessToken(array $claims): string
    {
        return self::generateToken($claims, 'access');
    }

    public static function generateRefreshToken(array $claims): string
    {
        return self::generateToken($claims, 'refresh');
    }

    public static function verifyAccessToken(string $token): stdClass
    {
        return self::verifyToken($token, 'access');
    }

    public static function verifyRefreshToken(string $token): stdClass
    {
        return self::verifyToken($token, 'refresh');
    }

    private static function generateToken(array $claims, string $type): string
    {
        $now = time();
        $ttl = config("jwt.{$type}_ttl");

        if (! is_int($ttl) || $ttl < 1) {
            throw new LogicException("JWT {$type} TTL must be a positive integer.");
        }

        $payload = array_merge($claims, [
            'iss' => self::issuer(),
            'iat' => $now,
            'exp' => $now + $ttl,
            'jti' => bin2hex(random_bytes(16)),
            'token_type' => $type,
        ]);

        return JWT::encode($payload, self::secret($type), self::ALGORITHM);
    }

    private static function verifyToken(string $token, string $type): stdClass
    {
        $key = new Key(self::secret($type), self::ALGORITHM);

        try {
            $claims = JWT::decode($token, $key);
        } catch (ExpiredException $exception) {
            throw new ApiException(401, self::invalidTokenMessage($type, true), previous: $exception);
        } catch (DomainException|UnexpectedValueException $exception) {
            throw new ApiException(401, self::invalidTokenMessage($type), previous: $exception);
        }

        if (($claims->iss ?? null) !== self::issuer()) {
            throw new ApiException(401, self::invalidTokenMessage($type));
        }

        if (($claims->token_type ?? null) !== $type) {
            throw new ApiException(401, self::invalidTokenMessage($type));
        }

        return $claims;
    }

    private static function invalidTokenMessage(string $type, bool $expired = false): string
    {
        if ($type === 'refresh') {
            return AuthMessages::INVALID_OR_EXPIRED_REFRESH_TOKEN;
        }

        return $expired ? AuthMessages::TOKEN_EXPIRED : AuthMessages::INVALID_ACCESS_TOKEN;
    }

    private static function secret(string $type): string
    {
        $secret = config("jwt.{$type}_secret");

        if (! is_string($secret) || strlen($secret) < 32) {
            throw new LogicException("JWT {$type} secret must be at least 32 characters.");
        }

        return $secret;
    }

    private static function issuer(): string
    {
        $issuer = config('jwt.issuer');

        if (! is_string($issuer) || $issuer === '') {
            throw new LogicException('JWT issuer must be configured.');
        }

        return $issuer;
    }
}
