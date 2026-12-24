# Relaunch schulwegplan.de – Umsetzungsplan für Claude Code

Stand: 27.11.2026 · Auftraggeber: Carsten Elkmann (SchulwegNAVI)
Ziel: schulwegplan.de ohne Cloudflare/bullet.so/Notion-Rendering neu aufbauen – schneller, schöner, günstiger, selbst gehostet.

> Diese Datei ist als Arbeitsauftrag für Claude Code gedacht. Ins Repo legen (z. B. als `PLAN.md`) und Claude Code phasenweise darauf ansetzen: „Lies PLAN.md und setze Phase 1 um.“

---

## 1. Ausgangslage (Bestandsaufnahme)

**Live-Seite heute**
- Notion-Datenbank „Schulweg NAVI / Seiten“ → bullet.so → Cloudflare. Ausgeliefert als Hugo-Seite.
- Navigation: Grundlagen · für Kommunen · für Schulen · Über mich · CTA „direkt zum Unterrichtsmaterial“.
- Auffälligkeiten:
  - „Leider nichts gefunden“ erscheint oben auf der Startseite.
  - Die Unterlinks der drei Übersichtskarten führen auf notion.so statt auf schulwegplan.de.
  - Meta-Descriptions fehlen fast überall; Open-Graph-Beschreibungen leer.
  - Uneinheitliche Pfade (`/KindlicheEntwicklung`, `/Kontakt`, `/unterricht&aktionen`, Umlaute in `/mobilitätvomkindherdenken`).
  - Kein Zugangsschutz (Basic/Pro) vorhanden.

**Notion – maßgebliche Quelle: `Schulweg NAVI / Seiten`** (nicht „Schulweg NAVI (alt)“ oder „(lemon)“)
Felder: Title, Category, Path, Publish, Parent item / Sub-item, Number (Reihenfolge), Meta Title/Description/Keywords, Tags, Page Type.
Rund 30 Seiten mit `Publish = ja`, gegliedert in:

| Bereich | Seiten (Auswahl) |
|---|---|
| Start | Startseite, Über mich, Kontakt, Impressum, Datenschutz |
| Grundlagen | Mobilität vom Kind her denken · Wenn Kinder ihren Schulweg verlieren · Risiko ohne Risikokompetenz · Kindliche Entwicklung · Kindgerechte Infrastruktur |
| Kommunen | Konzept SMM · Rollen & Akteursstruktur · Kommunikation (+ Praxisleitfaden, Werkzeuge, Quellen, Mobilitätsentscheidungen, Verhaltenspsychologie) · Evaluation |
| Schulen | Unterricht & Aktionen · Mobilitätsbildung · Jahresplan · Leitfaden weiterführende Schulen (Vision, Bestandsaufnahme, Maßnahmen, Umsetzung) |
| Eltern | Kategorie angelegt, noch ohne Seiten |

Hinweise für den Export: Einige `Parent item`-Verweise zeigen auf Seiten außerhalb der Datenbank; auf der Seite „für Schulen“ steht der Text doppelt (Spalten-Layout + Wiederholung). Medienresonanzanalyse ist unveröffentlicht.

**Supabase – Projekt „Schulwegplan“ (`qlvxmqdnuybueupdbzcy`, eu-central-1)** enthält bereits:
- `unterricht_aktionen` (64 Einträge, aus Airtable) – Name, Kurz-/Langbeschreibung, Schulstufe, Zielgruppe, Handlungsfeld, Federführung, Aufwand, Dauer, Material, Quelle, Bild (Bucket `airtable`).
- COM-B-/Toolbox-Modell: `comb_akteure`, `comb_massnahmen` (96), `comb_ansatzpunkte` (177), `comb_module` (15), `comb_jahresplan`, `comb_prinzipien`, `comb_kennzahlen` + Verknüpfungstabellen.
- Schulwegcheck/-plan: `kommunen`, `swc_*`, `swp_*` – inkl. bewährtem Muster für Gruppenpasswörter (`swc_gruppen`, Hash, nur per SQL setzbar).

---

## 2. Grundsatzentscheidung: Eigenbau oder Kirby?

