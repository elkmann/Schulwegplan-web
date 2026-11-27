import type { APIRoute } from 'astro';

/**
 * robots.txt – im Vorschau-Modus (VORSCHAU=1, z. B. neu.schulwegplan.de) für Suchmaschinen gesperrt,
 * damit die Testseite nicht neben der Live-Seite in den Suchergebnissen auftaucht.
 */
export const GET: APIRoute = () => {
	const vorschau = process.env.VORSCHAU === '1';
	const text = vorschau
		? 'User-agent: *\nDisallow: /\n'
		: 'User-agent: *\nAllow: /\n\nSitemap: https://schulwegplan.de/sitemap-index.xml\n';
	return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
