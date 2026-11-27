/**
 * Zuordnung der Notion-Seiten („Schulweg NAVI / Seiten“) zu den neuen URLs.
 *
 * Schlüssel: das Notion-Feld „Path“ (genau so, wie es in Notion steht),
 * oder – wenn „Path“ leer ist – der Seitentitel.
 *
 * - slug:        neuer Pfad ohne führenden/abschließenden Schrägstrich (Ordner/Datei unter src/content/docs/)
 * - reihenfolge: Position in der Seitenleiste (Notion-„Number“ ist kaum gepflegt)
 * - label:       kurzer Name für die Seitenleiste (optional)
 * - ziel:        'archiv' = nicht als Seite veröffentlichen, nur zur Ansicht ablegen
 */
export interface Zuordnung {
	slug: string;
	reihenfolge: number;
	label?: string;
	ziel?: 'archiv';
}

export const zuordnung: Record<string, Zuordnung> = {
	// Start – der Notion-Text der Startseite wird nur archiviert, die neue Startseite ist eigenständig
	'/': { slug: 'startseite', reihenfolge: 0, ziel: 'archiv' },
	'/uebermich': { slug: 'ueber-mich', reihenfolge: 10 },
	'/Kontakt': { slug: 'kontakt', reihenfolge: 20 },
	'/impressum': { slug: 'impressum', reihenfolge: 90 },
	'Datenschutzerklärung': { slug: 'datenschutz', reihenfolge: 91 },

	// Grundlagen
	'/grundlagen': { slug: 'grundlagen/index', reihenfolge: 0, label: 'Überblick' },
	'/mobilitätvomkindherdenken': { slug: 'grundlagen/mobilitaet-vom-kind-her-denken', reihenfolge: 10, label: 'Mobilität vom Kind her denken' },
	'/wennkinderihrenschulwegverlieren': { slug: 'grundlagen/wenn-kinder-ihren-schulweg-verlieren', reihenfolge: 20, label: 'Wenn Kinder ihren Schulweg verlieren' },
	'/risikoohnerisikokompetenz': { slug: 'grundlagen/risiko-ohne-risikokompetenz', reihenfolge: 30, label: 'Risiko ohne Risikokompetenz' },
	'/KindlicheEntwicklung': { slug: 'grundlagen/kindliche-entwicklung', reihenfolge: 40, label: 'Kindliche Entwicklung' },
	'/kindgerechteinfrastruktur': { slug: 'grundlagen/kindgerechte-infrastruktur', reihenfolge: 50, label: 'Kindgerechte Infrastruktur' },

	// Kommunen
	'/kommunen': { slug: 'kommunen/index', reihenfolge: 0, label: 'Überblick' },
	'Konzept schulischen Mobilitätsmanagements': { slug: 'kommunen/konzept', reihenfolge: 10, label: 'Konzept' },
	'/Personas': { slug: 'kommunen/rollen', reihenfolge: 20, label: 'Rollen & Akteursstruktur' },
	'/kommunikation': { slug: 'kommunen/kommunikation/index', reihenfolge: 30, label: 'Kommunikation' },
	'/kommunikationskonzept': { slug: 'kommunen/kommunikation/praxisleitfaden', reihenfolge: 10, label: 'Praxisleitfaden' },
	'/kommunikationswerkzeuge': { slug: 'kommunen/kommunikation/werkzeuge', reihenfolge: 20, label: 'Werkzeuge' },
	'Mobilitaetsentscheidungen': { slug: 'kommunen/kommunikation/mobilitaetsentscheidungen', reihenfolge: 30, label: 'Mobilitätsentscheidungen' },
	'/verhaltenspsychologie': { slug: 'kommunen/kommunikation/verhaltenspsychologie', reihenfolge: 40, label: 'Verhaltenspsychologie' },
	'/kommunikationsdesign-quellen': { slug: 'kommunen/kommunikation/quellen', reihenfolge: 50, label: 'Inspirationen & Quellen' },
	'/evaluation': { slug: 'kommunen/evaluation', reihenfolge: 40, label: 'Evaluation' },

	// Schulen
	'/schulen': { slug: 'schulen/index', reihenfolge: 0, label: 'Überblick' },
	'/unterricht&aktionen': { slug: 'schulen/unterricht-und-aktionen', reihenfolge: 10, label: 'Unterricht & Aktionen' },
	'/mobilitätsbildung': { slug: 'schulen/mobilitaetsbildung', reihenfolge: 20, label: 'Was ist Mobilitätsbildung?' },
	'/vemb': { slug: 'schulen/mobilitaetsbildung-im-kontext', reihenfolge: 25, label: 'Mobilitätsbildung im Kontext' },
	'/jahresplan': { slug: 'schulen/jahresplan', reihenfolge: 30, label: 'Jahresplan' },
	'/handlungsleitfaden': { slug: 'schulen/leitfaden-weiterfuehrende-schulen/index', reihenfolge: 40, label: 'Leitfaden weiterführende Schulen' },
	'/vision': { slug: 'schulen/leitfaden-weiterfuehrende-schulen/vision', reihenfolge: 10, label: '1 · Vision & Strategie' },
	'/bestandsaufnahme': { slug: 'schulen/leitfaden-weiterfuehrende-schulen/bestandsaufnahme', reihenfolge: 20, label: '2 · Bestandsaufnahme' },
	'/massnahmen': { slug: 'schulen/leitfaden-weiterfuehrende-schulen/massnahmen', reihenfolge: 30, label: '3 · Maßnahmenplanung' },
	'/umsetzung': { slug: 'schulen/leitfaden-weiterfuehrende-schulen/umsetzung', reihenfolge: 40, label: '4 · Umsetzung' },
};

/**
 * Unterseiten, die NICHT auf die Website sollen (Titelanfang genügt).
 * Sie werden weder exportiert noch verlinkt.
 */
export const ausgeschlossen: string[] = ['Medienresonanzanalyse'];

/** Notion-Kategorie → Bereich der neuen Website. */
export const bereichJeKategorie: Record<string, string> = {
	Start: 'start',
	'Schulweg NAVI – Grundlagen': 'grundlagen',
	'Schulweg NAVI für Kommunen': 'kommunen',
	'Schulweg NAVI für Schulen': 'schulen',
	'Schulweg NAVI für Eltern': 'eltern',
};
