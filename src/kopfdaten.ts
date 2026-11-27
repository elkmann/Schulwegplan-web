import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { getCollection } from 'astro:content';

/**
 * Ergänzt jede Seite um:
 * - Vorschaubild für soziale Medien (Open Graph / Twitter) je Bereich (public/medien/og/<bereich>.png)
 * - strukturierte Daten (JSON-LD): Organization + WebSite auf der Startseite,
 *   Article und BreadcrumbList auf allen Inhaltsseiten
 */
const SITE = 'https://schulwegplan.de';

const ORGANISATION = {
	'@type': 'Organization',
	'@id': `${SITE}/#organisation`,
	name: 'Elkmann Mobilitätskonzepte',
	url: 'https://elkmann.ruhr',
	logo: `${SITE}/favicon.svg`,
	address: {
		'@type': 'PostalAddress',
		streetAddress: 'Friedrichstraße 62',
		postalCode: '44137',
		addressLocality: 'Dortmund',
		addressCountry: 'DE',
	},
};

let titelJeId: Map<string, string> | undefined;
async function titel() {
	if (!titelJeId) {
		titelJeId = new Map((await getCollection('docs')).map((s) => [s.id, s.data.title]));
		titelJeId.set('bausteine', 'Bausteine');
	}
	return titelJeId;
}

export const onRequest = defineRouteMiddleware(async (context) => {
	const route = context.locals.starlightRoute;
	const data = route.entry.data as Record<string, any>;
	const pfad = context.url.pathname;
	const url = SITE + pfad;
	const bereich = ['grundlagen', 'kommunen', 'schulen', 'eltern'].includes(data.bereich) ? data.bereich : 'start';
	const bild = `${SITE}/medien/og/${bereich}.png`;

	route.head.push(
		{ tag: 'meta', attrs: { property: 'og:image', content: bild } },
		{ tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
		{ tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
		{ tag: 'meta', attrs: { property: 'og:image:alt', content: 'SchulwegNAVI – schulisches Mobilitätsmanagement' } },
		{ tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
		{ tag: 'meta', attrs: { name: 'twitter:image', content: bild } },
	);

	const graph: object[] = [];
	if (pfad === '/') {
		graph.push(ORGANISATION, {
			'@type': 'WebSite',
			'@id': `${SITE}/#website`,
			url: `${SITE}/`,
			name: 'SchulwegNAVI',
			inLanguage: 'de-DE',
			publisher: { '@id': `${SITE}/#organisation` },
		});
	} else {
		const teile = pfad.split('/').filter(Boolean);
		const namen = await titel();
		graph.push({
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: 'Startseite', item: `${SITE}/` },
				...teile.map((_, i) => {
					const id = teile.slice(0, i + 1).join('/');
					const name = i === teile.length - 1 ? data.title : (namen.get(id) ?? id);
					return { '@type': 'ListItem', position: i + 2, name, item: `${SITE}/${id}/` };
				}),
			],
		});
		graph.push({
			'@type': 'Article',
			headline: data.title,
			description: data.description || undefined,
			inLanguage: 'de-DE',
			url,
			mainEntityOfPage: url,
			image: bild,
			dateModified: data.aktualisiert ? new Date(data.aktualisiert).toISOString().slice(0, 10) : undefined,
			author: { '@id': `${SITE}/#organisation` },
			publisher: ORGANISATION,
		});
	}
	route.head.push({
		tag: 'script',
		attrs: { type: 'application/ld+json' },
		content: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c'),
	});
});
