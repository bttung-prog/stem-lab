# STEM Lab API

Laravel backend API for the STEM Lab project. The frontend is maintained separately.

## Requirements

- PHP 8.3+
- Composer

## Setup

```bash
composer run setup
```

## Run

```bash
composer run dev
```

The API health endpoint is `GET /api/health`. Laravel's framework health check is available at `GET /up`.

## Tests

```bash
php artisan test
```
