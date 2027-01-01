<?php
declare(strict_types=1);

final class Guard
{
    /** Every request that can change data must carry the session's CSRF token. */
    public static function csrf(string $method): void
    {
        if (in_array($method, ['GET', 'HEAD'], true)) {
            return;
        }
        if (!hash_equals(Session::csrfToken(), (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''))) {
            throw new ApiException(403, 'Your page is out of date. Reload and try again.');
        }
    }

    /**
     * The signed-in user as stored now. Role, active state and password changes
     * are read from the database on every request, never from the browser.
     */
    public static function user(): ?array
    {
        if (!isset($_SESSION['uid'])) {
            return null;
        }
        $user = Users::findById((int) $_SESSION['uid']);
        if (!$user || !$user['is_active'] || (int) $user['auth_version'] !== ($_SESSION['ver'] ?? 0)) {
            Session::reset();
            return null;
        }
        return $user;
    }

    public static function signedIn(): array
    {
        return self::user() ?? throw new ApiException(401, 'Please sign in.');
    }

    public static function role(string $role): array
    {
        $user = self::signedIn();
        if ($user['role'] !== $role) {
            throw new ApiException(403, 'You do not have access to this area.');
        }
        return $user;
    }
}
