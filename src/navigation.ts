/** Hauptnavigation in der Kopfzeile. Eine Stelle für alle Links. */
export const hauptnavigation = [
	{ label: 'Grundlagen', href: '/grundlagen/', bereich: 'grundlagen' },
	{ label: 'für Kommunen', href: '/kommunen/', bereich: 'kommunen' },
	{ label: 'für Schulen', href: '/schulen/', bereich: 'schulen' },
	{ label: 'Über mich', href: '/ueber-mich/', bereich: 'start' },
] as const;

/** Hervorgehobener Link rechts in der Kopfzeile. Ab Phase 3 → /bausteine/. */
export const ctaLink = { label: 'Zum Unterrichtsmaterial', href: '/schulen/unterricht-und-aktionen/' };

/** Links in der Fußzeile. */
export const fusszeilenLinks = [
	{ label: 'Über mich', href: '/ueber-mich/' },
	{ label: 'Kontakt', href: '/kontakt/' },
	{ label: 'Impressum', href: '/impressum/' },
	{ label: 'Datenschutz', href: '/datenschutz/' },
];