| | **A) Eigenbau: Astro, statisch** (Empfehlung) | **B) Kirby CMS** |
|---|---|---|
| Inhalte | Markdown-Dateien im Git-Repo | Textdateien auf dem Server, Bearbeitung im Kirby-Panel |
| Datenbanken | Werden beim Build aus Supabase gelesen | Über „Virtual Pages“ aus Supabase möglich, aber Zusatzaufwand |
| Bearbeiten | Mit Claude Code oder optional Git-Editor (Pages CMS / Decap) | Komfortables Web-Panel, auch für Dritte |
| Hosting | Reine HTML-Dateien, z. B. All-Inkl per FTP | PHP 8.2+, läuft auf All-Inkl |
| Kosten | 0 € Software | Lizenz 99 € einmalig je Site (Basic, < 1 Mio. € Umsatz), 3 Jahre Updates |
| Ausfallrisiko | Sehr gering (keine Laufzeit-Abhängigkeit) | Gering, PHP-Updates nötig |
| SEO/Tempo | Optimal | Sehr gut |

**Wichtig:** Kirby „auf Basis von Supabase“ passt nur halb – Kirby speichert Inhalte als Dateien. Supabase wäre dort nur für die Datenbanken zuständig. Kirby lohnt sich vor allem, wenn künftig andere Personen ohne Git Texte pflegen sollen.

**Empfehlung A**, weil:
- Supabase wird nur beim Bauen gebraucht → die Website läuft auch, wenn Supabase pausiert oder der Tarif wechselt. Das entschärft die Kostenfrage.
- Filtern/Sortieren von 64 (später einige hundert) Einträgen geht vollständig im Browser über eine statische JSON-Datei – schnell, keine API-Aufrufe, datenschutzfreundlich.
- Gleiches Hosting und gleicher Workflow wie die Schulwegcheck-App (All-Inkl, FTP).

> **Entschieden (27.11.2026):** Variante A mit Astro. Basis ist **Astro Starlight** (Doku-Layout mit Seitenleiste, Suche, Hell/Dunkel-Modus, Barrierefreiheit). Das eigene Design kommt obendrauf, angelehnt an den Aufbau von design.visa.com: mehrstufige Seitenleiste, Hero, Kacheln mit kurzer Beschreibung und CTA, Theme-Schalter, Skip-Link. Übernommen werden nur diese Muster, nicht die Visa-Gestaltung oder -Marke.

---

## 3. Zielarchitektur (Variante A)

```
Notion (Redaktion, Entwürfe)  ──einmaliger Export──▶  /src/content/*.md  (Git = Quelle der Wahrheit)
Supabase „Schulwegplan“       ──beim Build lesen──▶   /src/data/*.json
                                                        │
                                              Astro-Build (lokal oder GitHub Action)
                                                        │
                                              /dist  ──FTP/lftp──▶  All-Inkl Webspace schulwegplan.de
                                                                   └─ alle Seiten statisch; geschützte Texte lädt der
                                                                      Browser nach Login aus Supabase (RLS + Lizenz)
Stripe ──Webhook──▶ Supabase Edge Function ──▶ Tabelle lizenzen
```

- **Framework:** Astro 5 mit Starlight (statisch), Content Collections mit Zod-Schema, Pagefind für die Volltextsuche (in Starlight enthalten). Geschützte Inhalte: siehe Abschnitt 4.
- **Styling:** Tailwind CSS oder schlankes eigenes CSS mit Design-Tokens.
- **Interaktivität:** nur wo nötig (Filter-Katalog) als kleine Insel mit Alpine.js oder Preact.
- **Notion bleibt** Projektmanagement- und Sammelort, ist aber nicht mehr Teil der Auslieferung.

---

## 4. Bezahlschranke mit Anmeldung (Basic / Pro)

Ziel: eine professionelle Bezahlschranke mit Konto, Bezahlung und Selbstverwaltung. Die Website selbst bleibt statisch auf All-Inkl, geschützte Inhalte kommen erst nach der Anmeldung aus Supabase.

### 4.1 Prinzip

```
Besucher:in ──▶ statische Seite (Teaser, SEO)  ──▶ „Mit Pro weiterlesen“
                         │
                 Anmeldung (Supabase Auth: Magic Link oder Passwort)
                         │
   Browser fragt geschützten Inhalt ab ──▶ Supabase-Tabelle mit RLS:
   gibt Zeilen nur zurück, wenn die Organisation der Person eine gültige Lizenz hat
```

