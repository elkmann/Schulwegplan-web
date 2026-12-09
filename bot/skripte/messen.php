<?php

/**
 * Stellt die Probefragen der echten KI und schreibt einen Bericht nach bot/paket/bericht.md.
 * Das kostet Geld und läuft deshalb nur von Hand über den Workflow „Testbot messen“.
 *
 * Aufruf nach bauen.sh: ANTHROPIC_API_KEY=… php bot/skripte/messen.php <was> [wie viele Fragen, 0 = alle] [Höchstbetrag in US-Dollar, sonst 1]
 *   auswahl           nur die Vorauswahl der Abschnitte zu fragen.json, rund 0,1 US-Cent je Frage
 *   claude-haiku-5-5  Antworten auf fragen.json und grenzfaelle.json, unter 1 US-Cent je Frage
 *   claude-opus-5-5   dasselbe mit Opus, 3 bis 6 US-Cent je Frage
 */

declare(strict_types=1);

use Anthropic\Client;
use Anthropic\Core\Exceptions\APIException;
use Anthropic\RequestOptions;
use Schulwegplan\Testbot\Antwort;
use Schulwegplan\Testbot\Auswahl;
use Schulwegplan\Testbot\Modelle;
use Schulwegplan\Testbot\Suche;

const FEHLER_IN_FOLGE = 3; // danach bricht die Messung ab

$bot = dirname(__DIR__);
require "$bot/vendor/autoload.php";

$was = $argv[1] ?? '';
$schluessel = trim((string) getenv('ANTHROPIC_API_KEY'));
if ('' === $schluessel || ('auswahl' !== $was && !isset(Modelle::LISTE[$was]))) {
    fwrite(STDERR, '' === $schluessel ? "ANTHROPIC_API_KEY fehlt.\n" : 'Messen lässt sich: auswahl, ' . implode(', ', array_keys(Modelle::LISTE)) . "\n");
    exit(1);
}

$lesen = static fn (string $datei): array => json_decode((string) file_get_contents("$bot/$datei"), true, flags: JSON_THROW_ON_ERROR);
$index = $lesen('paket/index.json');
$fragen = [...$lesen('test/fragen.json'), ...('auswahl' === $was ? [] : $lesen('test/grenzfaelle.json'))];
$hoechstens = (float) ($argv[3] ?? 1);
$alle = count($fragen);
$anzahl = (int) ($argv[2] ?? 0);
$anzahl = $anzahl > 0 && $anzahl < $alle ? $anzahl : $alle;
// Bei weniger Fragen gleichmäßig über alle Themen verteilt
$fragen = array_map(static fn (int $i): array => $fragen[intdiv($i * $alle, $anzahl)], range(0, $anzahl - 1));

$claude = new Client(
    apiKey: $schluessel,
    requestOptions: RequestOptions::with(maxRetries: 2, transporter: new \GuzzleHttp\Client(['timeout' => 90, 'connect_timeout' => 5])),
);
$suche = new Suche($index);
$auswahl = new Auswahl($claude, $index);
$anweisung = (string) file_get_contents("$bot/anweisung.md");
$seite = static fn (string $adresse): string => (string) strtok($adresse, '#');

/**
 * @param array<string, mixed> $f
 *
 * @return array{kosten: float, treffer: bool|null, text: string} treffer: null, wenn es keine erwartete Seite gibt
 */
