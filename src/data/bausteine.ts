/**
 * Zugriff auf die Bausteine aus src/data/bausteine.json (erzeugt von scripts/supabase-export.ts).
 */
import roh from './bausteine.json';

export interface Baustein {
	slug: string;
	nummer: number | null;
	name: string;
	kurz: string;
	zugang: 'offen' | 'basic' | 'pro';
	beschreibung: string | null;
	material: string | null;
	quelle: string | null;
	schulstufe: string;
	zielgruppe: string[];
	stufen: string[];
	federfuehrend: string | null;
	beteiligte: string[];
	handlungsfeldRoh: string | null;
	handlungsfelder: string[];
	aufwand: string | null;
	aufwandStufe: number | null;
	dauer: string | null;
	dauerKategorie: string | null;
	bild: string | null;
	bildKlein: string | null;
	aktualisiert: string | null;
}

export const bausteine = roh as Baustein[];

/** Beschriftungen der Filter. Reihenfolge = Anzeige-Reihenfolge. */
export const stufenLabel: Record<string, string> = {
	kita: 'Kita',
	'1-2': 'Klasse 1–2',
	'3-4': 'Klasse 3–4',
	'5-6': 'Klasse 5–6',
};
export const aufwandLabel: Record<string, string> = { '1': 'niedrig', '2': 'mittel', '3': 'hoch', '4': 'sehr hoch' };
export const dauerLabel: Record<string, string> = {
	kurz: 'bis 1 Stunde',
	mittel: 'bis 1 Tag',
	lang: 'mehrere Tage',
	fortlaufend: 'fortlaufend',
};

/** Zielgruppe kurz: „Klasse 1, 2, 3, 4“ → „Kl. 1–4“, dazu Kita/Eltern/Schulgemeinde. */
export function zielgruppeKurz(zielgruppe: string[]): string {
	const klassen = zielgruppe.map((z) => Number(z.match(/Klasse (\d+)/)?.[1])).filter(Boolean).sort((a, b) => a - b);
	const andere = zielgruppe.filter((z) => !z.startsWith('Klasse'));
	const teile: string[] = [];
	if (andere.includes('Kita')) teile.push('Kita');
	if (klassen.length) {
		const zusammenhaengend = klassen.every((k, i) => i === 0 || k === klassen[i - 1] + 1);
		teile.push(
			klassen.length === 1
				? `Kl. ${klassen[0]}`
				: zusammenhaengend
					? `Kl. ${klassen[0]}–${klassen.at(-1)}`
					: `Kl. ${klassen.join(', ')}`,
		);
	}
	teile.push(...andere.filter((z) => z !== 'Kita'));
	return teile.join(' · ');
}

/** Alle vorkommenden Werte eines Listenfeldes, nach Häufigkeit sortiert. */
export function werte(feld: 'beteiligte' | 'handlungsfelder'): string[] {
	const zaehler = new Map<string, number>();
	for (const b of bausteine) for (const w of b[feld]) zaehler.set(w, (zaehler.get(w) ?? 0) + 1);
	return [...zaehler].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'de')).map(([w]) => w);
}

/** Passende Seiten der Website je Handlungsfeld (für Querverweise auf Detailseiten). */
export const seitenJeFeld: Record<string, { titel: string; href: string }[]> = {
	Elternarbeit: [
		{ titel: 'Wie treffen Eltern ihre Mobilitätsentscheidungen?', href: '/kommunen/kommunikation/mobilitaetsentscheidungen/' },
		{ titel: 'Kommunikationswerkzeuge', href: '/kommunen/kommunikation/werkzeuge/' },
	],
	Verkehrssicherheit: [
		{ titel: 'Risiko ohne Risikokompetenz', href: '/grundlagen/risiko-ohne-risikokompetenz/' },
		{ titel: 'Kindliche Entwicklung im Straßenverkehr', href: '/grundlagen/kindliche-entwicklung/' },
	],
	Unterricht: [
		{ titel: 'Was ist Mobilitätsbildung?', href: '/schulen/mobilitaetsbildung/' },
		{ titel: 'Mit schulischem Mobilitätsmanagement durchs Schuljahr', href: '/schulen/jahresplan/' },
	],
	Schulumfeld: [{ titel: 'Kindgerechte Infrastruktur', href: '/grundlagen/kindgerechte-infrastruktur/' }],
	Placemaking: [{ titel: 'Kindgerechte Infrastruktur', href: '/grundlagen/kindgerechte-infrastruktur/' }],
	Partizipation: [{ titel: 'Rollen und Akteursstruktur', href: '/kommunen/rollen/' }],
	Schulentwicklung: [{ titel: 'Leitfaden für weiterführende Schulen', href: '/schulen/leitfaden-weiterfuehrende-schulen/' }],
	Kommunikation: [{ titel: 'Kommunikation im schulischen Mobilitätsmanagement', href: '/kommunen/kommunikation/' }],
	Motivation: [{ titel: 'Verhaltenspsychologische Grundlagen', href: '/kommunen/kommunikation/verhaltenspsychologie/' }],
	'Bewegung & Gesundheit': [{ titel: 'Mobilität vom Kind her denken', href: '/grundlagen/mobilitaet-vom-kind-her-denken/' }],
};
