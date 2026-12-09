<?php

/**
 * Misst, wie oft die Wortsuche zu den Fragen in fragen.json eine erwartete Seite liefert („erwartet“). Unter 85 % bricht die Prüfung ab.
 * Die Auswahl durch das kleine Modell (Auswahl.php) ist nicht dabei, sie kostet Geld. Für sie sind die Einträge unter „abschnitte“ gedacht.
 * Aufruf nach paket.php: php bot/test/suche.php
 */

declare(strict_types=1);

use Schulwegplan\Testbot\Suche;

require dirname(__DIR__) . '/vendor/autoload.php';

$index = json_decode((string) file_get_contents(dirname(__DIR__) . '/paket/index.json'), true, flags: JSON_THROW_ON_ERROR);
$fragen = json_decode((string) file_get_contents(__DIR__ . '/fragen.json'), true, flags: JSON_THROW_ON_ERROR);
$suche = new Suche($index);

$start = microtime(true);
$gefunden = 0;
foreach ($fragen as $f) {
    $seiten = array_map(static fn (array $a): string => (string) strtok($a['adresse'], '#'), array_values($suche->suchen($f['frage'])));
    $treffer = array_intersect($seiten, $f['erwartet']);
    $gefunden += (int) (bool) $treffer;
    if (!$treffer) {
        echo "  nicht gefunden: {$f['frage']}\n    geliefert: " . implode(' ', array_unique($seiten)) . "\n";
    }
}
$quote = $gefunden / count($fragen);
printf("Wortsuche: %d von %d Fragen finden eine erwartete Seite (%.0f %%), %.1f ms je Frage\n", $gefunden, count($fragen), 100 * $quote, 1000 * (microtime(true) - $start) / count($fragen));
exit($quote >= 0.85 ? 0 : 1);