$messen = 'auswahl' === $was
    ? static function (array $f) use ($auswahl, $index, $suche, $seite): array {
        $wahl = $auswahl->treffen($f['frage'], []) ?? throw new \RuntimeException('Auswahl nicht lesbar');
        $adressen = static fn (array $nummern): array => array_map(static fn (int $nr): string => $index['abschnitte'][$nr]['adresse'], $nummern);
        $gewaehlt = $adressen($wahl['abschnitte']);
        $bausteine = array_column($wahl['bausteine'], 'adresse');
        $geliefert = $adressen(array_keys($suche->suchen($f['frage'], zuerst: $wahl['abschnitte'])));

        // Ohne Angabe eines Abschnitts genügt die richtige Seite
        $genau = isset($f['abschnitte']);
        $ziele = $f['abschnitte'] ?? $f['erwartet'];
        $trifft = static fn (array $liste): bool => (bool) array_intersect($ziele, [...($genau ? $liste : array_map($seite, $liste)), ...$bausteine]);
        $urteil = match (true) {
            $trifft($gewaehlt) => 'Bester Abschnitt gewählt.',
            $trifft($geliefert) => 'Bester Abschnitt nur über die Wortsuche.',
            default => '**Bester Abschnitt fehlt:** ' . implode(' ', $ziele),
        };

        return [
            'kosten' => $auswahl->kosten(),
            'treffer' => $trifft($geliefert),
            'text' => "$urteil\n\nGewählt: " . (implode(' ', [...$gewaehlt, ...$bausteine]) ?: 'nichts') . "\n",
        ];
    }
    : static function (array $f) use ($claude, $auswahl, $suche, $index, $anweisung, $was, $seite): array {
        $a = (new Antwort($claude, $auswahl, $suche, $index, $anweisung))->geben($f['frage'], $f['verlauf'] ?? [], $was);
        $text = '';
        foreach ($a['teile'] as $teil) {
            $marken = implode('', array_map(static fn (int $n): string => "[$n]", $teil['quellen']));
            $text .= rtrim($teil['text']) . ($marken ? " $marken" : '') . substr($teil['text'], strlen(rtrim($teil['text'])));
        }
        $quellen = array_map(static fn (array $q): string => $seite($q['adresse']), $a['quellen']);
        $treffer = isset($f['erwartet']) ? (bool) array_intersect($f['erwartet'], $quellen) : null;
        $zeilen = [trim($text), ''];
        foreach ($a['quellen'] as $i => $q) {
            $zeilen[] = '- [' . ($i + 1) . "] {$q['titel']} ({$q['adresse']})";
        }
        $zeilen[] = '';
        $zeilen[] = implode(' · ', array_filter([
            isset($f['soll']) ? "Soll: {$f['soll']}" : null,
            false === $treffer ? '**erwartete Seite nicht genannt:** ' . implode(' ', $f['erwartet']) : null,
            $a['vorauswahl'] ? null : '**ohne Vorauswahl**',
            $a['nachgesucht'] ? "{$a['nachgesucht']}-mal nachgesucht" : null,
            $a['gekuerzt'] ? '**abgeschnitten**' : null,
            mb_strlen($text) . ' Zeichen',
        ]));

        return ['kosten' => $a['kosten'], 'treffer' => $treffer, 'text' => implode("\n", $zeilen) . "\n"];
    };

$bericht = '';
$kosten = $teuerste = 0.0;
$zeiten = [];
$treffer = $bewertet = $fehler = $inFolge = 0;
foreach ($fragen as $nr => $f) {
    // Angehalten wird so, dass auch die nächste Frage noch in den Höchstbetrag passt
    if ($kosten + $teuerste > $hoechstens || $inFolge >= FEHLER_IN_FOLGE) {
        $bericht .= "\n**Abgebrochen:** " . ($inFolge >= FEHLER_IN_FOLGE ? "$inFolge Fehler in Folge" : "Höchstbetrag von $hoechstens US-Dollar erreicht") . ".\n";
        break;
    }
    $start = microtime(true);
    try {
        $m = $messen($f);
        $inFolge = 0;
    } catch (APIException | \RuntimeException $e) {
        // Bei Fehlern der API steht die Ursache in der Meldung, die Anfrage selbst nicht
        $m = ['kosten' => 0.0, 'treffer' => null, 'text' => '**Fehler:** ' . $e::class . ' ' . ($e instanceof APIException ? $e->status . ' ' . json_encode($e->body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : $e->getMessage()) . "\n"];
        ++$fehler;
        ++$inFolge;
    }
    $sekunden = microtime(true) - $start;
    $kosten += $m['kosten'];
    $teuerste = max($teuerste, $m['kosten']);
    $zeiten[] = $sekunden;
    $bewertet += (int) (null !== $m['treffer']);
    $treffer += (int) $m['treffer'];
    $bericht .= sprintf("\n### %d. %s\n\n%s\n%.1f Sekunden, %.2f US-Cent\n", $nr + 1, str_replace("\n", ' ', $f['frage']), $m['text'], $sekunden, 100 * $m['kosten']);
    fprintf(STDERR, "%d/%d\n", $nr + 1, count($fragen));
}

sort($zeiten);
$gestellt = count($zeiten);
$kopf = sprintf(
    "# Testbot gemessen: %s\n\n- %d Fragen, %d Fehler\n- %s: %d von %d\n- Kosten: %.2f US-Dollar, im Mittel %.2f US-Cent je Frage\n- Dauer: in der Mitte %.1f, höchstens %.1f Sekunden\n",
    $was,
    $gestellt,
    $fehler,
    'auswahl' === $was ? 'bester Abschnitt geliefert' : 'erwartete Seite als Fundstelle genannt',
    $treffer,
    $bewertet,
    $kosten,
    100 * $kosten / $gestellt,
    $zeiten[intdiv($gestellt, 2)],
    end($zeiten),
);
file_put_contents("$bot/paket/bericht.md", $kopf . $bericht);
echo $kopf;
exit($fehler ? 1 : 0);
