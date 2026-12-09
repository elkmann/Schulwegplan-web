<?php

declare(strict_types=1);

namespace Schulwegplan\Testbot;

/** Eine Anfrage, die nicht beantwortet wird. Die Meldung erscheint genau so auf der Testseite. */
final class Abgewiesen extends \RuntimeException
{
    public function __construct(public readonly int $status, public readonly string $art, string $meldung, ?\Throwable $ursache = null)
    {
        parent::__construct($meldung, 0, $ursache);
    }
}
