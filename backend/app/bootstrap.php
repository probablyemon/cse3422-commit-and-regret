<?php
declare(strict_types=1);

require __DIR__ . '/helpers/Env.php';
require __DIR__ . '/helpers/Database.php';
require __DIR__ . '/helpers/ApiException.php';
require __DIR__ . '/helpers/Http.php';
require __DIR__ . '/helpers/Validator.php';
require __DIR__ . '/middleware/Session.php';
require __DIR__ . '/middleware/Guard.php';
require __DIR__ . '/models/Users.php';
require __DIR__ . '/controllers/AuthController.php';
require __DIR__ . '/controllers/ProfileController.php';
require __DIR__ . '/controllers/AdminUserController.php';

Env::load(dirname(__DIR__) . '/.env');
