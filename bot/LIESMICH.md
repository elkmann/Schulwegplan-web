# Testbot

Eine Frage-und-Antwort-Hilfe zum Ausprobieren. Sie läuft **nur auf der Vorschau**: <https://neu.schulwegplan.de/testbot/>. Die Live-Seite enthält nichts davon. Ob und wie der Bot live geht, entscheidet Carsten nach dem Test.

## So antwortet er

1. Jemand gibt auf der Testseite den Zugangscode ein und stellt eine Frage.
2. Ein kleines Modell (Haiku 5.5) wählt aus dem Inhaltsverzeichnis der Website die passenden Abschnitte und Bausteine aus. Eine Wortsuche ergänzt bis zu drei Abschnitte und springt ein, wenn die Auswahl ausfällt.
3. Opus 5.5 oder Haiku 5.5 schreibt daraus die Antwort, je nach Einstellung auf der Testseite. Das Modell bekommt nur Texte der Website und kann höchstens zweimal nachsuchen.
4. Die Links zu den Fundstellen setzt das Programm und nie die KI. Erfundene Adressen gibt es deshalb nicht.

Der Bot kennt genau das, was auf der gebauten Website steht. Bei jedem Veröffentlichen der Vorschau entsteht sein Textindex neu.

## Einrichten (einmalig, macht Carsten)

Claude trägt keine Zugangsdaten ein. Schlüssel und Zugangscode gibst nur du ein, und zwar bei GitHub. Nie in den Chat kopieren.

### 1. Konto und Guthaben

Die KI läuft über ein Konto in der **Claude Console**. Es wird getrennt vom normalen Claude-Tarif abgerechnet.

