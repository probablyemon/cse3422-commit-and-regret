<?php
declare(strict_types=1);

final class AdminUserController
{
    public static function index(): array
    {
        Guard::role('admin');
        $items = array_map(static fn (array $u): array => Users::publicView($u) + [
            'active' => (bool) $u['is_active'],
            'department' => $u['department'] ?? '',
            'year' => $u['study_year'] ?? '',
            'joinedAt' => substr($u['created_at'], 0, 10),
            // Filled in once the learning tables exist.
            'pathId' => null,
            'path' => 'Not selected',
            'progress' => 0,
            'optIn' => false,
            'visible' => false,
            'skills' => [],
            'gaps' => [],
            'attempts' => [],
        ], Users::students());
        return [200, ['items' => $items]];
    }

    public static function update(int $id): array
    {
        Guard::role('admin');
        $input = Http::body();
        if (!is_bool($input['active'] ?? null)) {
            throw ApiException::invalid(['active' => 'Send true or false.']);
        }
        $user = Users::findById($id) ?? throw new ApiException(404, 'Not found.');
        if ($user['role'] !== 'student') {
            throw new ApiException(403, 'Admin accounts cannot be changed here.');
        }
        if ((bool) $user['is_active'] !== $input['active']) {
            Users::setActive($id, $input['active']);
        }
        return [200, ['ok' => true]];
    }
}
