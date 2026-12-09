// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// Vorschau-Modus für die Testseite (neu.schulwegplan.de): VORSCHAU=1 → noindex + gesperrte robots.txt
const VORSCHAU = process.env.VORSCHAU === '1';

/**
 * Testbot (bot/LIESMICH.md): Die Testseite /testbot/ gibt es nur in der Vorschau. In der Live-Fassung steckt nichts davon.
 * @type {import('astro').AstroIntegration}
 */
const testbot = {
	name: 'testbot',
	hooks: {
		'astro:config:setup': ({ injectRoute }) => injectRoute({ pattern: '/testbot', entrypoint: './src/testbot/Testseite.astro' }),
	},
};

// https://astro.build/config
export default defineConfig({
	site: 'https://schulwegplan.de',
	output: 'static',
	trailingSlash: 'always',
	integrations: [
		...(VORSCHAU ? [testbot] : []),
		starlight({
			title: 'SchulwegNAVI',
			description:
				'Schulisches Mobilitätsmanagement für Kommunen und Schulen: Grundlagen, Leitfäden und Bausteine für selbstständige Schulwege.',
			defaultLocale: 'root',
			locales: { root: { label: 'Deutsch', lang: 'de' } },
			// Elch-Bildmarke aus dem Elkmann Design System
			// Im Dunkelmodus die helle Variante (nie die dunkle Marke auf dunklem Grund)
			logo: { light: './src/assets/elch.svg', dark: './src/assets/elch-hell.svg', alt: '' },
			favicon: '/favicon.svg',
			// Schriften früh laden, damit beim Erstaufruf kein Text nachrutscht
			head: [
				...(VORSCHAU ? [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' } }] : []),
				...['atkinson-hyperlegible-latin-400-normal', 'atkinson-hyperlegible-latin-700-normal', 'viga-latin-400-normal'].map((f) => ({
					tag: 'link',
					attrs: { rel: 'preload', href: `/fonts/${f}.woff2`, as: 'font', type: 'font/woff2', crossorigin: '' },
				})),
			],
			credits: false,
			lastUpdated: false,
			customCss: [
				'./src/styles/schriften.css',
				'./src/styles/tokens.css',
			],
			components: {
				Header: './src/components/Kopfzeile.astro',
				PageTitle: './src/components/Seitentitel.astro',
				Footer: './src/components/Fusszeile.astro',
				MobileMenuFooter: './src/components/HandyMenueFuss.astro',
			},
			routeMiddleware: ['./src/seitenleiste.ts', './src/kopfdaten.ts'],
			sidebar: [
				{ label: 'Grundlagen', items: [{ autogenerate: { directory: 'grundlagen' } }] },
				{ label: 'für Kommunen', items: [{ autogenerate: { directory: 'kommunen' } }] },
				{ label: 'für Schulen', items: [{ autogenerate: { directory: 'schulen' } }] },
				{ label: 'Bausteine-Katalog', link: '/bausteine/' },
			],
		}),
	],
});
