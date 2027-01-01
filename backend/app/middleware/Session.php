<?php
declare(strict_types=1);

final class Session
{
    private const IDLE_LIMIT = 7200;

    public static function start(): void
    {
        $secure = Env::get('APP_ENV') === 'production' || !empty($_SERVER['HTTPS']);
        session_start([
            'name' => 'sikkha_session',
            'cookie_httponly' => true,
            'cookie_samesite' => 'Lax',
            'cookie_secure' => $secure,
            'cookie_path' => '/',
            'use_strict_mode' => true,
            'use_only_cookies' => true,
            'gc_maxlifetime' => self::IDLE_LIMIT,
        ]);
        if (isset($_SESSION['seen']) && time() - $_SESSION['seen'] > self::IDLE_LIMIT) {
            self::reset();
        }
        $_SESSION['seen'] = time();
        $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
    }

    public static function csrfToken(): string
    {
        return $_SESSION['csrf'];
    }

    /** New session ID and CSRF token, which prevents session fixation. */
    public static function signIn(int $userId, int $authVersion): void
    {
        self::reset();
        $_SESSION['uid'] = $userId;
        $_SESSION['ver'] = $authVersion;
    }

    public static function reset(): void
    {
        session_regenerate_id(true);
        $_SESSION = ['seen' => time(), 'csrf' => bin2hex(random_bytes(32))];
    }
}
