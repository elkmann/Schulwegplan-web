<?php

declare(strict_types=1);

namespace Schulwegplan\Testbot;

use Anthropic\Client;
use Anthropic\Core\Exceptions\APIConnectionException;
use Anthropic\Core\Exceptions\APIStatusException;
use Anthropic\EnforcedSpendLimitReachedException;
use Anthropic\RequestOptions;

/** Nimmt eine Frage von der Testseite entgegen, prüft sie und gibt die Antwort als JSON zurück. */
final class Endpunkt
{
    public const MAX_FRAGE = 600;
    private const MAX_VERLAUF = 3;
    private const MAX_ANTWORT = 6000;
    private const MAX_ANFRAGE = 60_000;

    /** @param array{schluessel?: string, zugangscode?: string, adresse?: string} $config */
    public function __construct(private readonly string $ordner, #[\SensitiveParameter] private readonly array $config) {}

    public static function starten(string $ordner): void
    {
        date_default_timezone_set('Europe/Berlin');
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        header('X-Content-Type-Options: nosniff');
        header('X-Robots-Tag: noindex, nofollow');

        try {
            $config = is_file("$ordner/config.php") ? require "$ordner/config.php" : [];
            $ergebnis = (new self($ordner, $config))->bearbeiten($_SERVER['REQUEST_METHOD'] ?? 'GET');
        } catch (Abgewiesen $e) {
            http_response_code($e->status);
            $ergebnis = ['fehler' => $e->getMessage(), 'art' => $e->art];
        } catch (\Throwable $e) {
            // Nur die Art des Fehlers ins Protokoll des Servers, nie Fragen oder Antworten
            error_log('Testbot: ' . $e::class . ' in ' . basename($e->getFile()) . ':' . $e->getLine());
            http_response_code(500);
            $ergebnis = ['fehler' => 'Beim Testbot ist ein Fehler passiert. Versuch es bitte noch einmal.', 'art' => 'intern'];
        }
        echo json_encode($ergebnis, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    }

    /** @return array<string, mixed> */
    private function bearbeiten(string $methode): array
    {
        $bereit = '' !== ($this->config['schluessel'] ?? '') && strlen($this->config['zugangscode'] ?? '') >= 8;
        if ('GET' === $methode) {
            return ['bereit' => $bereit];
        }
        if ('POST' !== $methode) {
            throw new Abgewiesen(405, 'methode', 'So lässt sich der Testbot nicht aufrufen.');
        }
        if (!$bereit) {
            throw new Abgewiesen(503, 'nicht_eingerichtet', 'Der Testbot ist noch nicht eingerichtet. Es fehlen der Schlüssel oder der Zugangscode.');
        }

        $roh = (string) file_get_contents('php://input', length: self::MAX_ANFRAGE + 1);
        $anfrage = strlen($roh) <= self::MAX_ANFRAGE ? json_decode($roh, true) : null;
        if (!is_array($anfrage)) {
            throw new Abgewiesen(400, 'anfrage', 'Die Anfrage ist nicht lesbar.');
        }

        $schutz = new Schutz("$this->ordner/daten", $this->config['zugangscode']);
        $schutz->codePruefen(self::text($anfrage, 'zugangscode', 200));

        $frage = self::text($anfrage, 'frage', self::MAX_FRAGE);
        if (mb_strlen($frage) < 3) {
            throw new Abgewiesen(400, 'frage', 'Schreib bitte eine Frage in das Feld.');
        }
        $modell = self::text($anfrage, 'modell', 50);
        if (!isset(Modelle::LISTE[$modell])) {
            throw new Abgewiesen(400, 'modell', 'Dieses Modell kennt der Testbot nicht.');
        }
        $verlauf = self::verlauf($anfrage['verlauf'] ?? []);
        $schutz->frageZaehlen();

        return $this->antworten($frage, $verlauf, $modell);
    }

    /**
     * @param list<array{frage: string, antwort: string}> $verlauf
     *
     * @return array<string, mixed>
     */
    private function antworten(string $frage, array $verlauf, string $modell): array
    {
        $start = microtime(true);
        $index = json_decode((string) file_get_contents(dirname(__DIR__) . '/index.json'), true, flags: JSON_THROW_ON_ERROR);
        $claude = new Client(
            apiKey: $this->config['schluessel'],
            baseUrl: $this->config['adresse'] ?? null, // nur für die automatischen Prüfungen
            requestOptions: RequestOptions::with(maxRetries: 1, transporter: new \GuzzleHttp\Client(['timeout' => 45, 'connect_timeout' => 5])),
        );

        try {
            $anweisung = (string) file_get_contents(dirname(__DIR__) . '/anweisung.md');
            $antwort = (new Antwort($claude, new Auswahl($claude, $index), new Suche($index), $index, $anweisung))->geben($frage, $verlauf, $modell);
        } catch (APIConnectionException $e) {
            throw new Abgewiesen(504, 'verbindung', 'Claude antwortet gerade nicht. Versuch es in einer Minute noch einmal.', $e);
        } catch (APIStatusException $e) {
            throw self::apiFehler($e);
        }

        return $antwort + ['modell' => $modell, 'sekunden' => round(microtime(true) - $start, 1)];
    }

    private static function apiFehler(APIStatusException $e): Abgewiesen
    {
        error_log('Testbot: Claude-API ' . $e->status . ' ' . $e::class . ' ' . $e->getRequestID());
        // Für diese beiden Fälle gibt es keinen eigenen Fehlercode, nur den Text
        $text = (string) json_encode($e->body);
        $eigenesLimit = str_contains($text, 'You have reached your specified');
        $keinGuthaben = 402 === $e->status || str_contains($text, 'credit balance is too low');

        return match (true) {
            $eigenesLimit, $e instanceof EnforcedSpendLimitReachedException => new Abgewiesen(503, 'ausgabenlimit', 'Das Ausgabenlimit im Claude-Konto ist erreicht. Bis es erhöht wird oder der neue Monat beginnt, antwortet der Testbot nicht.', $e),
            $keinGuthaben => new Abgewiesen(503, 'guthaben', 'Im Claude-Konto fehlt Guthaben oder eine gültige Zahlungsart.', $e),
            401 === $e->status, 403 === $e->status => new Abgewiesen(503, 'schluessel', 'Claude nimmt den Schlüssel nicht an. Prüfe den Eintrag ANTHROPIC_API_KEY bei GitHub.', $e),
            in_array($e->status, [429, 503, 529], true) => new Abgewiesen(503, 'ausgelastet', 'Claude ist gerade ausgelastet. Versuch es in einer Minute noch einmal.', $e),
            default => new Abgewiesen(502, 'claude', "Claude konnte die Frage nicht bearbeiten (Fehler $e->status). Versuch es bitte noch einmal.", $e),
        };
    }

    /** @param array<mixed> $werte */
    private static function text(array $werte, string $name, int $max): string
    {
        $wert = $werte[$name] ?? '';
        if (!is_string($wert) || !mb_check_encoding($wert, 'UTF-8')) {
            throw new Abgewiesen(400, 'anfrage', 'Die Anfrage ist nicht lesbar.');
        }
        $wert = trim($wert);
        if (mb_strlen($wert) > $max) {
            throw new Abgewiesen(400, 'zu_lang', "Das ist zu lang. Erlaubt sind $max Zeichen.");
        }

        return $wert;
    }

    /**
     * Die letzten Fragen und Antworten schickt die Testseite jedes Mal mit, der Server merkt sich nichts.
     *
     * @return list<array{frage: string, antwort: string}>
     */
    private static function verlauf(mixed $roh): array
    {
        $verlauf = [];
        foreach (array_slice(is_array($roh) ? $roh : [], -self::MAX_VERLAUF) as $runde) {
            $runde = is_array($runde) ? $runde : [];
            $eintrag = ['frage' => self::text($runde, 'frage', self::MAX_FRAGE), 'antwort' => self::text($runde, 'antwort', self::MAX_ANTWORT)];
            if ('' !== $eintrag['frage'] && '' !== $eintrag['antwort']) {
                $verlauf[] = $eintrag;
            }
        }

        return $verlauf;
    }
}
