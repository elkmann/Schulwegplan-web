# Veröffentlichung schulwegplan.de

Stand: 27.11.2026

Die Website wird auf GitHub gebaut und per verschlüsseltem FTP auf den All-Inkl-Webspace geladen.
Es gibt zwei Ziele:

| Ziel | Adresse | Wann | Suchmaschinen |
|---|---|---|---|
| **Vorschau** | `neu.schulwegplan.de` | automatisch bei jedem Commit auf `main` | gesperrt (`noindex`, `robots.txt`) |
| **Live** | `schulwegplan.de` | nur von Hand: GitHub → Actions → „Website veröffentlichen“ → Ziel `live` | erlaubt |

Der Ablauf steht in `.github/workflows/veroeffentlichen.yml`: Daten aus Supabase holen → Astro bauen → Suche (Pagefind) → prüfen → Upload mit `lftp mirror`.

---

## Einmalige Einrichtung

### 1. GitHub-Repo anlegen (du, im Browser)

1. Auf github.com oben rechts **+** → **New repository**.
2. Name: `schulwegplan-web`, Sichtbarkeit **Private**.
3. **Nichts** ankreuzen (kein README, keine .gitignore, keine Lizenz), dann **Create repository**.
4. Die Adresse des Repos an Claude geben (z. B. `https://github.com/<dein-name>/schulwegplan-web`). Claude überträgt dann den Code. Beim ersten Übertragen fragt Git einmal nach deiner GitHub-Anmeldung.

### 2. Ordner, Subdomain und FTP-Zugang bei All-Inkl (du, im KAS)

Tatsächliche Ordnerstruktur auf dem Webspace (geprüft am 06.12.2026) – der FTP-Zugang für GitHub beginnt im Ordner, den All-Inkl für die Subdomain angelegt hat:

```
/neu.schulwegplan.de/      ← Wurzel des FTP-Zugangs für GitHub
   ├── vorschau/           ← neu.schulwegplan.de
   └── live/               ← schulwegplan.de und www.schulwegplan.de
```

Im KAS gehören also `neu.schulwegplan.de` → `/neu.schulwegplan.de/vorschau/` und `schulwegplan.de` → `/neu.schulwegplan.de/live/`. Der Ordnername ist nur intern und für Besucher unsichtbar.

1. KAS → **Dateien** (oder per FTP-Programm): Ordner `vorschau/` und `live/` im Wurzelordner des FTP-Zugangs anlegen (bei uns `/neu.schulwegplan.de/`; der Workflow legt sie sonst selbst an).
2. KAS → **Domain** → **Subdomain anlegen**: `neu` bei `schulwegplan.de`, Zielverzeichnis `/neu.schulwegplan.de/vorschau/`. **SSL** (Let’s Encrypt) aktivieren.
3. KAS → **FTP** → **Neuer FTP-Benutzer**, Verzeichnis **`/neu.schulwegplan.de/`**. Dieser Zugang sieht nur diesen Ordner, nicht den restlichen Webspace (z. B. die Schulwegcheck-App).
   Notieren: Server (z. B. `w0xxxxxx.kasserver.com`), Benutzername, Passwort.

### 3. DNS bei Cloudflare (du)

Die Nameserver von schulwegplan.de zeigen derzeit auf Cloudflare. Damit `neu.schulwegplan.de` bei All-Inkl ankommt:

1. Im KAS die **IP-Adresse des Servers** nachsehen (Tools → Server-Informationen, oder bei der Subdomain).
2. Cloudflare → schulwegplan.de → **DNS** → **Add record**: Typ `A`, Name `neu`, IPv4 = All-Inkl-IP, **Proxy aus** (graue Wolke, „DNS only“), damit Let’s Encrypt bei All-Inkl funktioniert.
3. Falls All-Inkl auch eine IPv6-Adresse nennt: zusätzlich einen `AAAA`-Eintrag.

Die eigentliche Umstellung von schulwegplan.de selbst kommt erst in Phase 8.

### 4. Secrets bei GitHub eintragen (du)

GitHub → Repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Diese sieben Einträge anlegen:

