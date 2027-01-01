<?php
declare(strict_types=1);

final class Http
{
    private const MAX_BODY = 65536;

    public static function send(int $status, array $data): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        header('X-Content-Type-Options: nosniff');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    }

    public static function error(int $status, string $message, array $fields = []): void
    {
        $error = ['message' => $message];
        if ($fields) {
            $error['fields'] = $fields;
        }
        self::send($status, ['error' => $error]);
    }

    /** The decoded JSON object sent by the client, or [] when there is no body. */
    public static function body(): array
    {
        $raw = (string) file_get_contents('php://input', false, null, 0, self::MAX_BODY + 1);
        if ($raw === '') {
            return [];
        }
        if (strlen($raw) > self::MAX_BODY) {
            throw new ApiException(413, 'The request is too large.');
        }
        if (!str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json')) {
            throw new ApiException(415, 'Send the request as JSON.');
        }
        $data = json_decode($raw, true, 16);
        if (!is_array($data)) {
            throw new ApiException(400, 'The request body is not valid JSON.');
        }
        return $data;
    }
}