- Geschützte Texte stehen **nicht** im ausgelieferten HTML. Der Build schreibt sie aus Git (`zugang: basic|pro`) in die Tabelle `web_inhalte`. Die statische Seite enthält nur Titel, Vorschau und einen Platzhalter.
- RLS-Funktion `hat_zugang(stufe)` prüft: angemeldet → Mitglied einer Organisation → Lizenz aktiv und `gueltig_bis >= heute` → Stufe reicht.
- Gilt genauso für Datenbankinhalte: `unterricht_aktionen.beschreibung`, `material`, `comb_*` usw. Öffentlich gibt es nur eine View mit den Vorschaufeldern.

### 4.2 Lizenzmodell für Schulen und Kommunen

Schulen und Kommunen kaufen meist nicht per Kreditkarte, sondern auf Rechnung. Deshalb zwei Wege, die in derselben Lizenztabelle landen:

| Weg | Für wen | Ablauf |
|---|---|---|
| **Online-Kauf** (Stripe Checkout) | Einzelne Lehrkräfte, Fördervereine, Büros | Plan wählen → zahlen per SEPA-Lastschrift oder Karte → Lizenz wird per Webhook sofort aktiv |
| **Auf Rechnung** | Kommunen, Schulträger, Schulen | Bestellformular → Rechnung über Papierkram (bei öffentlichen Auftraggebern ggf. als E-Rechnung/XRechnung) → Freischaltung im Admin-Bereich |

- **Organisationslizenz statt Einzelkonto:** Eine Lizenz gehört einer Organisation, z. B. „GS Wethmar“ oder „Stadt Lünen (alle Grundschulen)“. Die Organisation bekommt einen **Einladungscode** oder eine zugelassene E-Mail-Domain (z. B. `@schule.luenen.de`). Lehrkräfte registrieren sich damit selbst. Das greift dein Gruppen-Prinzip auf, mit echten Konten.
- **Laufzeit pro Schuljahr** (1.8.–31.7.) als Einmalzahlung statt Monatsabo: passt zu Haushaltsjahren und Schulplanung und vermeidet Abo-Gebühren bei Stripe.
- Optionaler Monats- oder Jahresplan für Einzelpersonen über Stripe Billing.

### 4.3 Datenmodell (Supabase-Migration)

```sql
create table organisationen (id uuid pk, name text, typ text check (typ in ('schule','kommune','buero','verein','einzel')),
  kommune_id text references kommunen(id), einladungscode text unique, email_domain text, erstellt_am timestamptz);
create table mitgliedschaften (user_id uuid references auth.users, organisation_id uuid references organisationen,
  rolle text check (rolle in ('admin','mitglied')), primary key (user_id, organisation_id));
create table lizenzen (id uuid pk, organisation_id uuid references organisationen, stufe text check (stufe in ('basic','pro')),
  gueltig_ab date, gueltig_bis date, quelle text check (quelle in ('stripe','rechnung','gratis')),
  stripe_customer_id text, stripe_subscription_id text, rechnungsnummer text, plaetze int);
create table web_inhalte (slug text pk, stufe text, titel text, inhalt_md text, aktualisiert timestamptz);
alter table unterricht_aktionen add column zugang text not null default 'offen'
  check (zugang in ('offen','basic','pro')), add column slug text unique;
-- RLS: select auf web_inhalte und geschützte Felder nur mit hat_zugang(stufe)
```

### 4.4 Bausteine der Oberfläche

- `/preise/` – Plan-Vergleich (Offen · Basic · Pro), „Online kaufen“ und „Auf Rechnung bestellen“.
- `/anmelden/`, `/registrieren/` (mit Einladungscode), `/konto/` (Lizenz, Laufzeit, Rechnungen, Mitglieder einladen für Admins).
- Paywall-Komponente: Vorschau mit ausgeblendetem Textende, Box „Weiterlesen mit Basic/Pro“, Login-Link. Angemeldete mit Lizenz sehen den vollen Text ohne Seitenwechsel.
- Pro-Badge an Karten im Katalog, Filter „nur frei verfügbare“.
- Admin-Seite (nur für dich): Organisation anlegen, Lizenz auf Rechnung freischalten, Codes erneuern, Laufzeiten im Blick.
- Supabase Edge Functions: `stripe-checkout` (Sitzung anlegen), `stripe-webhook` (Lizenz setzen/verlängern/beenden), `bestellung-rechnung` (Formular → Mail an dich).

