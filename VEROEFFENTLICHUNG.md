# Veröffentlichung schulwegplan.de

Stand: 24.12.2026

Die Website wird auf GitHub gebaut und per verschlüsseltem FTP auf den All-Inkl-Webspace geladen.
Es gibt zwei Ziele:

| Ziel | Adresse | Wann | Suchmaschinen |
|---|---|---|---|
| **Vorschau** | `neu.schulwegplan.de` | automatisch bei jedem Commit auf `main` | gesperrt (`noindex`, `robots.txt`) |
| **Live** | `schulwegplan.de` | nur von Hand: GitHub → Actions → „Website veröffentlichen“ → Ziel `live` | erlaubt |

Der Ablauf steht in `.github/workflows/veroeffentlichen.yml`: Daten aus Supabase holen → Astro bauen → Suche (Pagefind) → prüfen → Upload mit `lftp mirror`.

Damit die Website während des Uploads vollständig bleibt, ist die Reihenfolge fest: zuerst Stile, Skripte, Suchindex, Bilder und Schriften, dann die Seiten. Gelöscht wird erst danach, was die neuen Seiten nicht mehr brauchen. Bilder und Schriften, die sich nicht geändert haben, werden übersprungen.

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
   ├── vorschau-bot/       ← Programm des Testbots, nicht über das Web erreichbar (legt der Workflow an)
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

Wie schulwegplan.de selbst eingerichtet ist, steht unten im Abschnitt „Live-Gang (Phase 8)“.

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

Für den Testbot auf der Vorschau gibt es zwei weitere Einträge, `ANTHROPIC_API_KEY` und `BOT_ZUGANGSCODE`. Die Anleitung steht in [bot/LIESMICH.md](bot/LIESMICH.md). Ohne sie läuft alles andere wie gewohnt.

### 5. Erster Lauf

GitHub → **Actions** → „Website veröffentlichen“ → **Run workflow** → Ziel `vorschau`.
Nach 5 bis 10 Minuten ist die Seite unter `https://neu.schulwegplan.de` erreichbar.

**Prüfen auf der Vorschau:**
- Startseite, Katalog mit Filtern, Suche (oben rechts)
- eine alte Adresse, z. B. `https://neu.schulwegplan.de/kindlicheentwicklung/` → muss auf `/grundlagen/kindliche-entwicklung/` weiterleiten
- Hell/Dunkel, Handy

---

## Im Alltag

- **Texte ändern:** Datei in `src/content/docs/` bearbeiten (mit Claude Code), committen und pushen → die Vorschau aktualisiert sich automatisch.
- **Bausteine oder Atlas in Supabase geändert:** Actions → „Website veröffentlichen“ → Run workflow. Das ist der „Neu bauen“-Knopf.
- **Live schalten:** Run workflow mit Ziel `live`. Empfehlung: In GitHub unter Settings → Environments → `live` eine Freigabe („Required reviewers“) einstellen, dann muss jeder Live-Lauf bestätigt werden.
- **Ein Lauf ist beim Hochladen gescheitert (rotes Kreuz):** Die Website funktioniert weiter, nur können einzelne Seiten schon neu und andere noch alt sein. Den Lauf mit „Run workflow“ neu starten, dann ist alles auf demselben Stand.
- **Es startet kein Lauf, oder er bleibt auf „Queued“ stehen:** auf [githubstatus.com](https://www.githubstatus.com/history) nachsehen, ob GitHub Actions gestört ist. Nach der Störung den Lauf mit „Run workflow“ neu starten. So war es am 07.12.2026. Der hängen gebliebene Eintrag von damals ist harmlos.

## Live-Gang (Phase 8)

**schulwegplan.de ist seit dem 06.12.2026 live.** Geprüft am 07.12.2026: alle 110 Seiten und eingebundenen Dateien, die Weiterleitungen der alten Adressen, Suche, Zertifikat und elkmann.ruhr.

### So ist es eingerichtet

| Was | Wo | Einstellung |
|---|---|---|
| `schulwegplan.de` und `www` | Cloudflare → schulwegplan.de → DNS | je ein `A`-Eintrag auf `85.13.140.164`, **Proxy aus** (graue Wolke) |
| Zielordner | KAS → Domain → schulwegplan.de | `/neu.schulwegplan.de/live/` |
| Zertifikat | KAS → Domain → schulwegplan.de → SSL-Schutz | Let’s Encrypt, gilt für `schulwegplan.de` **und** `www.schulwegplan.de`, verlängert sich selbst |
| www → ohne www, http → https, alte Adressen | `public/.htaccess` | 301-Weiterleitungen |
| `elkmann.ruhr` und `www.elkmann.ruhr` | Cloudflare → elkmann.ruhr → Redirect Rules | 301 auf `https://schulwegplan.de/ueber-mich/` |

DNS bleibt bei **Cloudflare**, für schulwegplan.de nur als Nameserver **ohne Proxy**. So laufen dort keine Besucherdaten über Cloudflare, und Let’s Encrypt bei All-Inkl funktioniert. Aufrufe von elkmann.ruhr gehen für die Weiterleitung dagegen über Cloudflare.

**Die Cloudflare-Zonen nicht löschen.** Sonst sind beide Adressen nicht mehr erreichbar, bei elkmann.ruhr auch die E-Mails.

**Falls `www` einmal im Zertifikat fehlt:** All-Inkl nimmt `www` automatisch auf, aber nur, wenn `www` beim Beantragen schon auf All-Inkl zeigt. Dann unter SSL-Schutz das Let’s-Encrypt-Zertifikat neu beziehen (so behoben am 06.12.2026).

### Noch offen

- [ ] Sitemap `https://schulwegplan.de/sitemap-index.xml` in der Google Search Console einreichen.
- [ ] AV-Vertrag mit All-Inkl: Die Datenschutzerklärung nennt ihn. Bei Verträgen seit dem 19.09.2022 gehört er automatisch dazu. Bei älteren Verträgen: MembersArea → Stammdaten → Auftragsverarbeitung, dort prüfen oder abschließen ([All-Inkl-FAQ](https://all-inkl.com/wichtig/faq)).
- [ ] Logfiles bei All-Inkl: Die Datenschutzerklärung sagt, dass IP-Adressen gekürzt und die Logfiles nach kurzer Zeit gelöscht werden. Beides hängt von der Einstellung im KAS ab, voreingestellt sind 190 Tage ([KAS-Dokumentation](https://kasapi.kasserver.com/documentation/reference/update_accountsettings)). KAS → Einstellungen → Logs & Statistiken: die Option wählen, bei der die letzten beiden Stellen der IP-Adresse gekürzt werden, und als Löschfrist 7 Tage eintragen. Die Einstellung gilt für den ganzen KAS-Account. Danach die Frist in der Datenschutzerklärung nennen.
- [ ] Datenschutzerklärung: entscheiden, ob die Weiterleitung von elkmann.ruhr über Cloudflare erwähnt wird.
- [ ] Ab 20.12.2026 (14 Tage stabiler Betrieb): bullet.so kündigen. Die Website lädt nichts mehr von bullet.so, Notion, Tally oder Airtable (geprüft am 07.12.2026).
- [ ] Notion-Seiten mit dem Hinweis „Quelle jetzt: Git-Repo“ versehen, damit nicht doppelt gepflegt wird.
