<?php
/**
 * End-to-end tests of the API against a real MySQL server.
 * Drops and recreates the database <DB_NAME>_test, starts the built-in server and calls it over HTTP.
 * Run:  php backend/tests/integration.php
 */
declare(strict_types=1);
require dirname(__DIR__) . '/app/bootstrap.php';

$root = dirname(__DIR__, 2);
$testDb = preg_replace('/_test$/', '', Database::name()) . '_test';
$port = (int) Env::get('TEST_PORT', '8765');
$adminPassword = bin2hex(random_bytes(9));
$studentPassword = bin2hex(random_bytes(9));
foreach (['DB_NAME' => $testDb, 'SEED_ADMIN_EMAIL' => 'admin@example.test', 'SEED_ADMIN_PASSWORD' => $adminPassword,
    'SEED_STUDENT_EMAIL' => 'student@example.test', 'SEED_STUDENT_PASSWORD' => $studentPassword] as $key => $value) {
    putenv("$key=$value");
}

Database::connect(null)->exec("DROP DATABASE IF EXISTS `$testDb`");
foreach (['migrate', 'migrate', 'seed', 'seed'] as $script) { // twice: both must be safe to repeat
    passthru(escapeshellarg(PHP_BINARY) . ' ' . escapeshellarg(dirname(__DIR__) . "/database/$script.php"), $code);
    if ($code !== 0) {
        exit("$script.php failed\n");
    }
}

$log = tempnam(sys_get_temp_dir(), 'api');
$server = proc_open([PHP_BINARY, '-S', "127.0.0.1:$port", '-t', "$root/frontend", dirname(__DIR__) . '/public/index.php'],
    [1 => ['file', $log, 'a'], 2 => ['file', $log, 'a']], $pipes, $root);
register_shutdown_function(static function () use ($server): void {
    proc_terminate($server);
});
for ($i = 0; $i < 50 && !@fsockopen('127.0.0.1', $port); $i++) {
    usleep(100000);
}

/** A browser stand-in: keeps its own session cookie and CSRF token. */
final class Client
{
    public string $cookie = '';
    public string $token = '';
    public string $setCookie = '';

    public function __construct(private readonly string $base)
    {
    }

    public function call(string $method, string $path, mixed $body = null, ?string $token = null, string $type = 'application/json'): array
    {
        $headers = [];
        if ($this->cookie !== '') {
            $headers[] = 'Cookie: ' . $this->cookie;
        }
        if ($method !== 'GET') {
            $headers[] = 'X-CSRF-Token: ' . ($token ?? $this->token);
        }
        if ($body !== null) {
            $headers[] = "Content-Type: $type";
        }
        $context = stream_context_create(['http' => [
            'method' => $method, 'header' => implode("\r\n", $headers), 'ignore_errors' => true, 'timeout' => 20,
            'content' => $body === null ? '' : (is_string($body) ? $body : json_encode($body)),
        ]]);
        $raw = (string) file_get_contents($this->base . $path, false, $context);
        $response = $http_response_header ?? [];
        preg_match('#^HTTP/\S+ (\d+)#', $response[0] ?? '', $m);
        foreach ($response as $line) {
            if (preg_match('/^Set-Cookie:\s*((sikkha_session=[^;]*).*)$/i', $line, $c)) {
                [$this->setCookie, $this->cookie] = [$c[1], $c[2]];
            }
        }
        $data = json_decode($raw, true);
        if (isset($data['csrfToken'])) {
            $this->token = $data['csrfToken'];
        }
        return ['status' => (int) ($m[1] ?? 0), 'data' => $data, 'raw' => $raw];
    }

    public function open(): self
    {
        $this->call('GET', '/api/auth/me');
        return $this;
    }

    public function login(string $email, string $password, string $role): array
    {
        return $this->call('POST', '/api/auth/login', compact('email', 'password', 'role'));
    }
}

$passed = $failed = 0;
function check(string $name, bool $ok, mixed $detail = null): void
{
    global $passed, $failed;
    $ok ? $passed++ : $failed++;
    echo $ok ? 'PASS ' : 'FAIL ', $name, $ok ? '' : ' ' . json_encode($detail), PHP_EOL;
}
$new = static fn (): Client => (new Client("http://127.0.0.1:$port"))->open();