### 4.5 Datenschutz

- Mit Konten werden E-Mail-Adressen gespeichert. Supabase-Region Frankfurt, AV-Verträge mit Supabase und Stripe abschließen, Datenschutzerklärung ergänzen.
- Nur nötige Daten: E-Mail, Organisation, Rolle. Kein Tracking, Sitzung über Supabase Auth (technisch notwendig, braucht keine Einwilligung; im Rahmen der Datenschutzerklärung prüfen). Den Cookie-Hinweis gibt es seit 24.12.2026 nur wegen Google Analytics.
- Konto selbst löschbar unter `/konto/`.

> **Offene Entscheidung 2:** Was genau ist Basic, was Pro? Vorschlag: offen = Grundlagen + Vorschau aller Bausteine; Basic = vollständige Bausteine aus öffentlich verfügbaren Quellen + Jahresplan; Pro = eigene Büro-Inhalte, Vorlagen, Toolbox-Module, COM-B-Analysen. Dazu: Preise je Stufe und Organisationstyp.

---

## 5. Informationsarchitektur & URLs

```
/                         Startseite (Hero, 3 Zielgruppen-Einstiege, Neu im NAVI)
/grundlagen/              + 5 Unterseiten
/kommunen/                Konzept · Rollen · Kommunikation (+4) · Evaluation
/schulen/                 Unterricht & Aktionen · Mobilitätsbildung · Jahresplan · Leitfaden SEK I (+4)
/eltern/                  (neu, zunächst 1 Seite „Den Schulweg gemeinsam üben“ – optional)
/bausteine/               Filterbarer Katalog Unterricht & Aktionen
/bausteine/<slug>/        Detailseite je Baustein (offen: Vorschau, sonst voll)
/preise/  /anmelden/  /registrieren/  /konto/  /admin/
/ueber-mich/  /kontakt/  /impressum/  /datenschutz/
```

Regeln: nur Kleinbuchstaben, Bindestriche, keine Umlaute (`ä→ae`). Für alle alten Pfade 301-Weiterleitungen in `.htaccess` (Liste in Phase 6).

---

## 6. Phasen für Claude Code

Jede Phase endet mit einem lauffähigen Stand und einem Commit.

### Phase 1 – Gerüst
- Astro-Projekt `schulwegplan-web` mit Starlight anlegen (TypeScript, statischer Output, `trailingSlash: 'always'`, Sprache `de`), eigene Startseite als Splash-Layout, Seitenleiste aus den Bereichen, Theme-Schalter Hell/Dunkel.
- Ordner: `src/content/seiten/`, `src/data/`, `src/components/`, `src/layouts/`, `scripts/`, `public/medien/`.
- Content Collection `seiten` mit Schema: `title, description, bereich (start|grundlagen|kommunen|schulen|eltern), reihenfolge, parent, zugang, tags[], bild?, aktualisiert`.
- Basislayout: Kopfzeile mit Logo + Hauptnavigation, Brotkrümel, Seitennavigation je Bereich, Inhaltsverzeichnis rechts (aus Überschriften), Fußzeile.
- `CLAUDE.md` mit Projektkonventionen anlegen (Sprache Deutsch, Pfadregeln, Design-Tokens, „keine Daten im Browser speichern außer Filterzustand“).

### Phase 2 – Inhalte aus Notion übernehmen
- Script `scripts/notion-export.ts` (Notion API, Integration-Token als Umgebungsvariable):
  - liest Datenbank `collection://2c371820-f861-81f4-901c-000be461b488`, nur `Publish = ja`;
  - wandelt Blöcke in Markdown (z. B. `notion-to-md`), Spalten → normaler Fluss, Callouts → `:::hinweis`, Toggles → `<details>`;
  - lädt Bilder nach `public/medien/<slug>/` herunter (Notion-Datei-URLs laufen ab);
  - schreibt Frontmatter aus den Properties, erzeugt saubere Slugs aus `Path`;
  - meldet doppelte Absätze, fehlende Eltern-Seiten und leere Meta-Descriptions in `export-bericht.md`.
