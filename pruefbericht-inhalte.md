# Prüfbericht Inhalte schulwegplan.de

Stand: 27.11.2026 · geprüft: 43 Seiten aus Notion und 64 Bausteine aus Supabase
Maßstab: SMM-Modell (Modell-Doc „COM-B-Analyse der Akteursebenen“, Modul-Sammlung mit Abgleich SMM-Toolbox, Stand 24./25.11.2026), amtliche Quellen und ein Linkcheck.

**Ergebnis in einem Satz:** Die Grundhaltung der Seiten passt zum SMM-Modell (COM-B, Matthies, Tandem, Schulwegplan als Kommunikationswerkzeug, 0. Elternabend). Es gibt aber mehrere inhaltliche Widersprüche zur Toolbox (vor allem Gremium, Tandem, Befragungen und Evaluation), veraltete Zahlen und Rechtsstände, eine Urheberrechtsfrage, einen unbearbeiteten KI-Text und rund 20 Text- und Linkfehler.

> **Umsetzung am 27.11.2026:** Alle Vorschläge aus den Abschnitten 1–4 sind umgesetzt (Website-Texte im Git-Repo, Bausteine direkt in Supabase). Was offen bleibt, steht in Abschnitt 7.

Legende: 🔴 inhaltlich falsch oder riskant · 🟠 veraltet oder widerspricht dem SMM-Modell · 🟡 Text- oder Formfehler (eindeutig korrigierbar)

---

## 1. Widersprüche zum SMM-Modell / zur SMM-Toolbox

Hier brauche ich deine Entscheidung. Die Vorschläge folgen dem Modell.

