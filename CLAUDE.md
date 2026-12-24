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
- Hosting: All-Inkl per FTP, gebaut und hochgeladen von der GitHub Action `.github/workflows/veroeffentlichen.yml` (Vorschau `neu.schulwegplan.de` automatisch, Live nur von Hand). schulwegplan.de ist seit dem 06.12.2026 live. Das DNS liegt bei Cloudflare ohne Proxy (Zone nicht löschen). Anleitung: `VEROEFFENTLICHUNG.md`. `VORSCHAU=1` beim Build sperrt Suchmaschinen aus. Zur Laufzeit gibt es keine Server-Abhängigkeit, einzige Ausnahme ist der Testbot auf der Vorschau.

## Inhalte

- Seiten liegen in `src/content/docs/`. Starlight schreibt diesen Ordner und den Collection-Namen `docs` fest vor. Fachlich ist das die Collection „seiten“ aus PLAN.md.
- Das Schema steht in `src/content.config.ts`. Pflichtfelder sind `title` und `description`, dazu kommen `bereich`, `reihenfolge`, `parent`, `zugang`, `tags`, `bild` und `aktualisiert`.
- Die Seitenleiste wird je Bereich aus den Ordnern erzeugt und nach `reihenfolge` sortiert (`src/seitenleiste.ts`). `sidebar.order` wird nicht verwendet.
- Die Hauptnavigation, der CTA und die Links in der Fußzeile werden zentral in `src/navigation.ts` gepflegt.
- Die Meldungen der Suche stehen in `src/content/i18n/de.json`. Ohne diese Datei erscheinen sie auf Englisch.
- Bilder liegen unter `public/medien/<slug>/`, vorzugsweise als WebP mit Alt-Text.
- Nach dem Notion-Export (Phase 2) ist **Git die Quelle der Wahrheit**. Notion ist dann nicht mehr maßgeblich.

## Pfadregeln

- URLs nur in Kleinbuchstaben, Wörter mit Bindestrich getrennt, keine Umlaute oder ß: `ä→ae`, `ö→oe`, `ü→ue`, `ß→ss`, `&→und`.
- Jede URL endet mit `/`.
- Struktur: `/grundlagen/…`, `/kommunen/…`, `/schulen/…`, `/eltern/…`, `/bausteine/<slug>/`. Rechtliche Seiten liegen auf der Wurzelebene.
- Wird ein alter Pfad geändert, kommt eine 301-Weiterleitung in `public/.htaccess` (Phase 6).

## Design-Tokens