- Danach ist Git die Quelle; das Script bleibt nur für Nachimporte.

### Phase 3 – Datenbanken anbinden
- Migration für `zugang`, `veroeffentlicht`, `slug` (siehe oben); Slugs aus `name` füllen.
- Script `scripts/supabase-export.ts` (läuft vor jedem Build, Service-Key nur lokal bzw. als GitHub-Secret, nie im Frontend):
  - `unterricht_aktionen` → `src/data/bausteine.json` (nur öffentliche Felder bzw. Vorschau; Vollinhalte geschützter Bausteine bleiben in Supabase);
  - Bilder aus Bucket `airtable` nach `public/medien/bausteine/` kopieren und als WebP verkleinern.
- Katalog `/bausteine/`: Karten-Raster mit Sketchnote-Bild, Filter (Klassenstufe, Beteiligte, Handlungsfeld, Aufwand, Dauer, Kosten), Sortierung (Name, Aufwand, Bewertung), Volltextsuche; Filterzustand in der URL (`?stufe=3-4&aufwand=gering`), damit Links teilbar sind.
- Detailseiten je Baustein, Querverweise zu passenden Seiten (über `handlungsfeld`/Tags).

### Phase 4 – Bezahlschranke (siehe Abschnitt 4)
- 4a Konten: Supabase Auth (Magic Link + optional Passwort), Tabellen `organisationen`, `mitgliedschaften`, `lizenzen`, RLS-Funktion `hat_zugang()`. Seiten `/anmelden/`, `/registrieren/`, `/konto/`.
- 4b Geschützte Inhalte: Build-Schritt `scripts/sync-geschuetzt.ts` schreibt Seiten mit `zugang: basic|pro` nach `web_inhalte` und entfernt ihren Volltext aus dem HTML. Paywall-Komponente lädt nach Login nach.
- 4c Rechnungskauf + Admin-Seite (ohne Stripe sofort nutzbar → erste Kommunen können starten).
- 4d Stripe: Produkte/Preise anlegen (Testmodus), Edge Functions `stripe-checkout` und `stripe-webhook`, Kundenportal von Stripe für Rechnungen/Zahlungsdaten.
- Tests: Zugriff ohne Login, mit abgelaufener Lizenz und mit falscher Stufe muss leer zurückkommen (SQL-Tests gegen RLS).

### Phase 5 – Gestaltung
- Markenelemente übernehmen: Elch „SchulwegNAVI“, gelbe Kompass-Icons.
- Illustrationen im Stil Open Peeps (wie bei den Schulwegplänen) für Hero und Bereichs-Einstiege.
- Ruhiger, Notion-naher Stil: viel Weißraum, gut lesbare Schrift (z. B. „Atkinson Hyperlegible“ oder „Inter“, selbst gehostet – keine Google-Fonts-Einbindung), Farbcodierung je Bereich (Grundlagen grün, Kommunen braun/erdig, Schulen gelb, Eltern blau – wie die Notion-Kategorien).
- Komponenten: Hero, Zielgruppen-Kachel, Baustein-Karte, Hinweis-Box, Schritt-Leiste (für Leitfaden/Phasen), Zitat, Download-Box, „Pro“-Badge.
- Startseite: drei klare Einstiege „Ich bin Kommune / Schule / Elternteil“, darunter „schnell ins Tun“ (Bausteine) und „Neu im NAVI“.

### Phase 6 – Qualität
- SEO: Meta-Title/Description je Seite (fehlende mit Claude Code formulieren, zur Freigabe vorlegen), Open-Graph-Bilder automatisch, `sitemap.xml`, strukturierte Daten (`Organization`, `Article`, `BreadcrumbList`).
- Barrierefreiheit: WCAG 2.1 AA (Kontraste, Tastaturbedienung des Filters, Alt-Texte, sprechende Linktexte).
- Performance-Ziel: Lighthouse ≥ 95 in allen Kategorien.
- 301-Weiterleitungen alter Pfade, u. a.:
  `/unterricht-and-aktionen/ → /schulen/unterricht-und-aktionen/`,
  `/mobilitatvomkindherdenken/ → /grundlagen/mobilitaet-vom-kind-her-denken/`,
  `/konzept-schulischen-mobilitatsmanagements/management/ → /kommunen/konzept/management/`,
  `/datenschutzerklarung/ → /datenschutz/`, `/uebermich/ → /ueber-mich/` (vollständige Liste aus dem Export-Bericht).
