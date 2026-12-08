<?php

declare(strict_types=1);

namespace Schulwegplan\Testbot;

use Anthropic\Client;
use Anthropic\Core\Exceptions\APIException;

/**
 * Stellt die Anfrage an Claude zusammen und macht aus der Antwort Textteile mit Quellen.
 *
 * Claude bekommt die Texte der Website als „search_result“-Blöcke und nennt dadurch zu seinen Aussagen
 * die Fundstelle. Die Links setzt dieses Programm und nie das Modell, erfundene Adressen gibt es so nicht.
 */
final class Antwort
{
    private const MAX_TOKEN = 4000;
    private const MAX_NACHSUCHEN = 2;
    private const WEBSITE = 'https://schulwegplan.de';

    private const WERKZEUG = [
        'name' => 'website_durchsuchen',
        'description' => 'Durchsucht schulwegplan.de und liefert weitere Textabschnitte. Nutze es, wenn die mitgelieferten Abschnitte die Frage nicht beantworten, '
            . 'zum Beispiel weil die Person andere Wörter benutzt als die Website oder weil sie sich auf eine frühere Antwort bezieht.',
        'inputSchema' => [
            'type' => 'object',
            'properties' => [
                'suchwoerter' => [
                    'type' => 'string',
                    'description' => 'Zwei bis sechs deutsche Suchwörter, am besten Fachbegriffe und Synonyme, zum Beispiel: Elternhaltestelle Hol- und Bringzone Haltverbot',
                ],
            ],
            'required' => ['suchwoerter'],
        ],
    ];

    /** @var array<string, list<array{titel: string, adresse: string}>> Seiten hinter jeder Quelle, bei Listen eine je Textblock */
    private array $orte = [];

    /** @var list<int> Nummern der Abschnitte, die Claude schon hat */
    private array $geliefert = [];

    private bool $vorauswahl = false;

    private float $kosten = 0.0;

    /** @param array<string, mixed> $index */
    public function __construct(
        private readonly Client $claude,
        private readonly Auswahl $auswahl,
        private readonly Suche $suche,
        private readonly array $index,
        private readonly string $anweisung,
    ) {}

    /**
     * @param list<array{frage: string, antwort: string}> $verlauf
     *
     * @return array{teile: list<array{text: string, quellen: list<int>}>, quellen: list<array{titel: string, adresse: string}>, kosten: float, vorauswahl: bool, nachgesucht: int, gekuerzt: bool}
     */
    public function geben(string $frage, array $verlauf, string $modell): array
    {
        ['effort' => $effort, 'ausweichen' => $ausweichen] = Modelle::LISTE[$modell];
        $nachrichten = $this->nachrichten($frage, $verlauf);

        for ($nachgesucht = 0; ; ++$nachgesucht) {
            $antwort = $this->claude->beta->messages->create(
                model: $modell,
                maxTokens: self::MAX_TOKEN,
                system: $this->anweisung,
                messages: $nachrichten,
                tools: [self::WERKZEUG],
                toolChoice: ['type' => $nachgesucht < self::MAX_NACHSUCHEN ? 'auto' : 'none'],
                outputConfig: ['effort' => $effort],
                fallbacks: $ausweichen ? 'default' : null,
                betas: $ausweichen ? ['server-side-fallback-2026-07-01'] : null,
            );
            $this->kosten += Modelle::kosten($modell, $antwort->usage);

            if ('tool_use' !== $antwort->stopReason) {
                break;
            }
            $nachrichten[] = ['role' => 'assistant', 'content' => $antwort->content];
            $nachrichten[] = ['role' => 'user', 'content' => $this->nachsuchen($antwort->content)];
        }

        if ('refusal' === $antwort->stopReason) {
            throw new Abgewiesen(422, 'abgelehnt', 'Diese Frage beantwortet die KI nicht. Formuliere sie anders oder schreib uns über die Kontaktseite.');
        }
        [$teile, $quellen] = $this->teile($antwort->content);
        if (!$teile) {
            throw new Abgewiesen(502, 'leer', 'Die KI hat keine Antwort geliefert. Versuch es bitte noch einmal.');
        }

        return [
            'teile' => $teile,
            'quellen' => $quellen,
            'kosten' => round($this->kosten, 6),
            'vorauswahl' => $this->vorauswahl,
            'nachgesucht' => $nachgesucht,
            'gekuerzt' => 'max_tokens' === $antwort->stopReason,
        ];
    }

