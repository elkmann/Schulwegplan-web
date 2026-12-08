<?php

declare(strict_types=1);

namespace Schulwegplan\Testbot;

/** Die Modelle mit ihren Einstellungen und Preisen. */
final class Modelle
{
    /**
     * Preise in US-Dollar je Million Token, Stand 08.12.2026: platform.claude.com/docs/en/about-claude/pricing
     * „ausweichen“: Lehnt Opus eine harmlose Frage irrtümlich ab, versucht es die API von selbst mit einem anderen Modell. Haiku kann das nicht.
     */
    public const LISTE = [
        'claude-opus-5-5' => ['effort' => 'low', 'ausweichen' => true, 'ein' => 4.0, 'schreiben' => 5.0, 'lesen' => 0.2, 'aus' => 20.0],
        'claude-haiku-5-5' => ['effort' => 'medium', 'ausweichen' => false, 'ein' => 0.1, 'schreiben' => 0.125, 'lesen' => 0.01, 'aus' => 0.5],
    ];

    /** Kosten einer Antwort der API in US-Dollar. */
    public static function kosten(string $modell, object $nutzung): float
    {
        $preis = self::LISTE[$modell];

        return (
            $nutzung->inputTokens * $preis['ein']
            + ($nutzung->cacheCreationInputTokens ?? 0) * $preis['schreiben']
            + ($nutzung->cacheReadInputTokens ?? 0) * $preis['lesen']
            + $nutzung->outputTokens * $preis['aus']
        ) / 1_000_000;
    }
}