- Grundlage ist das Elkmann Design System in der Fassung des COM-B-Atlas (11/2026): Elch-Bildmarke in Elchbraun (`--swn-braun` #1F1907), Signalgelb (`--swn-gelb` #F5E500) als Markenfarbe, weißer Grund.
- Alle Farben und Schriften stehen in `src/styles/tokens.css`. In Komponenten stehen keine festen Farbwerte, sondern nur `var(--swn-…)` oder `var(--sl-…)`.
- **Signalgelb nur als Fläche**, Text darauf immer `--swn-braun`. Gelb ist nie Textfarbe auf Weiß. Links im Hellmodus sind `#6B5D00`.
- Bereichsfarben: Grundlagen grün (`--swn-grundlagen`), Kommunen braun (`--swn-kommunen`), Schulen ocker (`--swn-schulen`), Eltern blau (`--swn-eltern`). Für Hintergründe gibt es jeweils eine `-hell`-Variante.
- Schriften, selbst gehostet über `@fontsource`: **Viga** für Überschriften (`--swn-display`), **Atkinson Hyperlegible** für Fließtext. **Keine Google-Fonts-Einbindung, keine externen CDNs.**
- Bildmarke: `src/assets/elch.svg` auf hellem Grund, `src/assets/elch-hell.svg` im Dunkelmodus. Nie die dunkle Marke auf dunklem Grund, nicht verzerren oder umfärben.
- **Keine Figuren-Illustrationen** (z. B. Open Peeps oder Stock-Strichmännchen) – von Carsten ausdrücklich abgelehnt. Gestaltung über Typografie, Bereichsfarben, Signalgelb und die Elch-Bildmarke.
- **Bilder kommen nur von Carsten** (Zeichnungen in `public/medien/bilder/`, je `name.webp` und `name-klein.webp`, immer auf weißem Grund – auch im Dunkelmodus). Seitenbild per Frontmatter `bild`/`bildAlt` (zeigt `Seitentitel.astro` unter der Überschrift), Kachelbild per `bild` an `Zielgruppenkachel`. Hero-Bild der Startseite per `hero.image.html` in `index.mdx`, nicht per `file`: Starlight schneidet Dateien dort auf 400 × 400 Pixel zu. Neue Zuordnungen vorher vorschlagen.
- Kategorien von Karten werden mit einem farbigen **oberen** Rand (3–6 px) markiert, nicht mit einem Seitenbalken. Keine Verläufe, keine Emojis in Bedienelementen.
- Hell- und Dunkelmodus müssen beide funktionieren. Kontraste nach WCAG 2.1 AA (Text ≥ 4,5:1).

## Komponenten (`src/components/`)

- `Kopfzeile.astro` (mit Handymenü für Seiten ohne Seitenleiste), `HandyMenueFuss.astro`, `Seitentitel.astro` (Brotkrümel, Bereichsfarbe, Zugangs-Badge) und `Fusszeile.astro` ersetzen die Starlight-Komponenten Header, MobileMenuFooter, PageTitle und Footer.
- Für Inhalte (in `.mdx`-Seiten importierbar): `Zielgruppenkachel` + `Kachelraster`, `Schrittleiste` (Abläufe und Phasen), `Kernpunkte` („Auf einen Blick“), `Zitat`, `Downloadbox`, `NeuImNavi` (zuletzt aktualisierte Seiten), `Kompass` (gelbes Kompass-Icon), `BausteinKarte`.
- Interaktivität nur als kleine Insel, wo sie wirklich nötig ist (z. B. der Filterkatalog).

## Testbot (`bot/`)

- Frage-und-Antwort-Hilfe mit der Claude-API, nur auf der Vorschau unter `/testbot/`. Aufbau, Einrichtung und Grenzen stehen in `bot/LIESMICH.md`.
- **Die Live-Fassung enthält nichts davon.** Die Testseite bindet `astro.config.mjs` nur mit `VORSCHAU=1` ein, der Live-Lauf bricht ab, wenn Teile davon im Build liegen.
- Auf diesem Rechner gibt es kein PHP und es wird keins installiert. Änderungen am Bot auf einem Zweig entwickeln und pushen, dort läuft „Testbot prüfen“.
- **Jeder echte Aufruf der KI kostet Geld.** Der Lauf „Testbot messen“ startet nur nach Carstens Zustimmung. Die automatischen Prüfungen nutzen eine nachgebaute API.
- Der Bot kennt nur, was im gebauten HTML steht. Geschützte Inhalte dürfen nie in seinen Textindex gelangen.

## Datenschutz und Sicherheit

- **Im Browser werden keine Daten gespeichert, außer dem Filterzustand** (in der URL hinter „#“) und der Entscheidung zu Google Analytics (`ga-consent` in `localStorage`). Ausnahme ab Phase 4: die Supabase-Auth-Sitzung.
- **Google Analytics nur nach Zustimmung** (von Carsten am 24.12.2026 entschieden). Hinweis, Laden und Widerruf stehen in `src/components/Einwilligung.astro`. Vor der Zustimmung wird nichts von Google geladen.
- **Suchbegriffe und Filter dürfen nicht bei Google landen:** Eingaben gehören nie in den Teil der Adresse hinter „?“, und Formulare brauchen ein festes `action` (sonst meldet Google die aktuelle Adresse als Ziel mit). Nach Änderungen an Formularen oder Adressen nachmessen und mit `/datenschutz/#google-analytics` abgleichen.
- Sonst kein Tracking, keine Cookies von Dritten, keine externen Skripte.
- Der Supabase-Service-Key wird nur lokal (`.env`, nicht im Git) oder als GitHub-Secret verwendet und landet nie im Frontend.
- Geschützte Inhalte (`zugang: basic|pro`) dürfen ab Phase 4 nicht im ausgelieferten HTML stehen.

## Qualität (Phase 6)

- **Meta-Descriptions:** Jede Seite braucht eine `description` (120–160 Zeichen, geduzt). Neue Texte von Claude kommen in `freigabe-meta-descriptions.md` zur Freigabe.
- **Weiterleitungen:** `python3 scripts/weiterleitungen.py` erzeugt `public/.htaccess` (alte bullet.so-/Notion-Adressen → neue, dazu www/https und Caching). Neue Umbenennungen dort in `EINZELN` eintragen.
- **Vorschaubilder:** `node scripts/og-bilder.mjs` erzeugt `public/medien/og/<bereich>.png`; eingebunden werden sie zusammen mit den strukturierten Daten (JSON-LD) durch `src/kopfdaten.ts`.
- **Schriften:** liegen unter `public/fonts/` und werden vorgeladen (`src/styles/schriften.css`, `head` in `astro.config.mjs`).
- **Barrierefreiheit:** Überschriften ohne Sprünge (auf H1 folgt H2), Bilder mit Alt-Text oder `alt=""`, wenn sie nur schmücken. Prüfung mit axe-core (devDependency) und Lighthouse; Stand 27.11.2026: axe ohne Befund auf allen Seiten (außer einem Starlight-internen Grenzfall am Suchknopf), Lighthouse 98–100.

## Arbeitsweise

- Jede Phase endet mit einem lauffähigen Stand (`npm run build` ohne Fehler) und einem Commit.
- Neue Meta-Descriptions, die Claude formuliert, werden Carsten zur Freigabe vorgelegt, bevor sie veröffentlicht werden.