| | Seite | Was dort steht | Was das SMM-Modell sagt | Vorschlag |
|---|---|---|---|---|
| 🟠 | Kommunen › Konzept, Management, Evaluation, Praxisleitfaden | Gremium heißt „Dauer-Arbeitsgruppe“, „kommunale Arbeitsgruppe“ oder „Steuerungsgruppe“. Es tagt „regelmäßig“, „mindestens zweimal jährlich“ oder „2–4× pro Jahr“. Laut Praxisleitfaden sitzen dort „alle Ämter“. | **Steuerungsgruppe** (in der Toolbox „Kommunale AG“). Sie konstituiert sich **vor** dem Start an den Schulen und tagt **1–2× im Jahr**. Sie **setzt verbindliche Ziele und prüft die Umsetzung**. Mitglieder sind alle Akteure der kommunalen Ebene, auch Eltern- und Schülervertretungen und Verbände. | Einheitlich „Steuerungsgruppe (kommunale AG)“ verwenden, mit Häufigkeit, Zeitpunkt und Auftrag wie im Modell. |
| 🟠 | Kommunen › Konzept, Management, Umsetzung | Tandem = technische Verwaltung + „Schulamt/Schule“. Laut Umsetzungsseite ist das Schulamt „oft organisatorischer Ankerpunkt für die Einführung … in der gesamten Kommune“. | Tandem = **Verkehrs- bzw. Mobilitätsplanung + Schulverwaltung** (Schulträger). Das Schulamt ist untere Schulaufsicht, also Land bzw. Region, nicht die Kommune. | „Schulamt“ beim Tandem durch „Schulverwaltung (Schulträger)“ ersetzen. Das Schulamt bekommt eine eigene Rolle als Partner für den Zugang zu den Schulleitungen (in NRW: Landesvariante). |
| 🟠 | Kommunen › Evaluation (inkl. Indikatoren-Tabellen); Kommunikation › Übersicht; Leitfaden SEK I › Bestandsaufnahme und Umsetzung; Rollen (Matrix) | Befragungen werden empfohlen: „Umfragen“ für Schüler:innen, Eltern und Lehrkräfte, „Elternbefragungen“ zur Zufriedenheit, „vierteljährliche Datenerhebung“, „Mobilitätsbefragung (Online- oder Paper-Survey)“, Nachbefragung, „Nachbarschulen … (Befragung …)“. | **Keine breiten Elternbefragungen.** Über 14.000 befragte Familien zeigen nahezu gleiche Muster. Befragungen wecken Erwartungen und liefern lange Wunschlisten. Wirkung wird mit **zwei Kennzahlen** gemessen: Elterntaxi-Quote und aktiver Anteil, per Zählung bzw. Handzeichenabfrage, **jährlich** im PDCA. | Evaluation auf die zwei Toolbox-Kennzahlen und die Jahresauswertung der Steuerungsgruppe umstellen. Befragungen streichen bzw. durch Zählung und Handzeichenabfrage ersetzen. Eltern werden in Planungswerkstatt und Schulwegcheck beteiligt. |
| 🟠 | Kommunen › Konzept („Prozess – PDCA in 7 Schritten“) | 7 Schritte, darunter „Tools/Materialien“ als eigener Schritt. Planungswerkstatt, Schulwegcheck und Schulweg-Kompass fehlen. | Phasen Analyse → Konzept → Beschluss → Umsetzung → Evaluation (so auch in Atlas und Kommunikationsseite). An der Schule: **Planungswerkstatt → gemeinsamer Schulwegcheck → wenige, verbindliche Maßnahmen**, festgehalten im **Schulweg-Kompass**. Dazu der **Fahrplan über drei Jahre**. | Prozessabschnitt durch die 5 Phasen und den Ablauf an der Schule ersetzen, mit Verweis auf den Fahrplan. |
| 🟠 | Kommunen › Konzept („Handlungsfelder“) | Vier Handlungsfelder: Kinder empowern, Eltern gewinnen, Infrastruktur, Angebote | Toolbox: **drei Themenfelder plus Rahmen**: Infrastruktur, Angebote, (Mobilitäts-)Verhalten | Inhaltlich vereinbar, denn Kinder und Eltern bilden zusammen „Verhalten“. Empfehlung: Toolbox-Begriffe übernehmen, Kinder und Eltern als Unterpunkte von „Verhalten“. |
| 🟠 | Kommunen › Umsetzung, Konzept › Kinder empowern | Kinderbeteiligung nur allgemein („Beteiligung an Schulwegplanung“) | **Wirkstatt** mit Kindern und an einem anderen Tag **Begehung** mit denselben Kindern. **Nicht** am Schulwegcheck der Erwachsenen. | Ergänzen. Leitfaden SEK I („Begehung mit Schüler:innen, Eltern und Polizei“) für Jugendliche so lassen, aber klarstellen, dass das für Grundschulen nicht gilt. |
| 🟠 | Kommunen › Rollen (Kommunikationsmatrix, 40 Zeilen) | Ältere Fassung mit Dopplungen (Sachstandsbericht, Erstgespräch/Startgespräch, Zu-Fuß-zur-Schule-Tag, Schulkonferenz je zweimal) | COM-B-Atlas: **39 Kommunikationsanlässe**, gepflegt in Supabase (`comb_massnahmen`, Stand 25.11.2026) | Matrix künftig beim Build aus Supabase erzeugen (wie die Bausteine). Damit gibt es nur noch eine Quelle. |
| 🟠 | Kommunen › Management | „mind. 0,5–1,0 VZÄ stadtweit“ | Im Modell nicht beziffert („Stundenkontingente für das Tandem“) | Prüfen, ob die Zahl als Erfahrungswert bleiben soll. Falls ja, als solchen kennzeichnen. |

## 2. Veraltete Fakten und Rechtsstände