    /**
     * @param list<array{frage: string, antwort: string}> $verlauf
     *
     * @return list<array<string, mixed>>
     */
    private function nachrichten(string $frage, array $verlauf): array
    {
        // Der Anfang ist bei jeder Frage gleich. Claude merkt ihn sich fünf Minuten lang, das senkt die Kosten.
        $anfang = [$this->liste('Übersicht aller Seiten', $this->index['seiten']) + ['cacheControl' => ['type' => 'ephemeral']]];

        $nachrichten = [];
        foreach ($verlauf as $runde) {
            $nachrichten[] = ['role' => 'user', 'content' => [...$anfang, ['type' => 'text', 'text' => $runde['frage']]]];
            $nachrichten[] = ['role' => 'assistant', 'content' => $runde['antwort']];
            $anfang = [];
        }

        $auswahl = $this->auswaehlen($frage, $verlauf);
        $bausteine = $auswahl['bausteine'] ?? $this->index['bausteine']; // ohne Auswahl lieber der ganze Katalog
        $vorige = $verlauf ? $verlauf[array_key_last($verlauf)]['frage'] : '';
        $nachrichten[] = ['role' => 'user', 'content' => [
            ...$anfang,
            ...($bausteine ? [$this->liste('Bausteine aus dem Katalog', $bausteine)] : []),
            ...$this->abschnitte($this->suche->suchen($frage, $vorige, zuerst: $auswahl['abschnitte'] ?? [])),
            ['type' => 'text', 'text' => 'Heute ist der ' . date('d.m.Y') . ".\n\nFrage:\n" . $frage],
        ]];

        return $nachrichten;
    }

    /**
     * Klappt die Auswahl nicht, bleibt die Wortsuche.
     *
     * @param list<array{frage: string, antwort: string}> $verlauf
     *
     * @return array{abschnitte: list<int>, bausteine: list<array{adresse: string, titel: string, text: string}>}|null
     */
    private function auswaehlen(string $frage, array $verlauf): ?array
    {
        try {
            $auswahl = $this->auswahl->treffen($frage, $verlauf);
        } catch (APIException $e) {
            error_log('Testbot: Auswahl nicht möglich, ' . $e->status . ' ' . $e::class);
            $auswahl = null;
        }
        $this->vorauswahl = null !== $auswahl;
        $this->kosten += $this->auswahl->kosten();

        return $auswahl;
    }

    /**
     * @param list<object> $inhalt
     *
     * @return list<array<string, mixed>>
     */
    private function nachsuchen(array $inhalt): array
    {
        $ergebnisse = [];
        foreach ($inhalt as $block) {
            if ('tool_use' !== $block->type) {
                continue;
            }
            $suchwoerter = ((array) $block->input)['suchwoerter'] ?? '';
            $funde = $this->abschnitte($this->suche->suchen(is_string($suchwoerter) ? mb_substr($suchwoerter, 0, 200) : '', ohne: $this->geliefert, anzahl: 6));
            $ergebnisse[] = [
                'type' => 'tool_result',
                'toolUseID' => $block->id,
                'content' => $funde ?: 'Dazu gibt es auf der Website keine weiteren Abschnitte.',
            ];
        }

        return $ergebnisse;
    }

    /**
     * @param array<int, array{adresse: string, titel: string, pfad: string, text: string}> $abschnitte
     *
     * @return list<array<string, mixed>>
     */
    private function abschnitte(array $abschnitte): array
    {
        $aus = [];
        foreach ($abschnitte as $nr => $a) {
            $titel = $a['titel'] . ('' !== $a['pfad'] ? ' › ' . $a['pfad'] : '');
            $this->geliefert[] = $nr;
            $this->orte[self::WEBSITE . $a['adresse']] = [['titel' => $titel, 'adresse' => $a['adresse']]];
            $aus[] = [
                'type' => 'search_result',
                'source' => self::WEBSITE . $a['adresse'],
                'title' => $titel,
                'content' => [['type' => 'text', 'text' => $a['text']]],
                'citations' => ['enabled' => true],
            ];
        }

        return $aus;
    }

    /**
     * Eine Liste mit einem Textblock je Eintrag. So lässt sich später jeder Eintrag einzeln verlinken.
     *
     * @param list<array{adresse: string, titel: string, text: string}> $eintraege
     *
     * @return array<string, mixed>
     */
    private function liste(string $titel, array $eintraege): array
    {
        $this->orte[$titel] = array_map(static fn (array $e): array => ['titel' => $e['titel'], 'adresse' => $e['adresse']], $eintraege);

        return [
            'type' => 'search_result',
            'source' => $titel,
            'title' => $titel,
            'content' => array_map(static fn (array $e): array => ['type' => 'text', 'text' => $e['text']], $eintraege),
            'citations' => ['enabled' => true],
        ];
    }

    /**
     * @param list<object> $inhalt
     *
     * @return array{list<array{text: string, quellen: list<int>}>, list<array{titel: string, adresse: string}>}
     */
    private function teile(array $inhalt): array
    {
        $teile = [];
        $quellen = [];
        foreach ($inhalt as $block) {
            if ('text' !== $block->type || '' === $block->text) {
                continue;
            }
            $nummern = [];
            foreach ($block->citations ?? [] as $zitat) {
                if ('search_result_location' !== $zitat->type) {
                    continue;
                }
                $orte = $this->orte[$zitat->source] ?? [];
                if (count($orte) > 1) {
                    $orte = array_slice($orte, $zitat->startBlockIndex, min(5, $zitat->endBlockIndex - $zitat->startBlockIndex));
                }
                foreach ($orte as $ort) {
                    $quellen[$ort['adresse']] ??= $ort;
                    $nummern[] = (int) array_search($ort['adresse'], array_keys($quellen), true) + 1;
                }
            }
            $teile[] = ['text' => $block->text, 'quellen' => array_values(array_unique($nummern))];
        }

        return [$teile, array_values($quellen)];
    }
}