1. Auf <https://platform.claude.com> mit derselben E-Mail-Adresse anmelden wie bei claude.ai und beim ersten Mal eine Organisation anlegen.
2. Guthaben, je nach Tarif:
   - **Max, Ultra oder Team:** Im Tarif sind jeden Monat API-Guthaben enthalten (Max 100, Ultra 200 US-Dollar). Im Browser auf claude.ai → **Settings** → **Billing** → Abschnitt **API credits** → **Link organization** → die Organisation aus Schritt 1 wählen → **Link organization**. Eine Zahlungsart ist nicht nötig. Die Verknüpfung lässt sich später nur über den Support ändern ([Anleitung](https://support.claude.com/en/articles/17154008-monthly-api-credits-for-max-ultra-and-team-plans)).
   - **Pro oder kostenlos:** <https://platform.claude.com/spending/billing> → **Buy credits** → einen kleinen Betrag kaufen, 10 US-Dollar reichen für den Test. **Auto-reload** ausgeschaltet lassen, dann kann nie mehr als dieser Betrag weg sein ([Anleitung](https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage)).
3. Obergrenze: <https://platform.claude.com/spending/spend-limits> → neben **Monthly spend limit** auf **Set limit** (oder **Adjust limit**) → 20 eintragen und speichern.

### 2. Schlüssel

<https://platform.claude.com/keys/api-keys> → **Create key**. Fragt das Fenster zuerst, wofür: **Somewhere else** oder **Continue with an API key**. Dann:

| Feld | Eintrag |
|---|---|
| Name | `schulwegplan-testbot` |
| Expires | eigene Dauer, 90 Tage (danach läuft der Schlüssel von selbst ab) |
| Linked account | dein Name mit dem Zusatz „(you)“ |
| Scope | der Workspace `Default` |

Die Console zeigt den Schlüssel nur einmal. Lass das Fenster offen, bis er bei GitHub eingetragen ist ([Anleitung](https://platform.claude.com/docs/en/get-api-key)).

### 3. GitHub

<https://github.com/elkmann/Schulwegplan-web/settings/secrets/actions> → **New repository secret** → Name und Wert eintragen → **Add secret**. Zwei Einträge:

| Name | Wert |
|---|---|
| `ANTHROPIC_API_KEY` | der Schlüssel, er beginnt mit `sk-ant-` |
| `BOT_ZUGANGSCODE` | ein eigener Code mit mindestens 8 Zeichen, zum Beispiel drei zufällige Wörter mit Bindestrichen |

### 4. Vorschau neu veröffentlichen

GitHub → **Actions** → „Website veröffentlichen“ → **Run workflow** → Ziel `vorschau`. Nach rund drei Minuten ist die Testseite bereit. Fehlt noch etwas, steht es als Hinweis am Lauf.

## Testen

- 20 bis 30 echte Fragen aus Kommunen, Schulen und Familien stellen, so wie sie wirklich gestellt werden. Jede Antwort bewerten und kurz notieren, was fehlt oder nicht stimmt.
- Zum Schluss **Protokoll herunterladen** und die Datei an Claude geben. Gespeichert wird nirgends etwas, nach dem Schließen der Seite ist das Gespräch weg.
- Keine Namen, Adressen oder Angaben zu einzelnen Kindern eingeben.
- Wer mittesten soll, bekommt Adresse und Zugangscode.

**Messlauf:** GitHub → Actions → „Testbot messen (kostet Geld)“ stellt die Fragen aus `test/fragen.json` und `test/grenzfaelle.json` der echten KI. Der Bericht steht danach in der Zusammenfassung des Laufs. Claude startet ihn nur, wenn Carsten zugestimmt hat.

## Kosten und Grenzen

| | |
|---|---|
| Kosten je Frage (geschätzt, noch nicht gemessen) | Opus 3 bis 6 US-Cent, Haiku unter 1 US-Cent. Die Testseite zeigt den Betrag zu jeder Antwort. |
| Fragen | höchstens 100 am Tag für alle zusammen, höchstens 600 Zeichen je Frage |
| Falsche Zugangscodes | nach 20 in einer Stunde ist der Bot bis zur nächsten vollen Stunde gesperrt |
| Messlauf | bricht beim Höchstbetrag ab, den man beim Start wählt (voreingestellt 1 US-Dollar) |
| Ausgabenlimit | stellst du im Claude-Konto ein |

## Abschalten

Sofort: den Schlüssel unter <https://platform.claude.com/keys/api-keys> löschen oder deaktivieren. Sauber: die beiden Einträge bei GitHub löschen und die Vorschau neu veröffentlichen, dann meldet die Testseite „noch nicht eingerichtet“.

## Datenschutz

- Die Frage, die letzten drei Fragen und Antworten des Gesprächs und Texte der Website gehen an die Claude-API von Anthropic in den USA. Anthropic löscht sie in der Regel innerhalb von 30 Tagen.
- Der Server bei All-Inkl speichert nur zwei Zähler (Fragen heute, falsche Codes in dieser Stunde). Fragen, Antworten und IP-Adressen schreibt das Programm nirgends hin. Das normale Zugriffsprotokoll von All-Inkl gibt es wie bei jeder Seite.
- Im Browser wird nichts gespeichert. Zugangscode und Gespräch stehen nur im Arbeitsspeicher der Seite.
- Schlüssel und Zugangscode liegen auf dem Server in `vorschau-bot/config.php`, außerhalb des Webordners und nur für den eigenen Benutzer lesbar.

## Vor einem Live-Gang klären

- Ergebnis des Tests und Wahl des Modells
- Ort der Verarbeitung (direkt bei Anthropic oder über einen Anbieter mit Verarbeitung in der EU), Auftragsverarbeitung und Datenschutzerklärung
- Schutz vor Missbrauch ohne Zugangscode, zum Beispiel Grenzen je Besuch, und ein festes Monatsbudget
- Platz auf der Website und Wortlaut des KI-Hinweises

## Aufbau

| Ort | Inhalt |
|---|---|
| `anweisung.md` | Regeln für die KI: worauf sie sich stützt, wie sie antwortet, wo ihre Grenzen sind |
| `synonyme.json` | gleichbedeutende Wörter für die Wortsuche |
| `src/` | Programm: `Endpunkt` (Annahme und Fehlermeldungen), `Schutz` (Code und Zähler), `Auswahl` (Vorauswahl), `Suche` (Wortsuche), `Antwort` (Gespräch mit Claude), `Modelle` (Einstellungen und Preise) |
| `web/frage.php` | Einstieg im Webordner, landet als `/bot/frage.php` auf der Vorschau |
| `skripte/` | `bauen.sh` (alles bauen und prüfen), `abschnitte.mjs` (Website in Abschnitte zerlegen), `paket.php` (eine Datei für den Server), `zugang.php` (Zugangsdaten), `messen.php` (Messlauf) |
| `test/` | Probefragen und automatische Prüfungen mit nachgebauter Claude-API, kostenlos |
| `../src/testbot/Testseite.astro` | die Testseite, in `astro.config.mjs` nur für die Vorschau eingebunden |

Auf dem Server liegt das Programm im Ordner `vorschau-bot/` neben dem Webordner `vorschau/`.

Auf Carstens Rechner gibt es kein PHP. Gebaut und geprüft wird auf GitHub: Jeder Push auf einen Zweig außer `main` startet „Testbot prüfen“ (mit PHP 8.3 und mit 8.5 wie auf dem Server), jeder Push auf `main` baut den Bot mit der Vorschau. Scheitert der Bot, geht die Vorschau trotzdem online, nur ohne ihn.
