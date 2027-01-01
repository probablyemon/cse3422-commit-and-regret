<?php
declare(strict_types=1);

final class Database
{
    private static ?PDO $pdo = null;

    public static function connection(): PDO
    {
        return self::$pdo ??= self::connect(self::name());
    }

    public static function name(): string
    {
        $name = Env::get('DB_NAME', 'sikkha_setu');
        if (!preg_match('/^[A-Za-z0-9_]+$/', $name)) {
            throw new RuntimeException('DB_NAME may contain only letters, digits and underscores.');
        }
        return $name;
    }

    /** Pass null to connect to the server without choosing a database. */
    public static function connect(?string $database): PDO
    {
        $dsn = sprintf('mysql:host=%s;port=%d;charset=utf8mb4', Env::get('DB_HOST', '127.0.0.1'), (int) Env::get('DB_PORT', '3306'));
        if ($database !== null) {
            $dsn .= ';dbname=' . $database;
        }
        $pdo = new PDO($dsn, Env::get('DB_USER'), Env::get('DB_PASSWORD'), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        $pdo->exec("SET time_zone = '+00:00'");
        return $pdo;
    }
}