| | Seite | Was dort steht | Aktueller Stand | Quelle |
|---|---|---|---|---|
| 🔴 | Grundlagen › Kindgerechte Infrastruktur | „25 800 Kinder verunglückten 2022, 51 davon tödlich … alle 20 Minuten“ | **2025: 29 270 verunglückte Kinder unter 15 Jahren (+7 %), 74 getötet** (2024: 27 260 / 53). 6- bis 14-Jährige verunglücken werktags am häufigsten zwischen 7 und 8 Uhr (12 %). Rechnerisch alle 18 Minuten. | [Destatis PM N055 vom 10.08.2026](https://www.destatis.de/DE/Presse/Pressemitteilungen/2026/08/PD26_N055_46241.html) |
| 🟠 | Grundlagen › Kindgerechte Infrastruktur | „Erleichterte StVO-Rahmenbedingungen für Kommunen“ als Forderung | **Umgesetzt:** Seit der StVO-Novelle vom 11.10.2024 lässt sich streckenbezogenes Tempo 30 an hochfrequentierten Schulwegen, Fußgängerüberwegen und Spielplätzen leichter anordnen. Lückenschluss bis 500 m (vorher 300 m). Die VwV-StVO wurde 2025 angepasst. „Hochfrequentiert“ ist nicht definiert. | [DUH-FAQ StVO-Novelle](https://www.duh.de/informieren/verkehr/die-stvo-novelle-ueberblick-faq/), [ZNM „kurz gesagt“](https://zukunftsnetz-mobilitaet.nrw.de/media/2024/12/18/3507bb81067458842d1fb1baf03d436c/znm-kurzgesagt-stvo-novelle-rz-web5.pdf) |
| 🟠 | Werkzeuge, Praxisleitfaden | „Tempo-30-Zone / Tempo-20-Zone“ als Schulmaßnahme | An Schulen auf Hauptstraßen gibt es **streckenbezogenes Tempo 30** (§ 45 Abs. 9 StVO). Tempo-30-Zonen sind auf Vorfahrtstraßen nicht zulässig. Eine „Tempo-20-Zone“ gibt es nur als verkehrsberuhigten Geschäftsbereich. | StVO § 45 |
| 🟠 | Grundlagen › Kindgerechte Infrastruktur | „Halt- & Parkverbot an Kreuzungen: 10 m (bei 30 km/h) / 20 m (bei 50 km/h)“ | Gesetzlich gilt ein **Parkverbot von 5 m** vor und hinter Kreuzungen und Einmündungen bzw. 8 m bei baulichen Radwegen (§ 12 StVO). 10/20 m sind eine Planungsempfehlung für Sichtfelder, kein Recht. Der Baustein „Querungs-Rallye“ nennt korrekt 5 m. | StVO § 12 |
| 🟠 | Grundlagen › Kindliche Entwicklung | Gesichtsfeld mit 4–5 Jahren „ca. 70° (Erwachsene: 180°)“ | Die Zahl wird oft zitiert, ist aber umstritten. Neuere Studien sehen das Gesichtsfeld früher nahezu ausgereift; das eigentliche Problem ist die Aufmerksamkeitssteuerung. | Quelle bitte prüfen. Ich würde die Aussage abschwächen. |
| 🟠 | Bausteine › Aktionswoche „Zu Fuß zur Schule“ | „empfohlenes Zeitfenster 2025: 15.–26. September“, Links auf Material 2025 | Termine für 2026 ff. ändern sich jährlich | Jahresunabhängig formulieren („rund um den Weltkindertag im September“). |
| 🟡 | Schulen › Mobilitätsbildung | „Destatis 2021/2022“, „Zugriff am 18.06.2023“ | Stammt aus einem Lexikonbeitrag von 2023, siehe Abschnitt 3 | – |

## 3. Urheberrecht und Quellen

| | Seite | Befund | Vorschlag |
|---|---|---|---|
| 🔴 | Schulen › Was ist Mobilitätsbildung? (1.426 Wörter) | Die Seite ist offenbar der **vollständige Lexikonbeitrag** von Schwedes/Pech aus dem socialnet Lexikon, mit Literaturliste, Autorenzeile, „Mailformular“-Links und zwei direkt von socialnet.de eingebundenen Grafiken. Eine vollständige Übernahme ist ohne Erlaubnis nicht zulässig. | Durch eine **eigene kurze Zusammenfassung** (ca. 300 Wörter) mit Link auf den Lexikonbeitrag ersetzen. Grafiken entfernen. Ich kann einen Entwurf schreiben. |
| 🔴 | Grundlagen › Risiko ohne Risikokompetenz | Satz „…wie sie im thematischen PDF dargelegt ist“ und Quelle `[1] Risikokomptetenz-ohne-Risikoerfahrung.pdf` mit Link auf einen **privaten Upload-Speicher von Perplexity** (ppl-ai-file-upload…). Die Seite ist ein unbearbeiteter KI-Text. | Satz und Link entfernen. Die eigentliche Quelle (Autor:in, Titel) nennen oder die Aussage ohne Quellenverweis formulieren. |
| 🟠 | Bausteine (6×) | Quellen auf **creative-communities.com** führen alle ins Leere (404), z. B. bei „Stadtradeln“ (verweist auf ein „Play Streets Toolkit“), „Bici-Bus“ und „Kita-to-School“ („Walking School Bus“). Das deutet auf **erfundene Quellenangaben** hin. | Quellen in Supabase prüfen und durch echte Quellen ersetzen oder streichen (Stadtradeln → stadtradeln.de/schulradeln, Bicibus → bicibus.de). |
| 🟠 | Bausteine › Kiss-&-Go-Challenge | „Umfragen zeigen hohe Zustimmung zu Elternhaltestellen“, ohne Beleg | Beleg ergänzen oder Satz streichen. Außerdem sind Elternhaltestellen laut Konzeptseite nur eine Option für Ausnahmen (Eskalationslogik). |

## 4. Text- und Formfehler (kann ich sofort beheben)

| | Seite | Fehler |
|---|---|---|
| 🟡 | Kommunen › Evaluation | Die Einleitungssätze der Indikatoren stehen jeweils direkt **vor** der nächsten Tabellenüberschrift und wirken deshalb wie Nachsätze zur vorigen Tabelle („Verhaltensbezogene Indikatoren“ … „Diese Indikatoren erfassen den Fortschritt der Infrastrukturmaßnahmen“). Für die erste Kategorie fehlt die Einleitung. Satz jeweils unter die passende Überschrift setzen. |
| 🟡 | Grundlagen › Kindgerechte Infrastruktur | Titel „Infrastrukur“, Überschrift „Infrastruktr“ |
| 🟡 | Kommunen › Kommunikation | „Komminaktionsmatrix“. Zwei Links auf Airtable-Freigaben: Airtable ist heruntergestuft, die Inhalte liegen jetzt im Atlas bzw. unter /bausteine/. |
| 🟡 | Schulen › Unterricht & Aktionen | „Direkt zur Datenbank“ verlinkt auf Airtable statt auf den neuen Katalog /bausteine/ |
| 🟡 | Kommunen › Praxisleitfaden | 18× „**[H4]**“ statt echter Zwischenüberschriften. „Die Matrix ist als Notion-Datenbank angelegt“ ist veraltet. |
| 🟡 | Leitfaden SEK I › Bestandsaufnahme, Maßnahmen, Umsetzung | Überschrift „Implementierung (Checkliste für Notion)“. In der Bestandsaufnahme steht der Textrest „8888.+2“ in der Tabelle. |
| 🟡 | Bausteine (3×) | Links auf notion.so statt auf die neue Detailseite (Verkehrszähmer-Reihe: Einführung → Regeln → Blickkontakt → Bordstein-Training) |
| 🟡 | Bausteine | Titel „Kiss & Go Challange“ statt „Challenge“; „Notion-Doodle“ im Baustein „Der schlanke Schultornister“; viele Beschreibungen wiederholen den Titel als erste Überschrift |
| 🟡 | Bausteine › ÖPNV-BusSchule | Link rvm-online.de/busschule ist tot (404). Ein ADAC-Link enthält wörtlich „…“ in der Adresse. |
| 🟡 | Kommunen › Quellen | islandpress.org (Tactical Urbanism) 404, nomadprojects.org nicht erreichbar. Weitere Verlagslinks (Elsevier, T&F, MDPI, OUP) blockieren nur den automatischen Test und funktionieren im Browser vermutlich. |

## 5. Was gut zum Modell passt (bleibt)

- Schulwegplan als **zentrales Kommunikationsinstrument** (Kommunikation, Praxisleitfaden), nicht als Tempo-30-Grundlage
- **0. Elternabend** als wichtigster Moment, positive Botschaft statt Verbote
- **COM-B** für alle Zielgruppen, **Matthies** für Eltern, Westman et al. 2017 („soziale Bequemlichkeit“)
- **Tandem** als Erfolgsmodell, SMM als **dauerhafte Querschnittsaufgabe** statt Projekt
- Elternhaltestellen nur als Ausnahme mit mindestens 250 m Abstand
- Phasen der Kommunikationsseite = Atlas-Phasen (Analyse → Konzept → Beschluss → Umsetzung → Evaluation)

## 6. Nicht geprüft

- „Über mich“ (Projektliste, Referenzen): nur du kannst beurteilen, ob das aktuell ist.
- Impressum und Datenschutz: müssen ohnehin mit Phase 4 (Konten, Stripe) neu gefasst werden.
- Fachliche Detailtiefe der 64 Bausteine (Abläufe, Materialien): nur stichprobenartig (Recht, Quellen, Jahreszahlen).

## 7. Umgesetzt und offen

**Umgesetzt (27.11.2026)**

- **Konzept:** Toolbox-Themenfelder (Infrastruktur, Angebote, Verhalten) plus Rahmen, fünf Phasen mit dem Ablauf an der Schule und dem Fahrplan über drei Jahre, Steuerungsgruppe, Tandem, Schulteam und Schulweg-Kompass, „Weniger ist mehr“ ohne breite Befragungen
- **Management, Umsetzung, Kinder, Eltern:** Tandem = Verkehrs- bzw. Mobilitätsplanung + Schulverwaltung. Das Schulamt ist Partner, nicht Teil des Tandems. Steuerungsgruppe wie im Modell. Wirkstatt und Begehung mit Kindern. 0,5–1,0 VZÄ als Erfahrungswert gekennzeichnet.
- **Evaluation:** neu aufgebaut mit den zwei Kennzahlen (Elterntaxi-Quote, aktiver Anteil), Jahresauswertung und schlanken Indikatoren ohne Befragungen
- **Kommunikation, Praxisleitfaden, Werkzeuge:** Befragungen und Airtable- bzw. Notion-Links entfernt, Steuerungsgruppe angeglichen, „[H4]“ in echte Überschriften umgewandelt. Die Aussage „Der Schulweg ist sicher“ lautet jetzt „Die empfohlenen Wege sind gemeinsam geprüft“. Tempo-Angaben korrigiert.
- **Kommunikationsmatrix:** neue Seite [/kommunen/kommunikation/matrix/](/kommunen/kommunikation/matrix/). Sie wird beim Build aus dem COM-B-Atlas erzeugt (39 Anlässe). Die alte Tabelle auf der Rollen-Seite ist ersetzt.
- **Grundlagen:** Unfallzahlen 2025 (Destatis), StVO-Novelle 2024, Parkverbot nach § 12 StVO, Gesichtsfeld vorsichtiger formuliert, KI-Rest und Perplexity-Link entfernt, Tippfehler korrigiert
- **Mobilitätsbildung:** eigene Zusammenfassung (ca. 390 Wörter) mit Link auf den Lexikonbeitrag. Kopierter Text und socialnet-Grafiken sind entfernt.
- **Leitfaden SEK I:** Befragungen ersetzt durch Handzeichenabfrage und Zählungen, „Checkliste für Notion“ und Textrest entfernt, Schulwegcheck mit Jugendlichen klargestellt
- **Unterricht & Aktionen:** verweist auf den Katalog /bausteine/ statt auf Airtable
- **Bausteine (Supabase):** 6 tote creative-communities-Quellen ersetzt (Schulradeln, Bicibus) bzw. entfernt, RVM-Busschule und ADAC-Link korrigiert, Notion-Links auf die neuen Detailseiten umgestellt, Titel „Kiss & Go Challenge“ und „Aktionswoche ‚Zu Fuß zur Schule‘“ korrigiert, Termin jahresunabhängig. Notion und Airtable als Schul-Werkzeuge in 15 Bausteinen durch „Schulcloud“ ersetzt, aus Datenschutzgründen.
- **Export:** Interne „Icon-Briefing“-Notizen und doppelte Titelüberschriften werden beim Export entfernt. Der Notion-Export überschreibt nur noch mit `--ueberschreiben`, damit diese Korrekturen nicht verloren gehen.

**Offen, braucht dich**

1. ~~COM-B-Atlas~~ **erledigt (27.11.2026):** Im Atlas (Supabase) sind 7 Maßnahmen und 2 Ansatzpunkte ohne Befragungen formuliert. Schülerbeteiligung läuft jetzt über Wirkstatt und Begehung bzw. Workshop, Monitoring und ÖPNV-Abstimmung über Handzeichenabfragen und Zählungen, Busschule und Schulstraße über Rückmeldungen. Dazu die Kennzahl „Elterntaxi-Quote“ (comb_kennzahlen) ohne Elternbefragung. Die Atlas-Webseite ist mit dem neuen Datenstand neu veröffentlicht (Version 5).
2. **Doppelte Seiten in Notion** („Verhaltenspsychologische Grundlagen“, „Evaluation“) bitte in Notion aufräumen. Für die Website ist das erledigt.
3. **Datenschutzerklärung** nennt noch Notion, notaku und Airtable als Dienste. Sie muss vor dem Umzug auf All-Inkl (Phase 7) neu gefasst werden, spätestens mit den Konten in Phase 4.
4. **Quellen ohne Ersatz:** Bei Pace-Car-Programm, 7-Day Makeover, Chalk-Footprints, Front-yard Activations und Kita-to-School ist die Quelle jetzt leer. Falls du die Originalquellen kennst, bitte in Supabase eintragen.
5. **Sichtfeld-Zahlen** (70°/100°/120°/160°) auf „Kindliche Entwicklung“ sind jetzt als umstrittene Richtwerte gekennzeichnet. Wenn du eine belastbare Quelle hast, ergänze ich sie.