// --- anonymous, CSRF, routing
$a = $new();
$r = $a->call('GET', '/api/auth/me');
check('me is anonymous and gives a CSRF token', $r['status'] === 200 && $r['data']['user'] === null && strlen($a->token) === 64, $r);
check('session cookie is HttpOnly and SameSite', stripos($a->setCookie, 'HttpOnly') !== false && stripos($a->setCookie, 'SameSite=Lax') !== false, $a->setCookie);
$form = ['name' => 'Test Student', 'email' => 'New@Example.test', 'password' => $studentPassword, 'university' => 'UIU', 'role' => 'admin'];
$r = $a->call('POST', '/api/auth/register', $form, '');
check('POST without CSRF token is refused', $r['status'] === 403, $r);
$r = $a->call('POST', '/api/auth/register', $form, str_repeat('0', 64));
check('POST with a wrong CSRF token is refused', $r['status'] === 403, $r);
check('unknown route is 404', $a->call('GET', '/api/nothing')['status'] === 404);
check('wrong method is 405', $a->call('GET', '/api/auth/login')['status'] === 405);
check('anonymous profile is 401', $a->call('GET', '/api/profile')['status'] === 401);
check('anonymous admin list is 401', $a->call('GET', '/api/admin/users')['status'] === 401);
check('anonymous admin change is 401', $a->call('PATCH', '/api/admin/users/2', ['active' => false])['status'] === 401);

