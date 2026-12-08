<?php

declare(strict_types=1);

namespace Schulwegplan\Testbot;

/** Zerlegt deutsche Texte in Wortstämme, damit „Elterntaxis“ auch „Elterntaxi“ findet. */
final class Text
{
    /** Wörter ohne eigenen Suchwert, klein geschrieben und mit aufgelösten Umlauten. */
    private const STOPP = <<<'WOERTER'
        aber alle allem allen aller alles als also am an ander andere anderem anderen anderer anderes auch auf aus
        bei beim bekomme bekommen bin bis bist bitte brauche brauchen da dabei dafuer damit danach danke dann daran
        darauf darf darueber das dass dein deine deinem deinen deiner dem den denen denn der deren des deshalb dessen
        dich die dies diese diesem diesen dieser dieses dir doch dort du duerfen durch ein eine einem einen einer
        eines einige einigen er es etwa etwas euch euer eure eurem euren eurer frage fragen fuer funktioniert gab gar
        geben gegen gehoert geht genau genug gerade gern gibt ging habe haben habt hallo hat hatte hatten hier hin
        hinter ich ihm ihn ihnen ihr ihre ihrem ihren ihrer im immer in innen ins ist ja jede jedem jeden jeder jedes
        jetzt kann kannst kein keine keinem keinen keiner koennen koennt konnte lassen machen macht man manche mehr
        mein meine meinem meinen meiner mich mir mit moechte morgens muessen muss musst nach nicht nichts noch nun
        nur ob oder oft ohne sage sagen sehr sein seine seinem seinen seiner seit sich sie sind so solche soll sollen
        sollte sollten sondern sonst sowie tun ueber um und uns unser unsere unserem unseren unserer unter viel viele
        vielen vom von vor waere war waren warum was weg wegen weil weiter welche welchem welchen welcher welches wem
        wen wenn wer werde werden wie wieder will wir wird wirst wo wollen womit woran wozu wurde wurden zu zum zur
        zwar zwischen
        WOERTER;

    private const UMLAUTE = [
        'ä' => 'ae', 'ö' => 'oe', 'ü' => 'ue', 'ß' => 'ss',
        "a\u{0308}" => 'ae', "o\u{0308}" => 'oe', "u\u{0308}" => 'ue', // in zwei Zeichen zerlegte Umlaute (macOS)
        'é' => 'e', 'è' => 'e', 'ê' => 'e', 'á' => 'a', 'à' => 'a', 'ç' => 'c', 'ğ' => 'g', 'ı' => 'i', 'ş' => 's',
        "\u{00AD}" => '', // weiche Trennzeichen
    ];

    /** @return list<string> */
    public static function staemme(string $text): array
    {
        static $stopp = null;
        $stopp ??= array_flip((array) preg_split('/\s+/', trim(self::STOPP)));

        preg_match_all('/[a-z0-9]+/', strtr(mb_strtolower($text, 'UTF-8'), self::UMLAUTE), $treffer);
        $aus = [];
        foreach ($treffer[0] as $wort) {
            if (isset($stopp[$wort]) || (strlen($wort) < 2 && !ctype_digit($wort))) {
                continue;
            }
            $aus[] = self::stamm($wort);
        }

        return $aus;
    }

    /** Wortstamm nach dem Verfahren CISTEM (Weißweiler und Fraser, 2017). */
    private static function stamm(string $wort): string
    {
        $wort = strtr($wort, ['ae' => 'a', 'oe' => 'o', 'ue' => 'u']);
        if (strlen($wort) >= 6 && str_starts_with($wort, 'ge')) {
            $wort = substr($wort, 2);
        }
        $wort = str_replace(['sch', 'ei', 'ie'], ['$', '%', '&'], $wort);
        $wort = (string) preg_replace('/(.)\1/', '$1*', $wort);
        while (strlen($wort) > 3) {
            if (strlen($wort) > 5 && preg_match('/(e[mr]|nd)$/', $wort)) {
                $wort = substr($wort, 0, -2);
            } elseif (preg_match('/[tesn]$/', $wort)) {
                $wort = substr($wort, 0, -1);
            } else {
                break;
            }
        }
        $wort = (string) preg_replace('/(.)\*/', '$1$1', $wort);

        return str_replace(['$', '%', '&'], ['sch', 'ei', 'ie'], $wort);
    }
}
