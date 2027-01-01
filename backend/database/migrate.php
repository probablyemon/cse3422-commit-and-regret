<?php
/** Creates the database if needed and applies new files from migrations/ in order. */
declare(strict_types=1);
require dirname(__DIR__) . '/app/bootstrap.php';

$name = Database::name();
try {
    $db = Database::connect($name);
} catch (PDOException) {
    Database::connect(null)->exec("CREATE DATABASE `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci");
    $db = Database::connect($name);
}
$db->exec('CREATE TABLE IF NOT EXISTS schema_migrations (
    filename VARCHAR(190) NOT NULL PRIMARY KEY, applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)');
$applied = $db->query('SELECT filename FROM schema_migrations')->fetchAll(PDO::FETCH_COLUMN);

foreach (glob(__DIR__ . '/migrations/*.sql') as $file) {
    if (in_array(basename($file), $applied, true)) {
        continue;
    }
    // Statements end with a semicolon at the end of a line.
    foreach (preg_split('/;\s*$/m', file_get_contents($file), -1, PREG_SPLIT_NO_EMPTY) as $sql) {
        if (trim($sql) !== '') {
            $db->exec($sql);
        }
    }
    $db->prepare('INSERT INTO schema_migrations (filename) VALUES (?)')->execute([basename($file)]);
    echo 'Applied ', basename($file), PHP_EOL;
}
echo 'Database is up to date.', PHP_EOL;
