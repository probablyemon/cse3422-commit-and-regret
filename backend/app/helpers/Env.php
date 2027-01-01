<?php
declare(strict_types=1);

final class Env
{
    private static array $file = [];

    public static function load(string $path): void
    {
        if (!is_file($path)) {
            return;
        }
        foreach (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
            if (str_starts_with(ltrim($line), '#') || !str_contains($line, '=')) {
                continue;
            }
            [$key, $value] = explode('=', $line, 2);
            self::$file[trim($key)] = trim($value);
        }
    }

    /** Real environment variables win over the .env file. */
    public static function get(string $key, string $default = ''): string
    {
        $value = getenv($key);
        return $value !== false ? $value : (self::$file[$key] ?? $default);
    }
}
