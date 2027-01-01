<?php
declare(strict_types=1);

/** [method, path pattern, handler]. Numbers captured by a pattern are passed to the handler. */
return [
    ['GET', '#^/auth/me$#', [AuthController::class, 'me']],
    ['POST', '#^/auth/register$#', [AuthController::class, 'register']],
    ['POST', '#^/auth/login$#', [AuthController::class, 'login']],
    ['POST', '#^/auth/logout$#', [AuthController::class, 'logout']],
    ['POST', '#^/auth/password$#', [AuthController::class, 'changePassword']],
    ['GET', '#^/profile$#', [ProfileController::class, 'show']],
    ['GET', '#^/admin/users$#', [AdminUserController::class, 'index']],
    ['PATCH', '#^/admin/users/(\d{1,9})$#', [AdminUserController::class, 'update']],
];
