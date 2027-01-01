# Sikkha-Setu backend

Core PHP 8.3+ with PDO and MySQL 8.4. No framework and no Composer packages.

**Phase 1 only:** accounts, sessions, roles and CSRF protection. The frontend still uses its mock (`USE_MOCK = true`).

## Layout

| Path | Contents |
|---|---|
| `public/index.php` | Front controller; also the router for PHP's built-in server |
| `app/routes.php` | Route table |
| `app/controllers`, `app/models` | Request handling; SQL (prepared statements only) |
| `app/middleware` | Session, CSRF and role checks |
| `app/helpers` | PDO connection, `.env`, JSON responses, validation |
| `database/` | `migrations/`, `seeders/`, `migrate.php`, `seed.php` |
| `tests/integration.php` | HTTP tests against a real database |

## Set up

1. Install PHP (with `pdo_mysql`, `mbstring`, `openssl`) and MySQL 8. Do not use XAMPP.
2. In MySQL, create an application user (choose your own password):

       CREATE USER 'sikkha'@'localhost' IDENTIFIED BY 'your-password';
       GRANT ALL PRIVILEGES ON sikkha_setu.* TO 'sikkha'@'localhost';
       GRANT ALL PRIVILEGES ON sikkha_setu_test.* TO 'sikkha'@'localhost';

3. Copy `backend/.env.example` to `backend/.env` and fill in the passwords. `.env` is ignored by Git.
4. From the repository root:

       php backend/database/migrate.php
       php backend/database/seed.php
       php -S 127.0.0.1:8000 -t frontend backend/public/index.php

The site is at http://127.0.0.1:8000 and the API under `/api`. `seed.php` creates one administrator and one student from the `SEED_*` values and never changes existing accounts. There is no public way to create an administrator.

The built-in server is for development only. A deployment must use a real web server that sends `/api` to `public/index.php`, serves only `frontend/` as files, uses HTTPS and sets `APP_ENV=production`.

## Test

    php backend/tests/integration.php

It drops and recreates `sikkha_setu_test`, runs the migration and seed twice, starts a server on port 8765 and calls the API over HTTP. Latest run (2027-01-02, PHP 8.3.38, MySQL 8.4.8, Windows 11): **53/53 passed, no server errors**. PHPUnit is not used yet. There is no CI yet.

## Security in this phase

- `password_hash` / `password_verify`; passwords of 8 to 72 bytes.
- HttpOnly, SameSite=Lax session cookie (Secure in production); new session ID on login, logout and password change; 2 hour idle limit.
- CSRF token required on every non-GET request, including register and login.
- Role and active state are read from the database on each request. Deactivating an account or changing its password ends its other sessions.
- Server errors return a generic message; details go to the server log.

Not done yet: **login rate limiting**, email verification and password reset.

## Implemented endpoints

`GET /api/auth/me`, `POST /api/auth/register`, `/login`, `/logout`, `/password`, `GET /api/profile` (student; learning fields are empty placeholders), `GET /api/admin/users`, `PATCH /api/admin/users/{id}` (learning fields are empty placeholders).

Request and response shapes: [frontend/API.md](../frontend/API.md).
