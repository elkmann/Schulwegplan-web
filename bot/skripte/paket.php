<?php

/**
 * Baut das Paket für den Server nach bot/paket/server/:
 *   bot.phar    Programm, SDK und Textindex in einer Datei (das SDK allein hat über 4.000 Dateien)
 *   config.php  Schlüssel und Zugangscode aus den Umgebungsvariablen, leer, solange sie fehlen
 *   .htaccess   sperrt den Ordner zusätzlich, falls er doch einmal über das Web erreichbar ist
 *
 * Aufruf: php -d phar.readonly=0 bot/skripte/paket.php   (siehe bauen.sh)
 */

declare(strict_types=1);

use Schulwegplan\Testbot\Suche;

$bot = dirname(__DIR__);
require "$bot/vendor/autoload.php";

$daten = json_decode((string) file_get_contents("$bot/paket/abschnitte.json"), true, flags: JSON_THROW_ON_ERROR);
$synonyme = json_decode((string) file_get_contents("$bot/synonyme.json"), true, flags: JSON_THROW_ON_ERROR);
$index = json_encode(Suche::indexBauen($daten, $synonyme), JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
file_put_contents("$bot/paket/index.json", $index);

$ziel = "$bot/paket/server";
if (!is_dir($ziel)) {
    mkdir($ziel, 0777, true);
}
if (is_file("$ziel/bot.phar")) {
    unlink("$ziel/bot.phar");
}

// Alle Dateien in einem Durchgang packen: addFile() schreibt das Archiv bei jeder einzelnen Datei neu und braucht dafür Minuten
$inhalt = ['index.json' => "$bot/paket/index.json", 'anweisung.md' => "$bot/anweisung.md"];
foreach (['src', 'vendor'] as $ordner) {
    $dateien = new RecursiveIteratorIterator(new RecursiveDirectoryIterator("$bot/$ordner", FilesystemIterator::SKIP_DOTS));
    foreach ($dateien as $datei) {
        $pfad = $ordner . '/' . str_replace('\\', '/', $dateien->getSubPathname());
        if ('php' === $datei->getExtension() && !preg_match('#/(tests?|examples|docs|bin)/#i', $pfad)) {
            $inhalt[$pfad] = $datei->getPathname();
        }
    }
}
$phar = new Phar("$ziel/bot.phar");
$phar->startBuffering();
$phar->buildFromIterator(new ArrayIterator($inhalt));
$phar->setStub('<?php http_response_code(404); __HALT_COMPILER();');
$phar->stopBuffering();
$phar->compressFiles(Phar::GZ);

$config = [
    'schluessel' => trim((string) getenv('ANTHROPIC_API_KEY')),
    'zugangscode' => trim((string) getenv('BOT_ZUGANGSCODE')),
];
file_put_contents("$ziel/config.php", "<?php\n\nreturn " . var_export($config, true) . ";\n");
chmod("$ziel/config.php", 0600);
file_put_contents("$ziel/.htaccess", "Require all denied\n");

printf(
    "Paket: %d Dateien, %.1f MB, Index %.1f MB, Schlüssel %s, Zugangscode %s\n",
    count($phar),
    filesize("$ziel/bot.phar") / 1e6,
    strlen($index) / 1e6,
    '' === $config['schluessel'] ? 'fehlt' : 'vorhanden',
    strlen($config['zugangscode']) >= 8 ? 'vorhanden' : 'fehlt oder kürzer als 8 Zeichen',
);
