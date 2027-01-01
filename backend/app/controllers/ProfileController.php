<?php
declare(strict_types=1);

final class ProfileController
{
    /** The signed-in student's own profile. Skills, paths and preferences arrive in later phases. */
    public static function show(): array
    {
        $user = Guard::role('student');
        return [200, Users::publicView($user) + [
            'department' => $user['department'] ?? '',
            'year' => $user['study_year'] ?? '',
            'tags' => [],
            'wants' => [],
            'path' => null,
            'skills' => [],
            'prefs' => ['optIn' => false, 'visible' => false, 'emailNotices' => false, 'requestAlerts' => true],
        ]];
    }
}