- Datenschutz: ohne Zustimmung keine Cookies und kein Tracking. Statistik mit Google Analytics nach Einwilligung (entschieden am 24.12.2026, `src/components/Einwilligung.astro`).

### Phase 7 – Veröffentlichung
- GitHub-Repo (privat) + GitHub Action: `supabase-export` → `astro build` → `pagefind` → Upload per `lftp mirror` auf All-Inkl (Zugangsdaten als Secrets).
- Zusätzlich manuell auslösbar („Neu bauen“-Knopf in GitHub), z. B. nach Änderungen in Supabase.
- Vorab unter Subdomain testen (z. B. `neu.schulwegplan.de`).

### Phase 8 – Umzug & Kündigungen
- **Erledigt am 06.12.2026:** schulwegplan.de und www zeigen auf All-Inkl. Das DNS bleibt bei Cloudflare, nur als Nameserver ohne Proxy (Einzelheiten: `VEROEFFENTLICHUNG.md`).
- Nach 14 Tagen stabilem Betrieb (ab 20.12.2026): bullet.so kündigen. Die Cloudflare-Zone **bleibt**: Dort liegt das DNS, ohne sie ist die Seite nicht erreichbar.
- Notion-Seiten im Workspace mit Hinweis „Quelle jetzt: Git-Repo“ versehen, damit nicht doppelt gepflegt wird.

---

## 7. Kosten (grob)

| Posten | heute | neu |
|---|---|---|
| bullet.so | ca. 20 €/Monat | 0 € |
| Cloudflare | – | 0 € |
| Notion | ca. 23–24 €/Monat | bleibt (Projektmanagement) |
| Airtable | herabgestuft auf kostenlos | 0 € |
| Hosting | – | vorhandener All-Inkl-Tarif |
| Astro / Starlight | – | 0 € (Open Source) |
| Supabase | Pro-Tarif mit Micro-Instanz bereits vorhanden (Organisation „Elkmann Mobilitätskonzepte“) | keine Mehrkosten – Website, Logins und Edge Functions laufen im bestehenden Projekt „Schulwegplan“ |
| Stripe | – | keine Grundgebühr; je Zahlung: EU-Karte 1,5 % + 0,25 €, SEPA-Lastschrift 0,35 €; Abos über Stripe Billing kosten zusätzlich |
| Rechnungskauf | – | 0 € extra (Papierkram vorhanden) |

---

## 8. Offene Entscheidungen (vor Phase 1 klären)

1. ~~Variante A oder B~~ → A (Astro Starlight), entschieden.
2. Zuordnung offen / Basic / Pro je Inhaltstyp und Preise (Schule, Kommune, Einzelperson).
2b. Stripe-Konto eröffnen oder vorerst nur Rechnungskauf?
3. Soll der Bereich „für Eltern“ zum Start mit einer Seite erscheinen oder später?
4. Sollen Toolbox-Inhalte (`comb_*`) schon im ersten Release auf die Website (z. B. als Pro-Bereich „Maßnahmenkatalog“) oder erst in einer zweiten Runde?
5. Bearbeitung künftig nur über Claude Code oder zusätzlich über einen Web-Editor (Pages CMS / Decap)?

---

## 9. Startprompt für Claude Code

```
Lies PLAN.md vollständig. Wir setzen Variante A mit Astro Starlight um.
Beginne mit Phase 1: lege das Astro-Starlight-Projekt an, richte die Content Collection
„seiten“ mit dem beschriebenen Schema ein, baue das Basislayout mit Navigation
für die Bereiche Grundlagen, Kommunen, Schulen und lege CLAUDE.md mit den
Konventionen an. Zeige mir danach die Startseite lokal (npm run dev) und
liste auf, was in Phase 2 an Zugangsdaten (Notion-Token) benötigt wird.
```
