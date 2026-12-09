<?php

/**
 * Schreibt Schlüssel und Zugangscode aus den Umgebungsvariablen nach config.php, nur für den eigenen Benutzer lesbar.
 * Fehlt etwas, meldet die Testseite „noch nicht eingerichtet“.
 *
 * Das ist ein eigener Schritt nach bauen.sh. So kommen Composer, fremde Bibliotheken und die Prüfungen nie in die Nähe der Zugangsdaten.
 *
 * Aufruf: ANTHROPIC_API_KEY=… BOT_ZUGANGSCODE=… php bot/skripte/zugang.php [Zielordner]
 */

declare(strict_types=1);

$schluessel = trim((string) getenv('ANTHROPIC_API_KEY'));
$zugangscode = trim((string) getenv('BOT_ZUGANGSCODE'));

umask(0077);
$ziel = $argv[1] ?? dirname(__DIR__) . '/paket/server';
file_put_contents("$ziel/config.php", "<?php\n\nreturn " . var_export(['schluessel' => $schluessel, 'zugangscode' => $zugangscode], true) . ";\n");

// Erscheint als Hinweis am Lauf auf GitHub, nie mit den Werten selbst
$probleme = array_filter([
    '' === $schluessel ? 'ANTHROPIC_API_KEY fehlt' : (str_starts_with($schluessel, 'sk-ant-') ? null : 'ANTHROPIC_API_KEY beginnt nicht mit „sk-ant-“'),
    '' === $zugangscode ? 'BOT_ZUGANGSCODE fehlt' : (strlen($zugangscode) >= 8 ? null : 'BOT_ZUGANGSCODE hat weniger als 8 Zeichen'),
]);
echo $probleme ? '::notice title=Testbot noch nicht eingerichtet::' . implode(', ', $probleme) . "\n" : "Testbot: Schlüssel und Zugangscode sind eingetragen.\n";
