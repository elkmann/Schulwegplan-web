# CLAUDE.md – schulwegplan-web

Relaunch von schulwegplan.de (SchulwegNAVI). Der Gesamtplan steht in `PLAN.md`, die Phasen werden der Reihe nach umgesetzt.
Technische Hinweise zu Astro stehen in `AGENTS.md`.

## Sprache

- Antworten, Commit-Nachrichten, Code-Kommentare und Inhalte auf **Deutsch**.
- Bezeichner im eigenen Code dürfen deutsch sein (`bereich`, `reihenfolge`, `zugang`). Framework-APIs bleiben englisch.
- Leserinnen und Leser werden **geduzt** („Hier findest du …“), wie in den Notion-Texten. Das gilt für alle Seiten, Buttons und Meldungen. Für Personengruppen wird gegendert, möglichst neutral („Lehrkräfte“, „Beteiligte“), sonst mit Doppelpunkt („Schüler:innen“) wie in den Notion-Texten.

## Speicherort

- Das Projekt liegt ausschließlich in diesem Ordner (`SchulwegNAVI/schulwegplan-relaunch`). Keine Dateien in andere Verzeichnisse auslagern.
- Zugangsdaten stehen in `.env` hier im Projektordner (von Git ausgeschlossen).

## Stack

- Astro 7 + Starlight, statischer Output (`output: 'static'`, `trailingSlash: 'always'`, Sprache `de`).
- Node.js liegt unter `~/.local/node/bin`. Vor `npm`-Befehlen: `export PATH="$HOME/.local/node/bin:$PATH"`.
- Entwicklung: `npm run dev` (http://localhost:4321), Build: `npm run build` → `dist/`.
- Hosting: All-Inkl per FTP (Phase 7). Zur Laufzeit gibt es keine Server-Abhängigkeit.

## Inhalte

- Seiten liegen in `src/content/docs/`. Starlight schreibt diesen Ordner und den Collection-Namen `docs` fest vor. Fachlich ist das die Collection „seiten“ aus PLAN.md.
- Das Schema steht in `src/content.config.ts`. Pflichtfelder sind `title` und `description`, dazu kommen `bereich`, `reihenfolge`, `parent`, `zugang`, `tags`, `bild` und `aktualisiert`.
- Die Seitenleiste wird je Bereich aus den Ordnern erzeugt und nach `reihenfolge` sortiert (`src/seitenleiste.ts`). `sidebar.order` wird nicht verwendet.
- Die Hauptnavigation, der CTA und die Links in der Fußzeile werden zentral in `src/navigation.ts` gepflegt.
- Bilder liegen unter `public/medien/<slug>/`, vorzugsweise als WebP mit Alt-Text.
- Nach dem Notion-Export (Phase 2) ist **Git die Quelle der Wahrheit**. Notion ist dann nicht mehr maßgeblich.

## Pfadregeln

- URLs nur in Kleinbuchstaben, Wörter mit Bindestrich getrennt, keine Umlaute oder ß: `ä→ae`, `ö→oe`, `ü→ue`, `ß→ss`, `&→und`.
- Jede URL endet mit `/`.
- Struktur: `/grundlagen/…`, `/kommunen/…`, `/schulen/…`, `/eltern/…`, `/bausteine/<slug>/`. Rechtliche Seiten liegen auf der Wurzelebene.
- Wird ein alter Pfad geändert, kommt eine 301-Weiterleitung in `public/.htaccess` (Phase 6).

## Design-Tokens

- Alle Farben und Schriften stehen in `src/styles/tokens.css`. In Komponenten stehen keine festen Farbwerte, sondern nur `var(--swn-…)` oder `var(--sl-…)`.
- Bereichsfarben: Grundlagen grün (`--swn-grundlagen`), Kommunen braun (`--swn-kommunen`), Schulen gelb (`--swn-schulen`), Eltern blau (`--swn-eltern`). Für Hintergründe gibt es jeweils eine `-hell`-Variante.
- Die Markenfarbe ist Gelb (`--swn-gelb`), Text auf Gelb ist immer `--swn-braun`.
- Schrift: Atkinson Hyperlegible, selbst gehostet über `@fontsource`. **Keine Google-Fonts-Einbindung, keine externen CDNs.**
- Hell- und Dunkelmodus müssen beide funktionieren. Kontraste nach WCAG 2.1 AA.

## Komponenten (`src/components/`)

- `Kopfzeile.astro`, `Seitentitel.astro` (Brotkrümel, Bereichsfarbe, Zugangs-Badge) und `Fusszeile.astro` ersetzen die Starlight-Komponenten Header, PageTitle und Footer.
- `Zielgruppenkachel.astro` und `Kachelraster.astro` werden für Einstiegskacheln verwendet.
- Interaktivität nur als kleine Insel, wo sie wirklich nötig ist (z. B. der Filterkatalog in Phase 3).

## Datenschutz und Sicherheit

- **Im Browser werden keine Daten gespeichert, außer dem Filterzustand** (in der URL, notfalls in `localStorage`). Ausnahme ab Phase 4: die Supabase-Auth-Sitzung.
- Kein Tracking, keine Cookies von Dritten, keine externen Skripte.
- Der Supabase-Service-Key wird nur lokal (`.env`, nicht im Git) oder als GitHub-Secret verwendet und landet nie im Frontend.
- Geschützte Inhalte (`zugang: basic|pro`) dürfen ab Phase 4 nicht im ausgelieferten HTML stehen.

## Arbeitsweise

- Jede Phase endet mit einem lauffähigen Stand (`npm run build` ohne Fehler) und einem Commit.
- Neue Meta-Descriptions, die Claude formuliert, werden Carsten zur Freigabe vorgelegt, bevor sie veröffentlicht werden.
