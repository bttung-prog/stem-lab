#!/usr/bin/env bash
set -e

# Render injects PORT (default 10000); update Apache to listen on it
PORT="${PORT:-80}"
sed -i "s/Listen 80/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -i "s/:80/:${PORT}/g" /etc/apache2/sites-available/000-default.conf

# Cache config/routes, run database migrations and seeders
php artisan config:cache
php artisan route:cache
php artisan migrate --force
php artisan db:seed --force

exec apache2-foreground
