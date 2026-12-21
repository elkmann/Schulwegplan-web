# Freigabe: Schulweg-Abfrage auf schulwegplan.de

Stand: 21.12.2026 · Vorschlag von Claude, **von Carsten am 21.12.2026 freigegeben und eingebaut** (Text und Links A, B, C). Satz C steht am Ende des Abschnitts „Zwei Kennzahlen“, nach dem Absatz unter der Tabelle.

---

## 1. Datenschutzerklärung (`src/content/docs/datenschutz.md`)

### 1a. Ergänzung im Abschnitt „Kurz gesagt“ (neuer zweiter Absatz)

> Eine Ausnahme ist die [Schulweg-Abfrage](#schulweg-abfrage) unter modalsplit.schulwegplan.de: Sie speichert die Zahlen, die Schulen eintragen, in einer Datenbank bei Supabase in Frankfurt am Main.

### 1b. Neuer Abschnitt nach „Suche“, vor „Kontakt per E-Mail“

```markdown
## Schulweg-Abfrage

Unter [modalsplit.schulwegplan.de](https://modalsplit.schulwegplan.de/) betreibe ich die Schulweg-Abfrage. Schulen zählen damit in den Klassen, wie die Kinder zur Schule kommen, und sehen das Ergebnis als Modal Split. Die Seite liegt wie schulwegplan.de bei All-Inkl, es gilt also auch hier, was unter „Hosting und Server-Logfiles“ steht. Dazu kommt Folgendes.

### Was gespeichert wird

Es gibt keine Benutzerkonten und keine Namen von Kindern oder Lehrkräften. Gespeichert werden nur:

- zur Schule: Name, Gemeinde (amtlicher Gemeindeschlüssel) und Schulform,
- zu jeder Erhebungsrunde: Titel, Art (Stichtag oder Woche) und Datum,
- zu jeder Klasse: Bezeichnung (zum Beispiel „3b“), freiwillig die Jahrgangsstufe und die Zahl der Kinder,
- je Klasse und Tag: wie viele Kinder zu Fuß, mit Rad, Roller, Bus, Bahn oder Auto gekommen sind,
- wann ein Eintrag angelegt und zuletzt geändert wurde.

Bitte trag bei Runden und Klassen keine Namen von Personen ein.

### Zugangscodes

Statt Konten gibt es Zugangscodes. Der Code für die Koordination der Schule, die Lesecodes für Kommunen, Kreise und Länder und der Code für die Verwaltung werden nur als SHA-256-Hash gespeichert, nicht im Klartext. Der Code für die Lehrkräfte ist lesbar gespeichert, damit die Koordination ihn jederzeit wieder anzeigen kann. Sie kann ihn auch jederzeit durch einen neuen ersetzen.

Der Code steht in der Adresse hinter dem Zeichen „#“. Dieser Teil wird nicht an den Webserver übertragen und steht deshalb nicht in dessen Logfiles. Zur Prüfung geht der Code verschlüsselt an die Datenbank. In deinem Browserverlauf bleibt die Adresse mit dem Code erhalten. Denk daran, wenn du ein Gerät mit anderen teilst.

### Wer was sieht

- Koordination und Lehrkräfte einer Schule sehen die Zahlen ihrer eigenen Schule.
- Kommunen, Kreise und Länder können mit einem Lesecode, den ich vergebe, die Ergebnisse der Schulen in ihrem Gebiet einzeln sehen.
- Die öffentliche Übersicht zeigt nur Summen, keine einzelnen Schulen. Eine Summe erscheint erst, wenn mindestens drei Schulen gezählt haben. Das gilt für ganz Deutschland ebenso wie für jedes Land, jeden Kreis und jede Kommune.
- Ich selbst sehe in der Verwaltung alle angemeldeten Schulen, um die Abfrage zu betreuen.

### Datenbank bei Supabase

Die Daten liegen in einer Datenbank von Supabase (Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapur 049513). Datenbank und Sicherungen liegen in einem Rechenzentrum in Frankfurt am Main (Amazon Web Services, Region eu-central-1). Dein Browser ruft die Datenbank direkt auf. Die Anfragen laufen dabei über das Netz von Cloudflare, das Supabase für seine Schnittstelle nutzt. Supabase protokolliert jede Anfrage mit IP-Adresse, Zeitpunkt, aufgerufener Funktion und Browserkennung und löscht diese Protokolle nach sieben Tagen.

Mit Supabase besteht ein Vertrag zur Auftragsverarbeitung nach Art. 28 DSGVO. Supabase hat seinen Sitz außerhalb der EU und setzt Dienstleister unter anderem in den USA ein. Daten wie diese Protokolle oder Support-Anfragen können deshalb auch außerhalb der EU verarbeitet werden. Grundlage dafür sind die Standardvertragsklauseln der EU-Kommission, die Teil dieses Vertrags sind.

### Speicherdauer und Löschung

Die Daten bleiben gespeichert, solange die Schule die Abfrage nutzt. Die Koordination kann Runden jederzeit selbst löschen, mit allen Klassen und Zahlen darin. Soll eine Schule ganz gelöscht werden, genügt eine E-Mail an [info@elkmann.ruhr](mailto:info@elkmann.ruhr). Aus den täglichen Sicherungen verschwinden gelöschte Daten spätestens nach sieben Tagen.

### Cookies, Speicher im Browser und Schriften

Die Schulweg-Abfrage setzt keine Cookies, nutzt kein Tracking und speichert nichts dauerhaft in deinem Browser. Schriften, Bilder und Programmcode liegen auf dem Server bei All-Inkl. Außer der Datenbank bei Supabase wird nichts von fremden Servern geladen.

### Rechtsgrundlage

Die eingetragenen Zahlen beziehen sich auf Klassen, nicht auf einzelne Kinder. Soweit trotzdem personenbezogene Daten anfallen, etwa in den Protokollen, ist die Rechtsgrundlage mein berechtigtes Interesse, Schulen ein einfaches Werkzeug für die Erhebung bereitzustellen, anonyme Vergleichswerte zu bilden und die Abfrage sicher zu betreiben (Art. 6 Abs. 1 lit. f DSGVO).
```

Dazu im Kopf der Datei: `aktualisiert: 2026-12-21`. Der Satz „Stand: Dezember 2026“ bleibt.

### Belege für die Angaben

| Angabe | Geprüft in |
|---|---|
| Gespeicherte Felder | Live-Datenbank, Spalten der Tabellen `ms_` (21.12.2026) |
| Codes als Hash, Lehrkräfte-Code lesbar | `ms_schulen.code_lehrkraefte` ist Klartext, alle anderen `…_hash` |
| Region | Supabase-Projekt „Schulwegplan“: `eu-central-1` = Frankfurt |
| Summen ab 3 Schulen | `ms_uebersicht` (Länder, Kreise, Kommunen) und `app.js` (Gesamtsumme) |
| Löschen | `ms_runde_loeschen` (Koordination), keine Funktion zum Löschen einer Schule |
| Kein Cookie, nichts dauerhaft im Browser | `app.js`: nur `sessionStorage` in der Verwaltungsansicht |
| Keine fremden Server | Content-Security-Policy in `public/.htaccess`: nur eigene Dateien und die Supabase-Adresse |
| Supabase-Vertragspartner, AV-Vertrag, Standardvertragsklauseln | supabase.com/terms (Abschnitt 1 j, 7 b), supabase.com/legal/dpa (6.1, 12) |
| Protokolle 7 Tage | supabase.com/pricing, Pro-Plan: „Log retention (API & Database) 7 days“. Das Projekt läuft im Pro-Plan |
| Sicherungen 7 Tage | Supabase-Doku „Database Backups“, Pro-Plan |
| Cloudflare vor der Schnittstelle | Supabase-Doku „Query logs“: API-Gateway-Logs laufen über Cloudflare |

---

## 2. Links auf die Schulweg-Abfrage

### A. Startseite Schulen (`/schulen/`), neuer Abschnitt nach „Wähle deinen Einstieg“ *(Empfehlung)*

```markdown
## Schulweg zählen

Wie kommen die Kinder an deiner Schule zur Schule? Mit der **Schulweg-Abfrage** zählt jede Klasse in wenigen Minuten per Handzeichen, Zaubersternen oder Strichliste. Du trägst nur Zahlen ein und siehst sofort den Modal Split jeder Klasse und der ganzen Schule. Ohne Konto und ohne Namen von Kindern, Vorlagen zum Ausdrucken inklusive.

[Zur Schulweg-Abfrage](https://modalsplit.schulwegplan.de/)
```

Dazu in „Alle Seiten im Überblick“:
`- [Schulweg-Abfrage](https://modalsplit.schulwegplan.de/) – Verkehrsmittel in den Klassen zählen und den Modal Split sehen`

### B. Leitfaden weiterführende Schulen → Bestandsaufnahme

Nach der Methodentabelle:

```markdown
Für die Verkehrsmittel-Erhebung gibt es die [Schulweg-Abfrage](https://modalsplit.schulwegplan.de/): Die Klassen zählen per Handzeichen oder Strichliste, die Lehrkräfte tragen die Zahlen ein, und die Schule sieht aktiven Anteil und Elterntaxi-Quote sofort.
```

### C. Kommunen → Evaluation, nach der Tabelle „Zwei Kennzahlen“

```markdown
Beide Kennzahlen liefert die [Schulweg-Abfrage](https://modalsplit.schulwegplan.de/). Schulen zählen dort in den Klassen. Kommunen, Kreise und Länder bekommen auf Anfrage einen Lesezugang für die Schulen in ihrem Gebiet.
```
