<?php
/** Adds the roles and the first accounts. Existing accounts are never changed. */
declare(strict_types=1);
require dirname(__DIR__) . '/app/bootstrap.php';

Database::connection()->exec(file_get_contents(__DIR__ . '/seeders/001_roles.sql'));

foreach (['admin' => 'Preview Administrator', 'student' => 'Student Preview'] as $role => $name) {
    $prefix = 'SEED_' . strtoupper($role);
    $email = mb_strtolower(Env::get($prefix . '_EMAIL'));
    $password = Env::get($prefix . '_PASSWORD');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8 || strlen($password) > 72) {
        echo "Skipped $role: set {$prefix}_EMAIL and {$prefix}_PASSWORD (8 to 72 characters).", PHP_EOL;
        continue;
    }
    if (Users::findByEmail($email)) {
        echo "Kept the existing $role account.", PHP_EOL;
        continue;
    }
    Users::create($role, $name, $email, $password);
    echo "Created the $role account.", PHP_EOL;
}
