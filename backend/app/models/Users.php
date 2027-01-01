<?php
declare(strict_types=1);

final class Users
{
    private const SELECT = 'SELECT u.id, u.name, u.email, u.password_hash, u.is_active, u.auth_version, u.created_at,
            r.name AS role, p.university, p.department, p.study_year
        FROM users u
        JOIN roles r ON r.id = u.role_id
        LEFT JOIN student_profiles p ON p.user_id = u.id';

    public static function findById(int $id): ?array
    {
        return self::one(self::SELECT . ' WHERE u.id = ?', [$id]);
    }

    public static function findByEmail(string $email): ?array
    {
        return self::one(self::SELECT . ' WHERE u.email = ?', [$email]);
    }

    public static function students(): array
    {
        return Database::connection()->query(self::SELECT . " WHERE r.name = 'student' ORDER BY u.id")->fetchAll();
    }

    /** Creates the account and, for students, its profile, in one transaction. */
    public static function create(string $role, string $name, string $email, string $password, string $university = ''): int
    {
        $db = Database::connection();
        $db->beginTransaction();
        try {
            $insert = $db->prepare('INSERT INTO users (role_id, name, email, password_hash)
                SELECT id, ?, ?, ? FROM roles WHERE name = ?');
            $insert->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT), $role]);
            if ($insert->rowCount() !== 1) {
                throw new RuntimeException('Roles are missing. Run database/seed.php.');
            }
            $id = (int) $db->lastInsertId();
            if ($role === 'student') {
                $db->prepare('INSERT INTO student_profiles (user_id, university) VALUES (?, ?)')->execute([$id, $university]);
            }
            $db->commit();
            return $id;
        } catch (Throwable $e) {
            $db->rollBack();
            throw $e;
        }
    }

    public static function setPassword(int $id, string $password): void
    {
        Database::connection()->prepare('UPDATE users SET password_hash = ?, auth_version = auth_version + 1 WHERE id = ?')
            ->execute([password_hash($password, PASSWORD_DEFAULT), $id]);
    }

    public static function setActive(int $id, bool $active): void
    {
        // Signing the account out everywhere, so that reactivating does not revive old sessions.
        Database::connection()->prepare('UPDATE users SET is_active = ?, auth_version = auth_version + 1 WHERE id = ?')
            ->execute([(int) $active, $id]);
    }

    public static function recordLogin(int $id): void
    {
        Database::connection()->prepare('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?')->execute([$id]);
    }

    /** The only user fields that are ever sent to a browser. IDs are strings, as the frontend expects. */
    public static function publicView(array $user): array
    {
        return [
            'id' => (string) $user['id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'role' => $user['role'],
            'university' => $user['university'] ?? '',
        ];
    }

    private static function one(string $sql, array $params): ?array
    {
        $statement = Database::connection()->prepare($sql);
        $statement->execute($params);
        return $statement->fetch() ?: null;
    }
}