// --- registration and input validation
$r = $a->call('POST', '/api/auth/register', $form);
check('student can register', $r['status'] === 201, $r);
$row = Database::connect($testDb)->query("SELECT u.password_hash, r.name AS role, p.university FROM users u JOIN roles r ON r.id = u.role_id
    JOIN student_profiles p ON p.user_id = u.id WHERE u.email = 'new@example.test'")->fetch();
check('role from the browser is ignored, profile is created', $row && $row['role'] === 'student' && $row['university'] === 'UIU', $row);
check('password is stored as a hash', $row && $row['password_hash'] !== $studentPassword && password_verify($studentPassword, $row['password_hash']));
$r = $a->call('POST', '/api/auth/register', $form);
check('duplicate email is 422 on the email field', $r['status'] === 422 && isset($r['data']['error']['fields']['email']), $r);
$r = $a->call('POST', '/api/auth/register', ['name' => '', 'email' => 'nope', 'password' => 'short']);
check('invalid fields are all reported', $r['status'] === 422 && count($r['data']['error']['fields']) === 3, $r);
$r = $a->call('POST', '/api/auth/register', ['name' => ['x'], 'email' => ['y'], 'password' => ['z']]);
check('non-text values are 422', $r['status'] === 422, $r);
$r = $a->call('POST', '/api/auth/register', ['name' => 'L', 'email' => 'long@example.test', 'password' => str_repeat('a', 73)]);
check('password over 72 bytes is refused', $r['status'] === 422, $r);
check('broken JSON is 400', $a->call('POST', '/api/auth/register', '{oops')['status'] === 400);
check('non-JSON body is 415', $a->call('POST', '/api/auth/register', 'name=x', null, 'application/x-www-form-urlencoded')['status'] === 415);

// --- login
check('wrong password is 401', $a->login('new@example.test', 'wrong-password', 'student')['status'] === 401);
check('unknown email is 401', $a->login('ghost@example.test', $studentPassword, 'student')['status'] === 401);
check('student cannot sign in as admin', $a->login('new@example.test', $studentPassword, 'admin')['status'] === 401);
$r = $a->login("' OR 1=1 -- @example.test", $studentPassword, 'student');
check('SQL injection text does not sign in', in_array($r['status'], [401, 422], true), $r);
[$oldCookie, $oldToken] = [$a->cookie, $a->token];
$r = $a->login('NEW@example.test', $studentPassword, 'student');
check('student can sign in (email is case-insensitive)', $r['status'] === 200 && $r['data']['user']['role'] === 'student', $r);
check('session ID and CSRF token change at login', $a->cookie !== $oldCookie && $a->token !== $oldToken);
check('no password hash in responses', !str_contains($r['raw'], 'password'), $r['raw']);
$stale = new Client("http://127.0.0.1:$port");
$stale->cookie = $oldCookie;
check('pre-login session ID stays anonymous', $stale->call('GET', '/api/profile')['status'] === 401);

// --- roles
$r = $a->call('GET', '/api/profile');
check('student reads own profile', $r['status'] === 200 && $r['data']['email'] === 'new@example.test', $r);
check('student cannot list users', $a->call('GET', '/api/admin/users')['status'] === 403);
check('student cannot change users', $a->call('PATCH', '/api/admin/users/2', ['active' => false])['status'] === 403);
$admin = $new();
$r = $admin->login('admin@example.test', $adminPassword, 'admin');
check('admin can sign in', $r['status'] === 200 && $r['data']['user']['role'] === 'admin', $r);
$adminId = $r['data']['user']['id'] ?? '0';
check('admin cannot use the student profile', $admin->call('GET', '/api/profile')['status'] === 403);
$r = $admin->call('GET', '/api/admin/users');
$ids = array_column($r['data']['items'] ?? [], 'id', 'email');
check('admin lists students only, without hashes', $r['status'] === 200 && isset($ids['new@example.test']) && !isset($ids['admin@example.test']) && !str_contains($r['raw'], 'password'), $r);
$id = $ids['new@example.test'] ?? '0';
check('admin change needs a CSRF token', $admin->call('PATCH', "/api/admin/users/$id", ['active' => false], '')['status'] === 403);
check('active must be true or false', $admin->call('PATCH', "/api/admin/users/$id", ['active' => 'no'])['status'] === 422);
check('unknown user is 404', $admin->call('PATCH', '/api/admin/users/99999', ['active' => false])['status'] === 404);
check('admin account cannot be changed', $admin->call('PATCH', "/api/admin/users/$adminId", ['active' => false])['status'] === 403);

// --- deactivation
check('admin deactivates a student', $admin->call('PATCH', "/api/admin/users/$id", ['active' => false])['status'] === 200);
check('deactivated session stops at once', $a->call('GET', '/api/profile')['status'] === 401);
$a->open();
check('deactivated account cannot sign in', $a->login('new@example.test', $studentPassword, 'student')['status'] === 403);
check('admin reactivates the student', $admin->call('PATCH', "/api/admin/users/$id", ['active' => true])['status'] === 200);
check('reactivated student can sign in', $a->login('new@example.test', $studentPassword, 'student')['status'] === 200);

// --- password change
$other = $new();
$other->login('new@example.test', $studentPassword, 'student');
$next = bin2hex(random_bytes(9));
$r = $a->call('POST', '/api/auth/password', ['current' => 'wrong-password', 'next' => $next]);
check('wrong current password is 422', $r['status'] === 422 && isset($r['data']['error']['fields']['current']), $r);
check('password can be changed', $a->call('POST', '/api/auth/password', ['current' => $studentPassword, 'next' => $next])['status'] === 200);
check('this session stays signed in', $a->call('GET', '/api/profile')['status'] === 200);
check('other sessions are signed out', $other->call('GET', '/api/profile')['status'] === 401);
$other->open();
check('old password no longer works', $other->login('new@example.test', $studentPassword, 'student')['status'] === 401);
check('new password works', $other->login('new@example.test', $next, 'student')['status'] === 200);

// --- logout
$signedIn = $a->cookie;
check('logout needs a CSRF token', $a->call('POST', '/api/auth/logout', null, '')['status'] === 403);
check('logout works', $a->call('POST', '/api/auth/logout')['status'] === 200);
$stale->cookie = $signedIn;
check('the old cookie is dead after logout', $stale->call('GET', '/api/profile')['status'] === 401);
check('can sign in again with the token from logout', $a->login('student@example.test', $studentPassword, 'student')['status'] === 200);

// --- files
check('frontend is served from the same origin', $a->call('GET', '/login.html')['status'] === 200);
$leak = $a->call('GET', '/../backend/.env.example')['raw'] . $a->call('GET', '/backend/.env.example')['raw'];
check('backend files are not served', !str_contains($leak, 'DB_PASSWORD'));

echo "passed $passed of ", $passed + $failed, PHP_EOL;
$errors = preg_grep('/\[api\]|PHP (Warning|Fatal|Notice|Deprecated)/', file($log) ?: []);
echo 'server errors: ', $errors ? implode('', $errors) : 'none', PHP_EOL;
Database::connect(null)->exec("DROP DATABASE IF EXISTS `$testDb`");
exit($failed || $errors ? 1 : 0);
