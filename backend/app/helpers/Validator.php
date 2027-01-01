<?php
declare(strict_types=1);

/** Collects field errors, then throws them all at once. */
final class Validator
{
    private array $errors = [];

    public function __construct(private readonly array $input)
    {
    }

    public function text(string $key, int $max, bool $required = true): string
    {
        $value = $this->input[$key] ?? '';
        if (!is_string($value) || !mb_check_encoding($value, 'UTF-8')) {
            $this->errors[$key] = 'Enter text.';
            return '';
        }
        $value = trim($value);
        if ($value === '' && $required) {
            $this->errors[$key] = 'Required.';
        } elseif (mb_strlen($value) > $max) {
            $this->errors[$key] = "Use at most $max characters.";
        }
        return $value;
    }

    public function email(string $key): string
    {
        $value = mb_strtolower($this->text($key, 190));
        if ($value !== '' && !filter_var($value, FILTER_VALIDATE_EMAIL)) {
            $this->errors[$key] = 'Enter a valid email address.';
        }
        return $value;
    }

    /** Passwords are taken as typed. bcrypt ignores everything after 72 bytes, so longer ones are refused. */
    public function password(string $key, bool $isNew = true): string
    {
        $value = $this->input[$key] ?? '';
        if (!is_string($value) || $value === '') {
            $this->errors[$key] = 'Required.';
            return '';
        }
        if (str_contains($value, "\0")) {
            $this->errors[$key] = 'This password contains a character that cannot be used.';
        } elseif ($isNew && mb_strlen($value) < 8) {
            $this->errors[$key] = 'Use at least 8 characters.';
        } elseif (strlen($value) > 72) {
            $this->errors[$key] = 'Use a shorter password (at most 72 bytes).';
        }
        return $value;
    }

    public function check(): void
    {
        if ($this->errors) {
            throw ApiException::invalid($this->errors);
        }
    }
}
