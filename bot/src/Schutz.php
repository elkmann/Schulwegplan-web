<?php

declare(strict_types=1);

namespace Schulwegplan\Testbot;

/**
 * Zugangscode und Obergrenzen.
 *
 * Gezählt wird nur, wie viele Fragen es heute und wie viele falsche Codes es in dieser Stunde gab.
 * Fragen, Antworten und IP-Adressen werden nicht gespeichert.
 */
final class Schutz
{
    public const FRAGEN_JE_TAG = 100;
    public const FALSCHE_CODES_JE_STUNDE = 20;

    public function __construct(private readonly string $ordner, #[\SensitiveParameter] private readonly string $zugangscode) {}

    public function codePruefen(#[\SensitiveParameter] string $eingabe): void
    {
        if ($this->stand()['falsch'] >= self::FALSCHE_CODES_JE_STUNDE) {
            throw new Abgewiesen(429, 'gesperrt', 'Es gab zu viele falsche Zugangscodes. Der Testbot ist bis zur nächsten vollen Stunde gesperrt.');
        }
        if (!hash_equals(hash('sha256', $this->zugangscode), hash('sha256', trim($eingabe)))) {
            $this->stand('falsch');

            throw new Abgewiesen(401, 'zugangscode', 'Der Zugangscode stimmt nicht.');
        }
    }

    public function frageZaehlen(): void
    {
        if ($this->stand('fragen')['fragen'] > self::FRAGEN_JE_TAG) {
            throw new Abgewiesen(429, 'tagesgrenze', 'Für heute ist die Höchstzahl von ' . self::FRAGEN_JE_TAG . ' Testfragen erreicht. Morgen geht es weiter.');
        }
    }

    /**
     * Liest den Zählerstand und erhöht auf Wunsch einen Zähler.
     *
     * @return array{tag: string, stunde: string, fragen: int, falsch: int}
     */
    private function stand(?string $erhoehen = null): array
    {
        if (!is_dir($this->ordner) && !@mkdir($this->ordner, 0700) && !is_dir($this->ordner)) {
            throw new \RuntimeException('Zählerordner lässt sich nicht anlegen');
        }
        $datei = fopen("$this->ordner/zaehler.json", 'c+');
        if (!$datei || !flock($datei, LOCK_EX)) {
            throw new \RuntimeException('Zähler lässt sich nicht öffnen');
        }

        try {
            $alt = json_decode((string) stream_get_contents($datei), true) ?: [];
            $tag = date('Y-m-d');
            $stunde = date('Y-m-d H');
            $neu = [
                'tag' => $tag,
                'stunde' => $stunde,
                'fragen' => ($alt['tag'] ?? '') === $tag ? (int) $alt['fragen'] : 0,
                'falsch' => ($alt['stunde'] ?? '') === $stunde ? (int) $alt['falsch'] : 0,
            ];
            if (null !== $erhoehen) {
                ++$neu[$erhoehen];
                ftruncate($datei, 0);
                rewind($datei);
                fwrite($datei, (string) json_encode($neu));
            }

            return $neu;
        } finally {
            fclose($datei);
        }
    }
}
