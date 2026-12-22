---
title: "Datenschutzerklärung"
description: "Datenschutzerklärung von schulwegplan.de: welche Daten beim Besuch der Website verarbeitet werden, zu welchem Zweck und welche Rechte du hast."
bereich: start
reihenfolge: 91
parent: "startseite"
zugang: offen
tags: []
aktualisiert: 2026-12-22
quelle:
  notionId: "2c771820f86181ddae7fee68c472e1b7"
---

## Kurz gesagt

schulwegplan.de setzt **keine Cookies**, nutzt **kein Tracking und keine Analysedienste** und lädt **keine Inhalte von fremden Servern** nach. Schriften und Bilder liegen auf demselben Server wie die Website. Verarbeitet werden nur die Daten, die technisch nötig sind, um dir die Seiten auszuliefern.

Eine Ausnahme ist die [Schulweg-Abfrage](#schulweg-abfrage) unter modalsplit.schulwegplan.de: Sie speichert die Zahlen, die Schulen eintragen, in einer Datenbank bei Supabase in Frankfurt am Main.

## Verantwortlich

Elkmann Mobilitätskonzepte<br />
Dipl.-Ing. (FH) Carsten Elkmann<br />
Friedrichstraße 62<br />
44137 Dortmund<br />
E-Mail: [info@elkmann.ruhr](mailto:info@elkmann.ruhr)

## Hosting und Server-Logfiles

Die Website wird bei der ALL-INKL.COM – Neue Medien Münnich, Hauptstraße 68, 02742 Friedersdorf, gehostet. Die Server stehen in Deutschland. Mit dem Hoster besteht ein Vertrag zur Auftragsverarbeitung nach Art. 28 DSGVO.

Wenn du eine Seite aufrufst, speichert der Server automatisch Zugriffsdaten (Server-Logfiles):

- IP-Adresse (gekürzt bzw. anonymisiert)
- Datum und Uhrzeit des Zugriffs
- aufgerufene Seite bzw. Datei und übertragene Datenmenge
- Browsertyp und -version, Betriebssystem
- die zuvor besuchte Seite (Referrer), sofern dein Browser sie übermittelt

Diese Daten werden nur genutzt, um die Website sicher und stabil zu betreiben, und nicht mit anderen Daten zusammengeführt. Rechtsgrundlage ist das berechtigte Interesse an einem sicheren Betrieb der Website (Art. 6 Abs. 1 lit. f DSGVO). Die Logfiles werden nach kurzer Zeit automatisch gelöscht.

Die Verbindung ist per TLS (https) verschlüsselt.

## Cookies und Speicher im Browser

Es werden keine Cookies gesetzt. Wenn du über den Schalter in der Kopfzeile zwischen hellem und dunklem Modus wechselst, merkt sich dein Browser diese Einstellung lokal (Local Storage). Sie wird nicht an den Server übertragen und du kannst sie jederzeit über die Browsereinstellungen löschen. Die Filter im Bausteine-Katalog stehen nur in der Adresszeile (URL) und werden nirgends gespeichert.

## Suche

Die Suche auf der Website läuft vollständig in deinem Browser. Deine Suchbegriffe werden nicht an den Server oder an Dritte übertragen.

## Schulweg-Abfrage

Unter [modalsplit.schulwegplan.de](https://modalsplit.schulwegplan.de/) betreibe ich die Schulweg-Abfrage. Schulen zählen damit in den Klassen, wie die Kinder zur Schule kommen, und sehen das Ergebnis als Modal Split. Die Seite liegt wie schulwegplan.de bei All-Inkl, es gilt also auch hier, was unter „Hosting und Server-Logfiles“ steht. Dazu kommt Folgendes.

### Was gespeichert wird

Es gibt keine Benutzerkonten und keine Namen von Kindern oder Lehrkräften. Gespeichert werden nur:

- zur Schule: Name, Gemeinde (amtlicher Gemeindeschlüssel), Schulform und, wenn sie aus der amtlichen Schulliste gewählt wurde, die Schulnummer,
- zu jeder Erhebungsrunde: Titel, Art (Stichtag oder Woche) und Datum,
- zu jeder Klasse: Bezeichnung (zum Beispiel „3b“), freiwillig die Jahrgangsstufe und die Zahl der Kinder,
- je Klasse und Tag: wie viele Kinder zu Fuß, mit Rad, Roller, Bus, Bahn oder Auto gekommen sind,
- wann ein Eintrag angelegt und zuletzt geändert wurde,
- wann und in welcher Fassung die Koordination der Schule die Nutzungsbedingungen akzeptiert hat, nicht welche Person.

Bitte trag bei Runden und Klassen keine Namen von Personen ein.

### Anfragen für einen Lesezugang

Kommunen, Kreise und Länder können auf der Seite „Für Kommunen“ einen Lesezugang anfragen. Gespeichert werden dabei das Gebiet, die Bezeichnung der Stelle, die angegebene E-Mail-Adresse und der Zeitpunkt der Anfrage. Ich nutze diese Angaben nur, um zu prüfen, ob die Anfrage von der zuständigen Stelle kommt, und um sie zu beantworten.

Wenn ich eine Anfrage freigebe oder ablehne, wird sie aus der Datenbank gelöscht. Bleibt sie offen, wird sie spätestens nach 90 Tagen automatisch gelöscht. Zu einem freigegebenen Zugang bleiben das Gebiet, die Bezeichnung der Stelle, das Datum, der Hash des Lesecodes und der Zeitpunkt, zu dem die Nutzungsbedingungen akzeptiert wurden, gespeichert, nicht die E-Mail-Adresse. Die Einladung mit dem Lesecode schicke ich aus meinem E-Mail-Postfach. Dafür gilt der Abschnitt [Kontakt per E-Mail](#kontakt-per-e-mail).

### Zugangscodes

Statt Konten gibt es Zugangscodes. Der Code für die Koordination der Schule, die Lesecodes für Kommunen, Kreise und Länder und der Code für die Verwaltung werden nur als SHA-256-Hash gespeichert, nicht im Klartext. Der Code für die Lehrkräfte ist lesbar gespeichert, damit die Koordination ihn jederzeit wieder anzeigen kann. Sie kann ihn auch jederzeit durch einen neuen ersetzen. Lesecodes kann ich sperren oder durch neue ersetzen. Verliert eine Schule den Code für die Koordination, bekommt sie von mir einen neuen, sobald ich geprüft habe, dass die Anfrage von der Schule kommt.

Der Code steht in der Adresse hinter dem Zeichen „#“. Dieser Teil wird nicht an den Webserver übertragen und steht deshalb nicht in dessen Logfiles. Zur Prüfung geht der Code verschlüsselt an die Datenbank. In deinem Browserverlauf bleibt die Adresse mit dem Code erhalten. Denk daran, wenn du ein Gerät mit anderen teilst.

### Wer was sieht

- Koordination und Lehrkräfte einer Schule sehen die Zahlen ihrer eigenen Schule.
- Dass eine Schule angemeldet ist, ist öffentlich sichtbar: Wer bei der Anmeldung eine Kommune auswählt, sieht dort, welche Schulen schon mitmachen. So wird keine Schule doppelt angemeldet. Zahlen stehen dort nicht. Schulen, die ihren Namen selbst eingegeben haben, erscheinen erst nach meiner Freigabe.
- Neue Schulen prüfe ich. Erst nach meiner Freigabe gehen ihre Zahlen in die Lesezugänge und in die öffentlichen Summen ein.
- Kommunen, Kreise und Länder können mit einem Lesecode, den ich nach Prüfung an die zuständige Stelle vergebe, die Ergebnisse der freigegebenen Schulen in ihrem Gebiet einzeln und mit dem Namen der Schule sehen. Einzelne Klassen sehen sie nicht.
- Die öffentliche Übersicht zeigt Ergebnisse nur als Summen, nicht für einzelne Schulen. Eine Summe erscheint erst, wenn mindestens drei Schulen gezählt haben. Das gilt für ganz Deutschland ebenso wie für jedes Land, jeden Kreis und jede Kommune.
- Ich selbst sehe in der Verwaltung alle angemeldeten Schulen, die vergebenen Lesezugänge und die offenen Anfragen, um die Abfrage zu betreuen.

### Datenbank bei Supabase

Die Daten liegen in einer Datenbank von Supabase (Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapur 049513). Datenbank und Sicherungen liegen in einem Rechenzentrum in Frankfurt am Main (Amazon Web Services, Region eu-central-1). Dein Browser ruft die Datenbank direkt auf. Die Anfragen laufen dabei über das Netz von Cloudflare, das Supabase für seine Schnittstelle nutzt. Supabase protokolliert jede Anfrage mit IP-Adresse, Zeitpunkt, aufgerufener Funktion und Browserkennung und löscht diese Protokolle nach sieben Tagen.

Mit Supabase besteht ein Vertrag zur Auftragsverarbeitung nach Art. 28 DSGVO. Supabase hat seinen Sitz außerhalb der EU und setzt Dienstleister unter anderem in den USA ein. Daten wie diese Protokolle oder Support-Anfragen können deshalb auch außerhalb der EU verarbeitet werden. Grundlage dafür sind die Standardvertragsklauseln der EU-Kommission, die Teil dieses Vertrags sind.

### Speicherdauer und Löschung

Die Daten bleiben gespeichert, solange die Schule die Abfrage nutzt. Die Koordination kann Runden jederzeit selbst löschen, mit allen Klassen und Zahlen darin. Soll eine Schule ganz gelöscht werden, genügt eine E-Mail an [info@elkmann.ruhr](mailto:info@elkmann.ruhr). Aus den täglichen Sicherungen verschwinden gelöschte Daten spätestens nach sieben Tagen.

### Cookies, Speicher im Browser und Schriften

Die Schulweg-Abfrage setzt keine Cookies und nutzt kein Tracking. Hast du die [Nutzungsbedingungen](https://modalsplit.schulwegplan.de/#/nutzungsbedingungen) akzeptiert, merkt sich dein Browser das lokal (Local Storage): die Fassung und einen gekürzten Hash deines Zugangscodes, nicht den Code selbst. Diese Angaben werden nicht übertragen, und du kannst sie jederzeit über die Browsereinstellungen löschen. Sie sind nötig, damit du nicht bei jedem Öffnen neu zustimmen musst (§ 25 Abs. 2 Nr. 2 TDDDG). Schriften, Bilder und Programmcode liegen auf dem Server bei All-Inkl. Außer der Datenbank bei Supabase wird nichts von fremden Servern geladen.

### Rechtsgrundlage

Die eingetragenen Zahlen beziehen sich auf Klassen, nicht auf einzelne Kinder. Soweit trotzdem personenbezogene Daten anfallen, etwa in den Protokollen, ist die Rechtsgrundlage mein berechtigtes Interesse, Schulen ein einfaches Werkzeug für die Erhebung bereitzustellen, anonyme Vergleichswerte zu bilden und die Abfrage sicher zu betreiben (Art. 6 Abs. 1 lit. f DSGVO). Anfragen für einen Lesezugang verarbeite ich, um sie zu prüfen und zu beantworten (Art. 6 Abs. 1 lit. b bzw. f DSGVO).

## Kontakt per E-Mail

Wenn du mir eine E-Mail schreibst, verarbeite ich deine Angaben, um deine Anfrage zu beantworten (Art. 6 Abs. 1 lit. b bzw. f DSGVO). Die Daten werden nicht ohne deine Zustimmung weitergegeben und gelöscht, wenn sie für die Bearbeitung nicht mehr nötig sind und keine gesetzlichen Aufbewahrungspflichten bestehen.

## Links zu anderen Websites

Die Seiten enthalten Links zu externen Angeboten, zum Beispiel zu Quellen und Materialien. Erst wenn du einen solchen Link anklickst, verlässt du schulwegplan.de. Für die Datenverarbeitung dort ist der jeweilige Anbieter verantwortlich.

## Deine Rechte

Du hast das Recht auf

- Auskunft über die zu dir gespeicherten Daten (Art. 15 DSGVO),
- Berichtigung (Art. 16 DSGVO) und Löschung (Art. 17 DSGVO),
- Einschränkung der Verarbeitung (Art. 18 DSGVO),
- Datenübertragbarkeit (Art. 20 DSGVO),
- Widerspruch gegen eine Verarbeitung auf Grundlage berechtigter Interessen (Art. 21 DSGVO).

Eine formlose E-Mail an [info@elkmann.ruhr](mailto:info@elkmann.ruhr) genügt. Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei der Landesbeauftragten für Datenschutz und Informationsfreiheit Nordrhein-Westfalen (LDI NRW), Kavalleriestraße 2–4, 40213 Düsseldorf.

## Änderungen

Wenn sich die Website oder die eingesetzte Technik ändert, passe ich diese Datenschutzerklärung an. Es gilt die hier veröffentlichte Fassung (Stand: Dezember 2026).
