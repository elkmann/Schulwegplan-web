<?php

declare(strict_types=1);

namespace Schulwegplan\Testbot;

/**
 * Wortsuche: findet Textabschnitte der Website, die dieselben oder verwandte Wörter enthalten wie die Frage.
 *
 * Sie ergänzt die Auswahl nach dem Sinn (Auswahl.php), springt ein, wenn diese ausfällt, und beantwortet
 * die Nachsuchen des Modells. Bewertet wird nach BM25 (seltene Wörter zählen mehr, Überschriften mehr als Fließtext). Dazu kommen
 * Teilwörter („Haltestelle“ findet „Elternhaltestelle“) und die Wortgruppen aus synonyme.json.
 * Die Zahlen sind mit den Fragen in test/fragen.json eingestellt.
 */
final class Suche
{
    private const K1 = 1.2;
    private const B = 0.5;
    private const GEWICHT_TITEL = 3;
    private const GEWICHT_PFAD = 4;
    private const GEWICHT_TEILWORT = 0.4;
    private const GEWICHT_SYNONYM = 0.6;
    private const GEWICHT_VORIGE_FRAGE = 0.4;

    /** Was in mehr als jedem fünften Abschnitt steht (etwa „Schule“), wird nicht auf Teilwörter erweitert. */
    private const HAEUFIG = 0.2;

    private const MAX_JE_SEITE = 5;

    /** So viele Funde der Wortsuche kommen höchstens zu den ausgewählten Abschnitten dazu. */
    private const ERGAENZUNG = 3;

    /** @param array<string, mixed> $index Ergebnis von indexBauen() */
    public function __construct(private readonly array $index) {}

    /**
     * @param array<string, mixed> $daten Ausgabe von skripte/abschnitte.mjs
     * @param list<list<string>> $synonyme Gruppen gleichbedeutender Wörter
     *
     * @return array<string, mixed>
     */
    public static function indexBauen(array $daten, array $synonyme): array
    {
        $woerter = [];
        $laengen = [];
        foreach ($daten['abschnitte'] as $nr => $a) {
            $text = Text::staemme($a['text']);
            $laengen[$nr] = count($text);
            foreach ([[$text, 1], [Text::staemme($a['titel']), self::GEWICHT_TITEL], [Text::staemme($a['pfad']), self::GEWICHT_PFAD]] as [$staemme, $gewicht]) {
                foreach ($staemme as $stamm) {
                    $woerter[$stamm][$nr] = ($woerter[$stamm][$nr] ?? 0) + $gewicht;
                }
            }
        }

        return $daten + [
            'woerter' => $woerter,
            'laengen' => $laengen,
            'mittel' => array_sum($laengen) / max(1, count($laengen)),
            'synonyme' => array_map(static fn (array $gruppe): array => array_map(Text::staemme(...), $gruppe), $synonyme),
        ];
    }

    /**
     * @param list<int> $ohne Nummern von Abschnitten, die nicht noch einmal geliefert werden sollen
     * @param list<int> $zuerst Nummern von Abschnitten, die auf jeden Fall vorn stehen
     *
     * @return array<int, array{adresse: string, titel: string, pfad: string, text: string}> beste zuerst, Schlüssel = Nummer des Abschnitts
     */
    public function suchen(string $frage, string $vorigeFrage = '', array $ohne = [], array $zuerst = [], int $anzahl = 10, int $maxZeichen = 12_000): array
    {
        $gewichte = $this->gewichte($frage);
        foreach ($this->gewichte($vorigeFrage) as $wort => $gewicht) {
            $gewichte[$wort] = max($gewichte[$wort] ?? 0, $gewicht * self::GEWICHT_VORIGE_FRAGE);
        }

        $punkte = [];
        $alle = count($this->index['abschnitte']);
        foreach ($gewichte as $wort => $gewicht) {
            $stellen = $this->index['woerter'][$wort];
            $selten = log(1 + ($alle - count($stellen) + 0.5) / (count($stellen) + 0.5));
            foreach ($stellen as $nr => $n) {
                $bremse = self::K1 * (1 - self::B + self::B * $this->index['laengen'][$nr] / $this->index['mittel']);
                $punkte[$nr] = ($punkte[$nr] ?? 0) + $gewicht * $selten * $n * (self::K1 + 1) / ($n + $bremse);
            }
        }
        arsort($punkte);
        $funde = array_keys($punkte);
        if ($zuerst) {
            $funde = [...$zuerst, ...array_slice(array_diff($funde, $zuerst), 0, self::ERGAENZUNG)];
        }

        $aus = [];
        $jeSeite = [];
        $zeichen = 0;
        foreach ($funde as $nr) {
            $a = $this->index['abschnitte'][$nr];
            $seite = strtok($a['adresse'], '#');
            $laenge = mb_strlen($a['text']);
            $zuViele = ($jeSeite[$seite] ?? 0) >= self::MAX_JE_SEITE && !in_array($nr, $zuerst, true);
            if ($zuViele || in_array($nr, $ohne, true) || ($aus && $zeichen + $laenge > $maxZeichen)) {
                continue;
            }
            $aus[$nr] = $a;
            $jeSeite[$seite] = ($jeSeite[$seite] ?? 0) + 1;
            $zeichen += $laenge;
            if (count($aus) >= $anzahl) {
                break;
            }
        }

        return $aus;
    }

    /** @return array<int|string, float> Wortstämme, die im Index vorkommen, mit ihrem Gewicht */
    private function gewichte(string $frage): array
    {
        $staemme = Text::staemme($frage);
        $aus = [];
        $setzen = function (string $wort, float $gewicht) use (&$aus): void {
            if (isset($this->index['woerter'][$wort])) {
                $aus[$wort] = max($aus[$wort] ?? 0, $gewicht);
            }
        };

        foreach ($staemme as $stamm) {
            $setzen($stamm, 1.0);
            $haeufigkeit = count($this->index['woerter'][$stamm] ?? []) / count($this->index['abschnitte']);
            if (strlen($stamm) < 5 || $haeufigkeit >= self::HAEUFIG) {
                continue;
            }
            foreach (array_keys($this->index['woerter']) as $wort) {
                $wort = (string) $wort; // reine Zahlen wie „30“ macht PHP sonst zu int
                if ($wort === $stamm) {
                    continue;
                }
                if (str_contains($wort, $stamm)) {
                    $setzen($wort, self::GEWICHT_TEILWORT * strlen($stamm) / strlen($wort));
                } elseif (strlen($wort) >= 5 && str_contains($stamm, $wort)) {
                    $setzen($wort, self::GEWICHT_TEILWORT * strlen($wort) / strlen($stamm));
                }
            }
        }

        foreach ($this->index['synonyme'] as $gruppe) {
            foreach ($gruppe as $i => $begriff) {
                if (!$begriff || array_diff($begriff, $staemme)) {
                    continue;
                }
                foreach ($gruppe as $k => $anderer) {
                    foreach ($i === $k ? [] : $anderer as $stamm) {
                        $setzen($stamm, self::GEWICHT_SYNONYM);
                    }
                }
            }
        }

        return $aus;
    }
}
