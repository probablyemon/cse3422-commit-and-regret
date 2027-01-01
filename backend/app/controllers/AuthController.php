<?php
declare(strict_types=1);

final class AuthController
{
    public static function me(): array
    {
        $user = Guard::user();
        return [200, ['user' => $user ? Users::publicView($user) : null, 'csrfToken' => Session::csrfToken()]];
    }

    /** Public registration always creates a student; any role sent by the browser is ignored. */
    public static function register(): array
    {
        $v = new Validator(Http::body());
        $name = $v->text('name', 100);
        $email = $v->email('email');
        $password = $v->password('password');
        $university = $v->text('university', 150, false);
        $v->check();

        try {
            Users::create('student', $name, $email, $password, $university);
        } catch (PDOException $e) {
            // 1062: the unique key on email. It also covers two registrations at the same moment.
            if (($e->errorInfo[1] ?? 0) === 1062) {
                throw ApiException::invalid(['email' => 'This email is already registered.']);
            }
            throw $e;
        }
        return [201, ['ok' => true]];
    }

    public static function login(): array
    {
        $input = Http::body();
        $v = new Validator($input);
        $email = $v->email('email');
        $password = $v->password('password', false);
        $role = $v->text('role', 20);
        $v->check();

        $user = Users::findByEmail($email);
        if (!$user) {
            password_hash($password, PASSWORD_DEFAULT); // costs what a check costs, so timing does not reveal accounts
        }
        if (!$user || !password_verify($password, $user['password_hash']) || $user['role'] !== $role) {
            throw new ApiException(401, 'Email or password is incorrect.');
        }
        if (!$user['is_active']) {
            throw new ApiException(403, 'This account is deactivated.');
        }
        Session::signIn((int) $user['id'], (int) $user['auth_version']);
        Users::recordLogin((int) $user['id']);
        return [200, ['user' => Users::publicView($user), 'csrfToken' => Session::csrfToken()]];
    }

    public static function logout(): array
    {
        Session::reset();
        return [200, ['ok' => true, 'csrfToken' => Session::csrfToken()]];
    }

    public static function changePassword(): array
    {
        $user = Guard::signedIn();
        $v = new Validator(Http::body());
        $current = $v->password('current', false);
        $next = $v->password('next');
        $v->check();

        if (!password_verify($current, $user['password_hash'])) {
            throw ApiException::invalid(['current' => 'Current password is incorrect.']);
        }
        Users::setPassword((int) $user['id'], $next);
        // Keep this session signed in; every other session of the account stops working.
        Session::signIn((int) $user['id'], (int) $user['auth_version'] + 1);
        return [200, ['ok' => true, 'csrfToken' => Session::csrfToken()]];
    }
}