| Name | Wert | Woher |
|---|---|---|
| `SUPABASE_URL` | `https://qlvxmqdnuybueupdbzcy.supabase.co` | fest |
| `SUPABASE_SECRET_KEY` | der „default“ Secret Key | Supabase → Project Settings → API Keys |
| `FTP_SERVER` | z. B. `w0xxxxxx.kasserver.com` | All-Inkl KAS → FTP |
| `FTP_BENUTZER` | FTP-Benutzername aus Schritt 2 | All-Inkl KAS → FTP |
| `FTP_PASSWORT` | FTP-Passwort aus Schritt 2 | All-Inkl KAS → FTP |
| `FTP_ORDNER_VORSCHAU` | `/vorschau/` | Ordnerstruktur aus Schritt 2 |
| `FTP_ORDNER_LIVE` | `/live/` | Ordnerstruktur aus Schritt 2 |

Aus Sicht des FTP-Benutzers ist `/neu.schulwegplan.de/` die Wurzel. Der Workflow bricht ab, wenn ein Zielordner leer oder `/` ist, damit `--delete` nie den ganzen Bereich leert.

Claude trägt diese Werte nicht selbst ein. Zugangsdaten und Schlüssel gibst nur du ein.

### 5. Erster Lauf

GitHub → **Actions** → „Website veröffentlichen“ → **Run workflow** → Ziel `vorschau`.
Nach 2–3 Minuten ist die Seite unter `https://neu.schulwegplan.de` erreichbar.

**Prüfen auf der Vorschau:**
- Startseite, Katalog mit Filtern, Suche (oben rechts)
- eine alte Adresse, z. B. `https://neu.schulwegplan.de/kindlicheentwicklung/` → muss auf `/grundlagen/kindliche-entwicklung/` weiterleiten
- Hell/Dunkel, Handy

---

## Im Alltag

- **Texte ändern:** Datei in `src/content/docs/` bearbeiten (mit Claude Code), committen und pushen → die Vorschau aktualisiert sich automatisch.
- **Bausteine oder Atlas in Supabase geändert:** Actions → „Website veröffentlichen“ → Run workflow. Das ist der „Neu bauen“-Knopf.
- **Live schalten:** Run workflow mit Ziel `live`. Empfehlung: In GitHub unter Settings → Environments → `live` eine Freigabe („Required reviewers“) einstellen, dann muss jeder Live-Lauf bestätigt werden.

## Live-Gang (Phase 8)

Erledigt (03.12.2026): Datenschutzerklärung neu (All-Inkl, keine Cookies, kein Tracking), Kontaktseite mit E-Mail statt Tally-Formular, Meta-Descriptions freigegeben.

DNS bleibt bei **Cloudflare** – nur als Nameserver, **ohne Proxy** (graue Wolke). Damit laufen keine Besucherdaten über Cloudflare, und Let’s Encrypt bei All-Inkl funktioniert.

1. **Live-Ordner befüllen:** GitHub → Actions → „Website veröffentlichen“ → Run workflow → Ziel `live`. Lädt nach `/neu.schulwegplan.de/live/`; die alte Seite bleibt bis Schritt 3 erreichbar.
2. **KAS → Domain:** `schulwegplan.de` bearbeiten, Zielverzeichnis `/neu.schulwegplan.de/live/`. Falls `www` als eigene Subdomain existiert: ebenfalls auf `/neu.schulwegplan.de/live/` (die `.htaccess` leitet www → ohne www weiter).
3. **Cloudflare → DNS:** Die bisherigen Einträge für `schulwegplan.de` (`@`) und `www` (zeigen heute auf bullet.so) löschen bzw. ändern auf: Typ `A`, Ziel `85.13.140.164`, **Proxy aus**. Unter Rules/Workers/Page Rules alte Weiterleitungen für schulwegplan.de entfernen.
4. **KAS → SSL:** Für `schulwegplan.de` und `www.schulwegplan.de` Let’s Encrypt aktivieren, sobald die DNS-Einträge greifen (meist wenige Minuten). Bis dahin kann der Browser kurz eine Zertifikatswarnung zeigen.
5. **Prüfen:** Startseite, einige alte Adressen (Weiterleitungen), `robots.txt` (muss erlauben), Sitemap. Danach in der Google Search Console die Sitemap `https://schulwegplan.de/sitemap-index.xml` einreichen.
6. bullet.so/Notion-Veröffentlichung kündigen bzw. abschalten, erst nachdem alles läuft.
