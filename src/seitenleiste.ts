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

function rang(e: Eintrag, karte: Map<string, number>): number {
	if (e.type === 'link') return karte.get(e.href) ?? 100;
	return Math.min(...e.entries.map((k) => rang(k, karte)), 100);
}

function sortiere(eintraege: Eintrag[], karte: Map<string, number>): Eintrag[] {
	return eintraege
		.map((e) => (e.type === 'group' ? { ...e, entries: sortiere(e.entries, karte) } : e))
		.sort((a, b) => rang(a, karte) - rang(b, karte) || a.label.localeCompare(b.label, 'de'));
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
