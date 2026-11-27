import { defineRouteMiddleware, type StarlightRouteData } from '@astrojs/starlight/route-data';
import { getCollection } from 'astro:content';

type Eintrag = StarlightRouteData['sidebar'][number];

/** Reihenfolge je URL, einmal pro Build ermittelt. */
let reihenfolgeJeHref: Map<string, number> | undefined;

async function ladeReihenfolge() {
	if (reihenfolgeJeHref) return reihenfolgeJeHref;
	const seiten = await getCollection('docs');
	reihenfolgeJeHref = new Map(seiten.map((s) => [`/${s.id}/`, s.data.reihenfolge]));
	return reihenfolgeJeHref;
}

/**
 * Übersichtsseite einer Gruppe: der Link, dessen URL Präfix aller anderen Links ist
 * (z. B. `/kommunen/kommunikation/` in der Gruppe „kommunikation“).
 */
function indexLink(eintraege: Eintrag[]) {
	const links = flach(eintraege);
	return links.find((kandidat) => links.every((l) => l.href.startsWith(kandidat.href)));
}

function rang(e: Eintrag, karte: Map<string, number>): number {
	if (e.type === 'link') return karte.get(e.href) ?? 100;
	// Unterordner stehen an der Position ihrer Übersichtsseite
	const index = indexLink(e.entries);
	if (index) return karte.get(index.href) ?? 100;
	return Math.min(...e.entries.map((k) => rang(k, karte)), 100);
}

/**
 * Unterordner heißen in Starlight wie der Ordner („werkzeuge“).
 * Stattdessen: Gruppe trägt den Namen ihrer Übersichtsseite, die Übersichtsseite heißt „Überblick“.
 */
function benenne(gruppe: Extract<Eintrag, { type: 'group' }>): Eintrag {
	const index = gruppe.entries.find((e) => e.type === 'link' && e === indexLink(gruppe.entries));
	if (!index || index.type !== 'link') return gruppe;
	return {
		...gruppe,
		label: index.label,
		collapsed: !flach(gruppe.entries).some((l) => l.isCurrent),
		entries: gruppe.entries.map((e) => (e === index ? { ...e, label: 'Überblick' } : e)),
	};
}

function sortiere(eintraege: Eintrag[], karte: Map<string, number>): Eintrag[] {
	const index = indexLink(eintraege);
	return eintraege
		.map((e) => (e.type === 'group' ? benenne({ ...e, entries: sortiere(e.entries, karte) }) : e))
		.sort((a, b) => {
			// Übersichtsseite immer zuerst
			if (a === index) return -1;
			if (b === index) return 1;
			return rang(a, karte) - rang(b, karte) || a.label.localeCompare(b.label, 'de');
		});
}

/**
 * Sortiert die automatisch erzeugten Gruppen der Seitenleiste nach dem
 * Frontmatter-Feld `reihenfolge` (statt Starlights `sidebar.order`), damit
 * die Reihenfolge aus Notion („Number“) direkt übernommen werden kann.
 */
export const onRequest = defineRouteMiddleware(async (context) => {
	const route = context.locals.starlightRoute;
	const karte = await ladeReihenfolge();
	route.sidebar = route.sidebar.map((gruppe) =>
		gruppe.type === 'group' ? { ...gruppe, entries: sortiere(gruppe.entries, karte) } : gruppe,
	);

	// „Zurück/Weiter“ unten auf der Seite an die neue Reihenfolge anpassen.
	const links = flach(route.sidebar);
	const i = links.findIndex((l) => l.isCurrent);
	if (i >= 0) {
		const { prev, next } = route.entry.data;
		route.pagination = {
			prev: prev === false ? undefined : links[i - 1],
			next: next === false ? undefined : links[i + 1],
		};
	}
});

function flach(eintraege: Eintrag[]): Extract<Eintrag, { type: 'link' }>[] {
	return eintraege.flatMap((e) => (e.type === 'link' ? [e] : flach(e.entries)));
}
