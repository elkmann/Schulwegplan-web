<?php
// Vorübergehende Prüfdatei – wird nach der Prüfung wieder gelöscht.
// Zeigt, in welchem Server-Ordner die Vorschau liegt und ob der Live-Ordner daneben gefüllt ist.
header('Content-Type: text/plain; charset=utf-8');
header('X-Robots-Tag: noindex');

$vorschau = __DIR__;
$basis = dirname($vorschau);
$teile = explode('/', trim($vorschau, '/'));
$konto = '/' . implode('/', array_slice($teile, 0, 3));

function zeige(string $pfad): string
{
	if (!is_dir($pfad)) return 'gibt es nicht';
	$n = count(array_diff(scandir($pfad) ?: [], ['.', '..']));
	return (is_file("$pfad/index.html") ? 'mit index.html' : 'OHNE index.html') . ", $n Einträge";
}

echo "Vorschau liegt in:  $vorschau\n";
echo "Live daneben:       $basis/live -> " . zeige("$basis/live") . "\n";
echo "Ordner laut KAS:    $konto/schulwegplan/live -> " . zeige("$konto/schulwegplan/live") . "\n";
echo "Kontowurzel /live:  $konto/live -> " . zeige("$konto/live") . "\n";
