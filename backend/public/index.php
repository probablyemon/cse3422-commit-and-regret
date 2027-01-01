<?php
/**
 * Front controller. Local run, from the repository root:
 *   php -S 127.0.0.1:8000 -t frontend backend/public/index.php
 * Requests under /api are handled here; everything else is a frontend file.
 */
declare(strict_types=1);

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if ($path !== '/api' && !str_starts_with($path, '/api/')) {
    if (PHP_SAPI === 'cli-server') {
        return false;
    }
    http_response_code(404);
    return true;
}

ini_set('display_errors', '0');
header_remove('X-Powered-By');
require dirname(__DIR__) . '/app/bootstrap.php';

try {
    $method = $_SERVER['REQUEST_METHOD'];
    $route = substr($path, 4) ?: '/';
    $allowed = false;
    foreach (require dirname(__DIR__) . '/app/routes.php' as [$verb, $pattern, $handler]) {
        if (!preg_match($pattern, $route, $match)) {
            continue;
        }
        if ($verb !== $method) {
            $allowed = true;
            continue;
        }
        Session::start();
        Guard::csrf($method);
        [$status, $data] = $handler(...array_map('intval', array_slice($match, 1)));
        Http::send($status, $data);
        return true;
    }
    throw $allowed ? new ApiException(405, 'Method not allowed.') : new ApiException(404, 'Unknown route.');
} catch (ApiException $e) {
    Http::error($e->status, $e->getMessage(), $e->fields);
} catch (Throwable $e) {
    // Details go to the server log only. The message and location never include request data.
    error_log(sprintf('[api] %s in %s:%d: %s', $e::class, $e->getFile(), $e->getLine(), $e->getCode()));
    Http::error(500, 'Something went wrong on the server.');
}
return true;
