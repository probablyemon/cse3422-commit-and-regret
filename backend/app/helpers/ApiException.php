<?php
declare(strict_types=1);

/** An expected failure that is safe to show to the client. */
final class ApiException extends RuntimeException
{
    public function __construct(public readonly int $status, string $message, public readonly array $fields = [])
    {
        parent::__construct($message);
    }

    public static function invalid(array $fields): self
    {
        return new self(422, 'Check the highlighted fields.', $fields);
    }
}
